<script setup lang="ts">
import { useTemplateVersionsQuery } from "~/queries/templates.ts"

const props = defineProps<{
  templateId: string
  currentVersionId?: string
}>()

const { data: allTemplateVersions, isError } = useTemplateVersionsQuery(() => props.templateId)

const versions = computed(() => allTemplateVersions.value?.filter(v => v.status !== "draft"))
</script>

<template>
  <UEmpty
    v-if="versions?.length === 0"
    icon="i-lucide-history"
    title="No published versions yet"
    description="Each version you publish is listed here."
  />
  <div v-else-if="versions" class="divide-y divide-default rounded-md border border-default">
    <NuxtLink
      v-for="v in versions"
      :key="v.id"
      :to="`/templates/${templateId}/versions/${v.id}`"
      class="flex flex-wrap items-center gap-2 px-4 py-3 text-sm hover:bg-elevated/50"
    >
      <span class="font-medium">Version {{ v.version }}</span>
      <UBadge
        v-if="v.id === currentVersionId"
        label="Current"
        color="primary"
        variant="subtle"
      />
      <UBadge
        v-if="v.status === 'archived'"
        label="Archived"
        color="neutral"
        variant="subtle"
      />
      <span v-if="v.publishedAt" class="text-muted">
        Published <NuxtTime :datetime="v.publishedAt" date-style="medium" />
      </span>
    </NuxtLink>
  </div>
  <UAlert v-else-if="isError" color="error" title="Couldn't load the versions" />
  <USkeleton v-else class="h-32 w-full" />
</template>
