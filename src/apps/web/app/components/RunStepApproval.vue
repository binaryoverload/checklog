<script setup lang="ts">
import type { ApprovalRequestDto } from "@checklog/shared/api"

defineProps<{ approval: ApprovalRequestDto }>()

const statuses = {
  pending: { label: "Waiting for approval", color: "warning", icon: "i-lucide-hourglass" },
  approved: { label: "Approved", color: "success", icon: "i-lucide-check" },
  rejected: { label: "Rejected", color: "error", icon: "i-lucide-x" },
} as const
</script>

<template>
  <div class="flex flex-col items-start gap-2 text-sm">
    <UBadge v-bind="statuses[approval.status]" variant="subtle" />
    <ul v-if="approval.decisions.length > 0" class="flex flex-col gap-2">
      <li v-for="decision in approval.decisions" :key="decision.id">
        <p v-if="decision.comment" class="whitespace-pre-line wrap-break-word">{{ decision.comment }}</p>
        <p class="text-muted">
          {{ statuses[decision.decision].label }} by <UserName :user-id="decision.createdBy" /> on <NuxtTime :datetime="decision.createdAt" date-style="medium" time-style="short" />
        </p>
      </li>
    </ul>
  </div>
</template>
