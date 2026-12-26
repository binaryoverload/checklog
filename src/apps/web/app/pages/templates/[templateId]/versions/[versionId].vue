<script setup lang="ts">
import { useTemplateQuery, useTemplateVersionQuery } from "~/queries/templates.ts"

definePageMeta({ title: "Template Version" })

const route = useRoute()

const templateId = route.params.templateId as string
const templateVersionId = route.params.versionId as string

const templateQuery = useTemplateQuery(templateId)
const template = computed(() => templateQuery.data?.value)

const versionQuery = useTemplateVersionQuery(templateId, templateVersionId)
onServerPrefetch(versionQuery.suspense)
const version = computed(() => versionQuery.data?.value)
</script>

<template>
  <div v-if="template">
    <UBreadcrumb class="mb-8" :items="[{ label: 'Templates', to: '/templates' }, { label: template.name ?? 'Template', to: `/templates/${templateId}?tab=history` }, { label: version ? `Version ${version.version}` : 'Version' }]" />
    <UPageHeader v-if="version" :ui="{ title: 'flex items-center gap-3' }" class="mb-6">
      <template #title>
        Version {{ version.version }}
        <UBadge
          v-if="version.id === template.currentVersion?.id"
          label="Current"
          color="primary"
          variant="subtle"
        />
        <UBadge
          v-if="version.status === 'archived'"
          label="Archived"
          color="neutral"
          variant="subtle"
        />
      </template>
      <template v-if="version.publishedAt" #description>
        <div class="flex flex-wrap items-center gap-2">
          <span>Published <NuxtTime :datetime="version.publishedAt" date-style="medium" /></span>
          <template v-if="version.publishedBy">
            by <UserDisplay :user-id="version.publishedBy" />
          </template>
        </div>
      </template>
    </UPageHeader>
    <TemplateStepList v-if="version" :steps="version.steps" />
    <UAlert v-else-if="versionQuery.isError.value" color="error" title="Couldn't load this version" />
    <USkeleton v-else class="h-32 w-full" />
  </div>
</template>
