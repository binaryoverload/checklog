<script setup lang="ts">
import type { RunStepWithDetailsDto } from "@checklog/shared/api"
import type { RunStatus } from "@checklog/shared/domain"
import { useCompleteStepMutation, useDecideApprovalMutation } from "~/queries/runs.ts"

const props = defineProps<{
  step: RunStepWithDetailsDto
  runStatus: RunStatus
}>()

const isApproval = computed(() => props.step.templateStep.kind === "approval")

// The viewer can work on this step now
const canAct = computed(() =>
  props.runStatus === "in_progress"
  && props.step.status === "pending"
  && !props.step.blocked
  && props.step.canAct)

const canComplete = computed(() => canAct.value && !isApproval.value)
const canSkip = computed(() => canComplete.value && props.step.templateStep.skippable)
const canDecide = computed(() => canAct.value && isApproval.value && props.step.approval != null)

const { mutate: completeStep, isPending: completing } = useCompleteStepMutation()
const { mutate: decideApproval, isPending: deciding } = useDecideApprovalMutation()

const skipStepModalOpen = ref(false)
const rejectModalOpen = ref(false)

</script>

<template>
  <RunStepSkipModal :step="step" :open="skipStepModalOpen" @close="skipStepModalOpen = false" />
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
      class="flex-1 sm:flex-none justify-center"
      variant="solid"
      color="primary"
      icon="i-lucide-check"
      :loading="completing"
      @click="completeStep({ runId: step.runId, stepId: step.id })"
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
      class="flex-1 sm:flex-none justify-center"
      variant="solid"
      color="success"
      icon="i-lucide-check"
      :loading="deciding"
      @click="decideApproval({ runId: step.runId, approvalId: step.approval.id, body: { decision: 'approved' } })"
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
