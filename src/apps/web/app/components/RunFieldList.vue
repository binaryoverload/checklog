<script setup lang="ts">
import type { RunFieldWithValueDto } from "@checklog/shared/api"
import { formatFieldValue, isEmptyFieldValue } from "@checklog/shared/domain"

defineProps<{
  fields: RunFieldWithValueDto[]
}>()
</script>

<template>
  <dl class="text-sm border divide-y rounded-md border-default divide-default">
    <div v-for="field in fields" :key="field.id" class="px-3 py-2 sm:grid sm:grid-cols-2 sm:gap-4">
      <dt class="text-muted">{{ field.label }}</dt>
      <dd v-if="field.value == null || isEmptyFieldValue(field.value)" class="text-dimmed">Not filled in</dd>
      <dd v-else-if="field.value.type === 'date' && field.value.dateType === 'datetime'">
        <NuxtTime :datetime="field.value.value" date-style="medium" time-style="short" />
      </dd>
      <dd v-else class="min-w-0 whitespace-pre-line wrap-break-word">{{ formatFieldValue(field.options, field.value) }}</dd>
    </div>
  </dl>
</template>
