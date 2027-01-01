<script setup lang="ts">
import type { FormSubmitEvent } from "@nuxt/ui"

import type { ApprovalDecisionBody, RunStepWithDetailsDto } from "@checklog/shared/api"
import { approvalDecisionBodySchema } from "@checklog/shared/api"
import { useDecideApprovalMutation } from "~/queries/runs.ts"

const props = defineProps<{
  step: RunStepWithDetailsDto
  open: boolean
  approvalId: string
}>()

const emit = defineEmits<{ close: [] }>()

const form = useTemplateRef("form")
const { state, reset } = useFormState(() => ({
  decision: "rejected" as const,
  comment: "",
}))

const { mutate: decide, isPending } = useDecideApprovalMutation()

function onSubmit(event: FormSubmitEvent<ApprovalDecisionBody>) {
  decide({
    runId: props.step.runId,
    approvalId: props.approvalId,
    body: event.data,
  }, {
    onSuccess: () => {
      close()
    },
  })
}

function close() {
  reset()
  form.value?.clear()
  emit("close")
}

function keyboardSubmit() {
  if (isPending.value) return
  form.value?.submit()
}

</script>

<template>
  <UModal
    :open="open"
    :title="`Reject step ${step.templateStep.position + 1}?`"
    :description="step.templateStep.title"
    @update:open="close"
  >
    <template #body>
      <UForm
        id="reject-step"
        ref="form"
        :schema="approvalDecisionBodySchema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UFormField
          label="Comment"
          name="comment"
          required
          eager-validation
        >
          <UTextarea
            v-model="state.comment"
            placeholder="Why this approval is rejected"
            autofocus
            autoresize
            :rows="3"
            class="w-full"
            @keydown.ctrl.enter="keyboardSubmit"
            @keydown.meta.enter="keyboardSubmit"
          />
        </UFormField>
      </UForm>
    </template>

    <template #footer>
      <div class="flex justify-end w-full gap-2">
        <UButton
          color="neutral"
          label="Cancel"
          :disabled="isPending"
          @click="close"
        />
        <UButton
          type="submit"
          variant="solid"
          color="error"
          form="reject-step"
          label="Reject"
          aria-keyshortcuts="Control+Enter Meta+Enter"
          :loading="isPending"
        >
          <template #trailing>
            <SubmitShortcut />
          </template>
        </UButton>
      </div>
    </template>
  </UModal>
</template>
