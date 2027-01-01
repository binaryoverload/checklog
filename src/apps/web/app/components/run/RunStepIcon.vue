<script setup lang="ts">
import type { RunStepStatus, RunStatus } from "@checklog/shared/domain"

defineProps<{
  status: RunStepStatus
  runStatus: RunStatus
  blocked: boolean
}>()
</script>

<template>
  <div class="flex items-center justify-center p-2 rounded-md bg-muted">
    <UIcon v-if="status === 'completed'" name="i-lucide-check" class="text-success" />
    <UIcon v-else-if="status === 'skipped'" name="i-lucide-skip-forward" class="text-muted" />
    <UIcon v-else-if="blocked" name="i-lucide-lock" class="text-muted" />
    <UIcon v-else name="i-lucide-square-check" :class="runStatus === 'in_progress' ? 'text-primary' : 'text-muted'" />
  </div>
</template>
