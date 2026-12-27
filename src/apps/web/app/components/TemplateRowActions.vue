<script setup lang="ts">
import type { TemplateListItemDto } from "@checklog/shared/api"
import { templateAccessIncludes } from "@checklog/shared/domain"

const props = defineProps<{ template: TemplateListItemDto }>()

const { startRun, startRunMutation } = useTemplateActions(() => props.template)

const active = computed(() => props.template.status === "active")
const canRun = computed(() => active.value && props.template.currentVersion != null && templateAccessIncludes(props.template.accessLevel, "run"))
const canEdit = computed(() => active.value && templateAccessIncludes(props.template.accessLevel, "edit"))

</script>

<template>
  <div class="flex justify-end gap-2">
    <UTooltip v-if="canRun" text="Start run">
      <UButton
        size="sm"
        variant="soft"
        icon="i-lucide-circle-play"
        :loading="startRunMutation.isPending.value"
        :aria-label="`Start a run of ${template.name}`"
        @click="startRun"
      />
    </UTooltip>
    <UTooltip v-if="canEdit" text="Edit">
      <UButton
        size="sm"
        variant="ghost"
        color="neutral"
        icon="i-lucide-pencil"
        :aria-label="`Edit ${template.name}`"
        :to="`/templates/${props.template.id}/edit`"
      />
    </UTooltip>
  </div>
</template>
