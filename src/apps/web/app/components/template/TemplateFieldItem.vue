<script setup lang="ts">
import { compact } from "es-toolkit"

import type { TemplateFieldDto } from "@checklog/shared/api"

const props = defineProps<{
  field: TemplateFieldDto
}>()

const display = computed(() => fieldTypeDisplay[props.field.type])

const labelList = computed(() => compact([
  props.field.type !== "date" && display.value.label,
  ...describeFieldOptions(props.field.options),
]).join(" · "))
</script>

<template>
  <div class="flex items-start gap-2 px-4 py-2 text-sm">
    <UIcon :name="display.icon" class="mt-0.5 size-4 shrink-0 text-muted" />
    <div class="min-w-0">
      <p>
        <span class="font-medium">{{ field.label }}</span>
        <span v-if="!field.required" class="text-muted"> (optional)</span>
      </p>
      <p v-if="field.helpText">{{ field.helpText }}</p>
      <p class="text-muted mt-1">{{ labelList }}</p>
      <div v-if="field.options.type === 'dropdown'" class="flex flex-wrap gap-1 mt-2 items-center">
        <UBadge
          v-for="choice in field.options.choices"
          :key="choice.value"
          :label="choice.label"
          color="neutral"
          variant="subtle"
        />
      </div>
    </div>
  </div>
</template>
