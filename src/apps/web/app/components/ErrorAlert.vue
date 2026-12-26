<script setup lang="ts">
defineProps<{
  title: string
}>()
</script>

<template>
  <UAlert
    color="error"
    variant="subtle"
    icon="i-lucide-circle-alert"
    :title="title"
  />
</template>
