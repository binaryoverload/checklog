<script setup lang="ts">
import type { TemplateStepKind } from "@checklog/shared/domain"

defineProps<{
  step: { isHalt: boolean, skippable: boolean, kind: TemplateStepKind }
}>()
</script>

<template>
  <UBadge
    v-if="step.isHalt"
    color="warning"
    variant="subtle"
    icon="i-lucide-octagon-pause"
    label="Blocks later steps"
  />
  <UBadge
    v-else-if="step.skippable"
    color="neutral"
    variant="subtle"
    icon="i-lucide-skip-forward"
    label="Skippable"
  />
  <UBadge
    v-if="step.kind === 'approval'"
    color="neutral"
    variant="subtle"
    icon="i-lucide-stamp"
    label="Approval"
  />
</template>
