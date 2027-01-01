<script setup lang="ts">
import type { RunStatus } from "@checklog/shared/domain"

defineProps<{
  status: RunStatus
  size?: "sm" | "md" | "lg"
}>()

const statuses = {
  in_progress: { label: "In progress", color: "primary" },
  completed: { label: "Completed", color: "success" },
  cancelled: { label: "Cancelled", color: "neutral" },
} as const
</script>

<template>
  <UBadge v-bind="statuses[status]" variant="subtle" :size="size ?? 'md'" />
</template>
