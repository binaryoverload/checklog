<script setup lang="ts">
import type { RunStepWithDetailsDto } from "@checklog/shared/api"
import type { RunStatus } from "@checklog/shared/domain"

const props = defineProps<{
  step: RunStepWithDetailsDto
  runStatus: RunStatus
  // The number of the halt step a blocked step is waiting for
  waitingForStep?: number
}>()

defineEmits<{
  resolved: []
}>()

const row = useTemplateRef("row")
const titleId = useId()

defineExpose({ focus: () => row.value?.focus({ focusVisible: true }) })

const overdue = computed(() =>
  props.runStatus === "in_progress" && props.step.status === "pending" && props.step.dueAt != null && new Date(props.step.dueAt) < new Date())
</script>

<template>
  <div
    ref="row"
    role="group"
    tabindex="-1"
    :aria-labelledby="titleId"
    class="flex items-start gap-2 -m-3 p-3 rounded-sm scroll-my-4 outline-hidden focus-visible:bg-primary/10 focus-visible:shadow-[inset_3px_0_0_var(--ui-primary)]"
  >
    <RunStepIcon :status="step.status" :blocked="step.blocked" :run-status="runStatus" />
    <div class="flex-1 min-w-0 mt-1">
      <p class="flex flex-wrap items-center gap-2 font-medium">
        <span :id="titleId">{{ step.templateStep.position + 1 }}. {{ step.templateStep.title }}</span>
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

      <p v-if="step.skipReason" class="mt-2 text-sm whitespace-pre-line wrap-break-word">{{ step.skipReason }}</p>
      <p v-else-if="step.blocked && step.status === 'pending' && runStatus === 'in_progress'" class="text-sm text-muted">
        Waiting for step {{ waitingForStep }}
      </p>

      <MarkdownText
        v-if="step.templateStep.instructions && step.status === 'pending' && !step.blocked && runStatus === 'in_progress'"
        :source="step.templateStep.instructions"
        class="mt-2 text-sm"
      />

      <RunFieldList v-if="step.fields.length > 0" :fields="step.fields" class="mt-3" />

      <RunStepApproval
        v-if="step.approval && (step.approval.status !== 'pending' || runStatus === 'in_progress')"
        :approval="step.approval"
        class="mt-3"
      />
      <RunStepActions :step="step" :run-status="runStatus" @resolved="$emit('resolved')" />

      <ul v-if="step.notes.length > 0" class="flex flex-col gap-2 mt-3 text-sm">
        <li v-for="note in step.notes" :key="note.id">
          <p class="whitespace-pre-line wrap-break-word">{{ note.body }}</p>
          <p class="text-muted">
            <UserName :user-id="note.createdBy" /> on <NuxtTime :datetime="note.createdAt" date-style="medium" time-style="short" />
          </p>
        </li>
      </ul>
    </div>
  </div>
</template>
