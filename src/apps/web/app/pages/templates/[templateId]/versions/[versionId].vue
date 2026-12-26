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
    <!-- TODO (person): show the version's status and who published it -->
    <UBreadcrumb class="mb-8" :items="[{ label: 'Templates', to: '/templates' }, { label: template.name ?? 'Template', to: `/templates/${templateId}?tab=history` }, { label: version ? `Version ${version.version}` : 'Version' }]" />
    <UPageHeader v-if="version" :title="`Version ${version.version}`" class="mb-6">
      <template v-if="version.publishedAt" #description>
        Published <NuxtTime :datetime="version.publishedAt" date-style="medium" />
      </template>
    </UPageHeader>
    <TemplateStepList v-if="version" :steps="version.steps" />
    <UAlert v-else-if="versionQuery.isError.value" color="error" title="Couldn't load this version" />
    <USkeleton v-else class="h-32 w-full" />
  </div>
</template>
