<script setup lang="ts">
import type { RunStepWithDetailsDto } from "@checklog/shared/api"
import type { RunStatus } from "@checklog/shared/domain"

const props = defineProps<{
  step: RunStepWithDetailsDto
  runStatus: RunStatus
  // The number of the halt step a blocked step is waiting for
  waitingForStep?: number
}>()

const overdue = computed(() =>
  props.runStatus === "in_progress" && props.step.dueAt != null && new Date(props.step.dueAt) < new Date())
</script>

<template>
  <div class="flex items-start gap-2">
    <!-- TODO (person): the skip reason, or the step it's waiting for -->
    <!-- TODO (person): instructions while the step can be worked on, then RunFieldList and the notes -->
    <!-- TODO (person): the approval's status and decisions on approval steps -->
    <RunStepIcon :status="step.status" :blocked="step.blocked" :run-status="runStatus" />
    <div class="flex-1 min-w-0 mt-1">
      <p class="flex flex-wrap items-center gap-2 font-medium">
        <span>{{ step.templateStep.position + 1 }}. {{ step.templateStep.title }}</span>
        <StepBadges :step="step.templateStep" />
      </p>
      <p v-if="step.completedBy && step.completedAt" class="text-sm text-muted">
        {{ step.status === "skipped" ? "Skipped" : "Completed" }} by <UserName :user-id="step.completedBy" /> on <NuxtTime :datetime="step.completedAt" date-style="medium" time-style="short" />
      </p>
      <div v-else class="flex flex-wrap text-sm gap-x-2 text-muted">
        <AssigneeDisplay :assignee="step.assignee" :assignee-missing="step.assigneeMissing" />
        <span v-if="step.dueAt" class="flex items-center gap-1" :class="{ 'text-error': overdue }">
          <UIcon name="i-lucide-clock" /> {{ overdue ? "Overdue, was due" : "Due" }} <NuxtTime :datetime="step.dueAt" date-style="medium" time-style="short" />
        </span>
      </div>
      <RunFieldList v-if="step.fields.length > 0" :fields="step.fields" class="mt-3" />
    </div>
  </div>
</template>
