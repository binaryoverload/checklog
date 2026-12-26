<script setup lang="ts">
import type { TemplateStepWithFieldsDto } from "@checklog/shared/api"

defineProps<{
  steps: TemplateStepWithFieldsDto[]
}>()
</script>

<template>
  <div class="flex flex-col gap-6">
    <div v-for="step in steps" :key="step.id">
      <div class="flex gap-2 items-start">
        <StepKindIcon :kind="step.kind" />
        <div class="mt-1 min-w-0 flex-1">
          <p class="flex flex-wrap items-center gap-2 font-medium">
            <span>{{ step.position + 1 }}. {{ step.title }}</span>
            <StepRuleBadge :is-halt="step.isHalt" :skippable="step.skippable" />
          </p>
          <div class="flex flex-wrap gap-x-2 text-muted text-sm">
            <AssigneeDisplay :assignee="step.assignee" :assignee-missing="step.assigneeMissing" />
            <span v-if="step.dueOffset" class="flex gap-1 items-center"><UIcon name="i-lucide-clock" /> {{ formatDueOffset(step.dueOffset) }} after the run starts</span>
          </div>
          <MarkdownText v-if="step.instructions" :source="step.instructions" class="mt-2 text-sm" />
          <div v-if="step.fields.length > 0" class="border border-default rounded-md divide-y divide-default mt-3">
            <TemplateFieldItem v-for="field in step.fields" :key="field.id" :field="field" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
