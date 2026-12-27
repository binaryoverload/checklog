import { eq, and } from "drizzle-orm"
import { Router } from "express"

import { db } from "@/db/index.ts"
import { runFieldValues, runSteps, stepNotes, templateFields } from "@/db/schema.ts"
import { HttpError } from "@/http/errors.ts"
import { route } from "@/http/route.ts"
import { toRunWithDetailsDto, toStepNoteDto } from "@/mappers/runs.ts"
import { assertAssigneeValid } from "@/services/assignees.ts"
import { assertNoPendingHaltBefore, completeRunIfResolved, createReachedApprovalRequests, loadRunRows, requireRunStep } from "@/services/runs.ts"
import { buildConflictUpdateColumns } from "@/util/db.ts"
import { addStepNoteBodySchema, reassignStepBodySchema, setStepValuesBodySchema, skipStepBodySchema } from "@checklog/shared/api"
import type { ApiErrorDetail } from "@checklog/shared/api"
import { assigneeToFlat, missingRequiredFields, validateFieldValue } from "@checklog/shared/domain"
import { dateInTimezone, typeIdParamsSchema } from "@checklog/shared/utils"

export const runStepsRouter = Router()

runStepsRouter.put("/:runId/steps/:stepId/values", route({
  params: typeIdParamsSchema({ runId: "runs", stepId: "runSteps" }),
  body: setStepValuesBodySchema,
}, async ({ params, body, member, organization, res, timezone }) => {
  const runData = await db.transaction(async (tx) => {
    const { run, step, templateId } = await requireRunStep(tx, { member, organization }, params.runId, params.stepId, "assignee")

    if (run.status !== "in_progress") throw new HttpError("conflict", `This run is already ${run.status}`)
    if (step.status !== "pending") throw new HttpError("conflict", `This step is already ${step.status}`)

    const values = body.values

    const fields = await tx.select().from(templateFields)
      .where(and(
        eq(templateFields.templateStepId, step.templateStepId),
        eq(templateFields.templateVersionId, run.templateVersionId),
      ))

    const now = new Date()

    const rowsToInsert: typeof runFieldValues.$inferInsert[] = []
    const validationIssues: ApiErrorDetail[] = []
    for (const key of Object.keys(values)) {
      const field = fields.find(f => f.key === key)
      if (!field) {
        validationIssues.push({ location: "body", path: ["values", key], message: "This step has no field with this key" })
        continue
      }

      const value = values[key] ?? null

      const issues = validateFieldValue(field.options, value, { date: dateInTimezone(now, timezone.name), datetime: now })
      validationIssues.push(...issues.map((i): ApiErrorDetail => ({ location: "body", path: ["values", key, ...i.path], message: i.message })))

      rowsToInsert.push({
        runStepId: step.id,
        templateFieldId: field.id,
        organizationId: organization.id,
        createdBy: member.userId,
        updatedBy: member.userId,
        value,
      })
    }

    if (validationIssues.length) throw new HttpError("validation_failed", "Invalid fields", validationIssues)

    await tx.insert(runFieldValues).values(rowsToInsert).onConflictDoUpdate({
      target: [runFieldValues.runStepId, runFieldValues.templateFieldId],
      set: buildConflictUpdateColumns(runFieldValues, ["updatedBy", "value"]),
    })

    return await loadRunRows(tx, { member, organization }, run, templateId)
  })
  res.json(toRunWithDetailsDto(runData))
}))

runStepsRouter.post("/:runId/steps/:stepId/complete", route({
  params: typeIdParamsSchema({ runId: "runs", stepId: "runSteps" }),
}, async ({ params, member, organization, res }) => {
  const runData = await db.transaction(async (tx) => {
    const { run, step, templateStep, templateId } = await requireRunStep(tx, { member, organization }, params.runId, params.stepId, "assignee")

    if (run.status !== "in_progress") throw new HttpError("conflict", `This run is already ${run.status}`)
    if (step.status !== "pending") throw new HttpError("conflict", `This step is already ${step.status}`)
    if (templateStep.kind === "approval") throw new HttpError("conflict", "Approval steps are completed by approving them")

    await assertNoPendingHaltBefore(tx, run, templateStep)

    const fields = await tx.select().from(templateFields).where(eq(templateFields.templateStepId, templateStep.id))
    const values = await tx.select().from(runFieldValues).where(eq(runFieldValues.runStepId, step.id))

    const missingFields = missingRequiredFields(fields, values)
    if (missingFields.length) throw new HttpError("precondition_failed", "Fill in the required fields to complete this step", missingFields.map(f => ({
      location: "resource",
      resourceType: "runStep",
      problem: "missing_field_value",
      stepId: step.id,
      fieldId: f.id,
      message: `${f.label} is required`,
    })))

    await tx.update(runSteps).set({
      status: "completed",
      completedBy: member.userId,
      completedAt: new Date(),
    }).where(eq(runSteps.id, step.id))

    const updatedRun = await completeRunIfResolved(tx, run)
    await createReachedApprovalRequests(tx, updatedRun, member.userId)

    return await loadRunRows(tx, { member, organization }, updatedRun, templateId)
  })
  res.json(toRunWithDetailsDto(runData))
}))

runStepsRouter.post("/:runId/steps/:stepId/skip", route({
  params: typeIdParamsSchema({ runId: "runs", stepId: "runSteps" }),
  body: skipStepBodySchema,
}, async ({ params, body, member, organization, res }) => {
  const runData = await db.transaction(async (tx) => {
    const { run, step, templateStep, templateId } = await requireRunStep(tx, { member, organization }, params.runId, params.stepId, "assignee")

    if (run.status !== "in_progress") throw new HttpError("conflict", `This run is already ${run.status}`)
    if (step.status !== "pending") throw new HttpError("conflict", `This step is already ${step.status}`)
    if (!templateStep.skippable) throw new HttpError("conflict", "This step can't be skipped")

    await assertNoPendingHaltBefore(tx, run, templateStep)

    await tx.update(runSteps).set({
      status: "skipped",
      skipReason: body.reason,
      completedBy: member.userId,
      completedAt: new Date(),
    }).where(eq(runSteps.id, step.id))

    const updatedRun = await completeRunIfResolved(tx, run)
    await createReachedApprovalRequests(tx, updatedRun, member.userId)

    return await loadRunRows(tx, { member, organization }, updatedRun, templateId)
  })
  res.json(toRunWithDetailsDto(runData))
}))

runStepsRouter.post("/:runId/steps/:stepId/notes", route({
  params: typeIdParamsSchema({ runId: "runs", stepId: "runSteps" }),
  body: addStepNoteBodySchema,
}, async ({ params, body, member, organization, res }) => {
  const note = await db.transaction(async (tx) => {
    const { step } = await requireRunStep(tx, { member, organization }, params.runId, params.stepId, "view")

    const [note] = await tx.insert(stepNotes).values({
      runStepId: step.id,
      organizationId: organization.id,
      createdBy: member.userId,
      body: body.body,
    }).returning()
    if (!note) throw new HttpError("internal", "Failed to create note")
    return note
  })

  res.json(toStepNoteDto(note))
}))

runStepsRouter.patch("/:runId/steps/:stepId/assignee", route({
  params: typeIdParamsSchema({ runId: "runs", stepId: "runSteps" }),
  body: reassignStepBodySchema,
}, async ({ params, body, member, organization, res }) => {
  const runData = await db.transaction(async (tx) => {
    const { run, step, templateId } = await requireRunStep(tx, { member, organization }, params.runId, params.stepId, "edit")

    if (run.status !== "in_progress") throw new HttpError("conflict", `This run is already ${run.status}`)
    if (step.status !== "pending") throw new HttpError("conflict", `This step is already ${step.status}`)

    await assertAssigneeValid(tx, body.assignee, organization.id)

    await tx.update(runSteps).set(assigneeToFlat(body.assignee)).where(eq(runSteps.id, step.id))

    return await loadRunRows(tx, { member, organization }, run, templateId)
  })
  res.json(toRunWithDetailsDto(runData))
}))
