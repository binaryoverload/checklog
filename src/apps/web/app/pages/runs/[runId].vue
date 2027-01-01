<script setup lang="ts">
import { systemScheduleActor } from "@checklog/shared/auth"
import { useRunQuery } from "~/queries/runs.ts"

definePageMeta({ title: "Run" })

const route = useRoute()

const id = route.params.runId as string

const { data: run, isError } = useRunQuery(id)

const waitingForStep = computed(() => {
  const halt = run.value?.steps.find(s => s.templateStep.isHalt && s.status === "pending")
  return halt && halt.templateStep.position + 1
})

const resolvedSteps = computed(() => run.value?.steps.filter(s => s.status !== "pending").length ?? 0)

interface StepItem { focus: () => void }

const stepItems = new Map<string, StepItem>()

function setStepItem(stepId: string, item: unknown) {
  if (item) stepItems.set(stepId, item as StepItem)
  else stepItems.delete(stepId)
}

async function onStepResolved(stepId: string) {
  await nextTick()
  if (!run.value) return
  const { status, steps } = run.value
  const index = steps.findIndex(s => s.id === stepId)
  // Steps further down the run first, then back to the top
  const nextStep = [...steps.slice(index + 1), ...steps.slice(0, index)]
    .find(s => canActOnRunStep(status, s))

  if (nextStep) stepItems.get(nextStep.id)?.focus()
}
</script>

<template>
  <div v-if="run">
    <UBreadcrumb class="mb-8" :items="[{ label: 'Runs', to: '/runs' }, { label: run.name }]" />
    <UPageHeader>
      <template #title>
        <span class="flex flex-wrap items-center gap-4">
          {{ run.name }}
          <RunStatusBadge :status="run.status" size="lg" />
        </span>
      </template>
      <p class="flex flex-wrap mt-2 text-sm gap-x-2 text-muted">
        <RunTemplateLink :template-id="run.templateId" />
        <span>
          <template v-if="run.createdBy === systemScheduleActor">Started by a schedule</template>
          <template v-else>Started by <UserName :user-id="run.createdBy" /></template>
          on <NuxtTime :datetime="run.createdAt" date-style="medium" time-style="short" />
        </span>
      </p>
    </UPageHeader>

    <div class="flex flex-col gap-2 mb-8">
      <p class="text-sm text-muted">{{ resolvedSteps }} of {{ run.steps.length }} steps done</p>
      <UProgress :model-value="resolvedSteps" :max="run.steps.length" aria-label="Steps done" />
    </div>

    <div class="flex flex-col gap-6">
      <RunStepItem
        v-for="step in run.steps"
        :key="step.id"
        :ref="item => setStepItem(step.id, item)"
        :step="step"
        :run-status="run.status"
        :waiting-for-step="waitingForStep"
        @resolved="onStepResolved(step.id)"
      />
    </div>
    <!-- TODO (person): fill in fields, complete, skip, add notes, reassign, cancel, and approve or reject -->
  </div>
  <ErrorAlert v-else-if="isError" title="Couldn't load this run" />
  <USkeleton v-else class="w-full h-64" />
</template>
