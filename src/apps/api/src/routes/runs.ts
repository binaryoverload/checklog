import { and, count, eq, ne, desc } from "drizzle-orm"
import { Router } from "express"

import { assertTemplateAccessLevel, runScopeWhere, visibleRunsWhere, visibleTemplatesWhere } from "@/core/permissions.ts"
import { db } from "@/db/index.ts"
import { runs, runSteps, templates, templateVersions } from "@/db/schema.ts"
import { HttpError } from "@/http/errors.ts"
import { route } from "@/http/route.ts"
import { toRunListItemDto, toRunWithDetailsDto } from "@/mappers/runs.ts"
import { loadRunRows, lockRun, runStartIssues, startRun } from "@/services/runs.ts"
import { toPageResult } from "@/util/pagination.ts"
import { createRunBodySchema, listRunsQuerySchema } from "@checklog/shared/api"
import { templateAccessIncludes } from "@checklog/shared/domain"
import { typeIdParamsSchema } from "@checklog/shared/utils"

export const runsRouter = Router()

runsRouter.get("/", route({ query: listRunsQuerySchema }, async ({ query, member, organization, res }) => {
  const visible = visibleRunsWhere({ member, organization })
  const inScope = runScopeWhere({ member, organization }, query.scope)
  const hasStatus = query.status ? eq(runs.status, query.status) : undefined

  const [rows, [counted]] = await Promise.all([
    db.select({
      run: runs,
      templateId: templateVersions.templateId,
      templateName: templates.name,
      stepCount: db.$count(runSteps, eq(runSteps.runId, runs.id)),
      resolvedStepCount: db.$count(runSteps, and(eq(runSteps.runId, runs.id), ne(runSteps.status, "pending"))),
    }).from(runs)
      .innerJoin(templateVersions, eq(templateVersions.id, runs.templateVersionId))
      .leftJoin(templates, and(
        eq(templates.id, templateVersions.templateId),
        visibleTemplatesWhere({ member, organization }, "view"),
      ))
      .where(and(visible, inScope, hasStatus))
      .orderBy(desc(runs.id))
      .limit(query.limit)
      .offset((query.page - 1) * query.limit),
    db.select({ total: count() }).from(runs).where(and(visible, inScope, hasStatus)),
  ])

  res.json(toPageResult(
    rows,
    {
      page: query.page,
      limit: query.limit,
      total: counted!.total,
      map: row => toRunListItemDto(row),
    },
  ))
}))

runsRouter.get("/:runId", route({ params: typeIdParamsSchema({ runId: "runs" }) }, async ({ params, member, organization, res }) => {
  const [row] = await db.select({ run: runs, templateId: templateVersions.templateId }).from(runs)
    .innerJoin(templateVersions, eq(templateVersions.id, runs.templateVersionId))
    .where(and(
      eq(runs.id, params.runId),
      visibleRunsWhere({ member, organization }),
    ))
  if (!row) throw new HttpError("not_found", "Run not found")

  const runData = await loadRunRows(db, { member, organization }, row.run, row.templateId)

  res.json(toRunWithDetailsDto(runData))
}))

runsRouter.post("/", route({ body: createRunBodySchema }, async ({ body, member, organization, timezone, res }) => {
  const runData = await db.transaction(async (tx) => {
    const [template] = await tx.select().from(templates).where(and(
      eq(templates.id, body.templateId),
      eq(templates.organizationId, organization.id),
    )).for("share")
    if (!template) throw new HttpError("not_found", "Template not found")

    await assertTemplateAccessLevel(tx, { member, organization }, template.id, "run")

    const startIssues = await runStartIssues(tx, template)
    if (startIssues.length) throw new HttpError("precondition_failed", "This template can't be started yet", startIssues)

    const run = await startRun(tx, {
      template,
      name: body.name,
      createdBy: member.userId,
      timezone,
      scheduleId: null,
      scheduledFor: null,
    })

    return await loadRunRows(tx, { member, organization }, run, template.id)
  })

  res.json(toRunWithDetailsDto(runData))
}))

runsRouter.post("/:runId/cancel", route({ params: typeIdParamsSchema({ runId: "runs" }) }, async ({ params, member, organization, res }) => {
  const runData = await db.transaction(async (tx) => {
    const { run, templateId, templateAccessLevel } = await lockRun(tx, params.runId, { member, organization })
    if (!templateAccessLevel || !templateAccessIncludes(templateAccessLevel, "run")) {
      throw new HttpError("forbidden", "You need run access to the template to cancel this run")
    }

    if (run.status !== "in_progress") throw new HttpError("conflict", `This run is already ${run.status}`)

    const [updatedRun] = await tx.update(runs).set({ status: "cancelled" }).where(eq(runs.id, run.id)).returning()
    if (!updatedRun) throw new HttpError("internal", "Failed to update run")

    const runData = await loadRunRows(tx, { member, organization }, updatedRun, templateId)

    return runData
  })

  res.json(toRunWithDetailsDto(runData))
}))
