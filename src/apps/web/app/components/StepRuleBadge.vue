<script setup lang="ts">
defineProps<{
  isHalt: boolean
  skippable: boolean
}>()
</script>

<template>
  <UBadge
    v-if="isHalt"
    color="warning"
    variant="subtle"
    icon="i-lucide-octagon-pause"
    label="Blocks later steps"
  />
  <UBadge
    v-else-if="skippable"
    color="neutral"
    variant="subtle"
    icon="i-lucide-skip-forward"
    label="Skippable"
  />
</template>
