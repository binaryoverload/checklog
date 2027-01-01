<script setup lang="ts">
import type { FormSubmitEvent } from "@nuxt/ui"

import type { RunStepWithDetailsDto, SkipStepBody } from "@checklog/shared/api"
import { skipStepBodySchema } from "@checklog/shared/api"
import { useSkipStepMutation } from "~/queries/runs.ts"

const props = defineProps<{
  step: RunStepWithDetailsDto
  open: boolean
}>()

const emit = defineEmits<{ close: [], skipped: [] }>()

const form = useTemplateRef("form")
const { state, reset } = useFormState(() => ({
  reason: "",
}))

const { mutate: skipStep, isPending } = useSkipStepMutation()

let skipSuccess = false

function onSubmit(event: FormSubmitEvent<SkipStepBody>) {
  skipStep({
    ...event.data,
    runId: props.step.runId,
    stepId: props.step.id,
  }, {
    onSuccess: () => {
      skipSuccess = true
      close()
    },
  })
}

function close() {
  reset()
  form.value?.clear()
  emit("close")
}

function afterModalClose() {
  // We do this after the modal has closed so focus can be restored properly
  if (skipSuccess) {
    skipSuccess = false
    emit("skipped")
  }
}

function keyboardSubmit() {
  if (isPending.value) return
  form.value?.submit()
}

</script>

<template>
  <UModal
    :open="open"
    :title="`Skip step ${step.templateStep.position + 1}?`"
    :description="step.templateStep.title"
    @update:open="close"
    @after:leave="afterModalClose"
  >
    <template #body>
      <UForm
        id="skip-step"
        ref="form"
        :schema="skipStepBodySchema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UFormField
          label="Reason"
          name="reason"
          required
          eager-validation
        >
          <UTextarea
            v-model="state.reason"
            placeholder="Why this step isn't required"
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
          form="skip-step"
          label="Skip step"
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
