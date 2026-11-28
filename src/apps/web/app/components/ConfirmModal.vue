<script setup lang="ts">
import type { ButtonProps } from "@nuxt/ui"

import { toArray } from "@checklog/shared/utils"

export interface ConfirmOptions {
  title: string
  description?: string | string[]
  confirmLabel?: string
  cancelLabel?: string
  color?: ButtonProps["color"]
}

defineProps<ConfirmOptions>()

defineEmits<{ close: [confirmed: boolean] }>()

</script>

<template>
  <UModal
    :title="title"
    :ui="{
      footer: 'justify-end',
      description: 'space-y-2'
    }"
    @update:open="$emit('close', false)"
  >
    <template v-if="description" #description>
      <span v-for="line in toArray(description)" :key="line" class="block">{{ line }}</span>
    </template>
    <template #footer>
      <div class="flex gap-2">
        <UButton color="neutral" @click="$emit('close', false)">{{ cancelLabel || 'Cancel' }}</UButton>
        <UButton :color="color" :variant="color === 'error' ? 'solid' : 'soft'" @click="$emit('close', true)">{{ confirmLabel || 'Confirm' }}</UButton>
      </div>
    </template>
  </UModal>
</template>
