<script setup lang="ts">
import { useTemplateQuery } from "~/queries/templates.ts"

const props = defineProps<{ templateId: string }>()

// Someone assigned a step may not be able to view the template, so nothing shows when it can't be loaded
const { data: template } = useTemplateQuery(() => props.templateId)
</script>

<template>
  <NuxtLink v-if="template" :to="`/templates/${template.id}`" class="text-primary hover:underline">{{ template.name }}</NuxtLink>
</template>
