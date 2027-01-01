<script setup lang="ts">
import type { RunStepWithDetailsDto } from "@checklog/shared/api"
import type { RunStatus } from "@checklog/shared/domain"
import { useCompleteStepMutation, useDecideApprovalMutation } from "~/queries/runs.ts"

const props = defineProps<{
  step: RunStepWithDetailsDto
  runStatus: RunStatus
}>()

defineEmits<{
  resolved: []
}>()

const isApproval = computed(() => props.step.templateStep.kind === "approval")

const canAct = computed(() => canActOnRunStep(props.runStatus, props.step))

const canComplete = computed(() => canAct.value && !isApproval.value)
const canSkip = computed(() => canComplete.value && props.step.templateStep.skippable)
const canDecide = computed(() => canAct.value && isApproval.value)

const { mutate: completeStep, isPending: completing, isError: completeRefused } = useCompleteStepMutation()
const { mutate: decideApproval, isPending: deciding, isError: decideRefused } = useDecideApprovalMutation()

const skipStepModalOpen = ref(false)
const rejectModalOpen = ref(false)

const completeButton = useTemplateRef("completeButton")
const approveButton = useTemplateRef("approveButton")

// The buttons lose focus while loading disables them, so give it back once a refusal enables them again
watch(completeRefused, (refused) => {
  if (refused) completeButton.value?.$el?.focus()
}, { flush: "post" })
watch(decideRefused, (refused) => {
  if (refused) approveButton.value?.$el?.focus()
}, { flush: "post" })
</script>

<template>
  <RunStepSkipModal
    :step="step"
    :open="skipStepModalOpen"
    @close="skipStepModalOpen = false"
    @skipped="$emit('resolved')"
  />
  <RunStepRejectModal
    v-if="step.approval"
    :step="step"
    :approval-id="step.approval.id"
    :open="rejectModalOpen"
    @close="rejectModalOpen = false"
  />
  <div v-if="canComplete || canDecide" class="flex gap-2 mt-3">
    <UButton
      v-if="canComplete"
      ref="completeButton"
      class="flex-1 sm:flex-none justify-center"
      variant="solid"
      color="primary"
      icon="i-lucide-check"
      :loading="completing"
      @click="completeStep({ runId: step.runId, stepId: step.id }, { onSuccess: () => $emit('resolved') })"
    >
      Complete
    </UButton>
    <UButton
      v-if="canSkip"
      class="flex-1 sm:flex-none justify-center"
      variant="soft"
      color="neutral"
      icon="i-lucide-skip-forward"
      :disabled="completing"
      @click="skipStepModalOpen = true"
    >
      Skip
    </UButton>
    <UButton
      v-if="canDecide && step.approval"
      ref="approveButton"
      class="flex-1 sm:flex-none justify-center"
      variant="solid"
      color="success"
      icon="i-lucide-check"
      :loading="deciding"
      @click="decideApproval({ runId: step.runId, approvalId: step.approval.id, body: { decision: 'approved' } }, { onSuccess: () => $emit('resolved') })"
    >
      Approve
    </UButton>
    <UButton
      v-if="canDecide && step.approval"
      class="flex-1 sm:flex-none justify-center"
      variant="soft"
      color="error"
      icon="i-lucide-x"
      :disabled="deciding"
      @click="rejectModalOpen = true"
    >
      Reject
    </UButton>
  </div>
</template>
