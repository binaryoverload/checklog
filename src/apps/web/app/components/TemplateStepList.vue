<script setup lang="ts">
import type { TemplateStepWithFieldsDto } from "@checklog/shared/api"

defineProps<{
  steps: TemplateStepWithFieldsDto[]
}>()
</script>

<template>
  <div class="flex flex-col gap-6">
    <div v-for="step in steps" :key="step.id">
      <div class="flex items-start gap-2">
        <StepKindIcon :kind="step.kind" />
        <div class="flex-1 min-w-0 mt-1">
          <p class="flex flex-wrap items-center gap-2 font-medium">
            <span>{{ step.position + 1 }}. {{ step.title }}</span>
            <StepBadges :step="step" />
          </p>
          <div class="flex flex-wrap text-sm gap-x-2 text-muted">
            <AssigneeDisplay :assignee="step.assignee" :assignee-missing="step.assigneeMissing" />
            <span v-if="step.dueOffset" class="flex items-center gap-1"><UIcon name="i-lucide-clock" /> {{ formatDueOffset(step.dueOffset) }} after the run starts</span>
          </div>
          <MarkdownText v-if="step.instructions" :source="step.instructions" class="mt-2 text-sm" />
          <div v-if="step.fields.length > 0" class="mt-3 border divide-y rounded-md border-default divide-default">
            <TemplateFieldItem v-for="field in step.fields" :key="field.id" :field="field" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
