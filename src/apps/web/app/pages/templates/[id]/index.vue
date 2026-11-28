<script setup lang="ts">
import type { ButtonProps } from "@nuxt/ui"
import { compact } from "es-toolkit"

import { templateAccessIncludes } from "@checklog/shared/domain"
import { useTemplateQuery } from "~/queries/templates.ts"

definePageMeta({ title: "Template" })

const route = useRoute()

const id = route.params.id as string

const templateQuery = useTemplateQuery(() => id)
const template = computed(() => templateQuery.data?.value)

const { archiveTemplate, archiveMutation, restoreTemplate, restoreMutation, startRun, startRunMutation } = useTemplateActions(template)

const archived = computed(() => template.value?.status === "archived")

const canEdit = computed(() => template.value != null && templateAccessIncludes(template.value.accessLevel, "edit"))
const canRun = computed(() => template.value != null && templateAccessIncludes(template.value.accessLevel, "run"))

const links = computed(() => compact<ButtonProps | undefined>([
  canEdit.value && !archived.value
    ? {
        label: "Edit",
        color: "primary",
        variant: "soft",
        icon: "i-lucide-pencil",
        to: `/templates/${id}/edit`,
      }
    : undefined,
  canRun.value && !archived.value
    ? {
        label: "Start run",
        color: "primary",
        icon: "i-lucide-circle-play",
        variant: "soft",
        loading: startRunMutation.isPending.value,
        onClick: () => startRun(),
      }
    : undefined,
  canEdit.value && !archived.value
    ? {
        label: "Archive",
        color: "error",
        icon: "i-lucide-archive",
        variant: "soft",
        loading: archiveMutation.isPending.value,
        onClick: archiveTemplate,
      }
    : undefined,
  canEdit.value && archived.value
    ? {
        label: "Restore",
        color: "success",
        icon: "i-lucide-archive-restore",
        variant: "soft",
        loading: restoreMutation.isPending.value,
        onClick: restoreTemplate,
      }
    : undefined,
]))

</script>

<template>
  <div v-if="template">
    <UBreadcrumb class="mb-8" :items="[{ label: 'Templates', to: '/templates' }, { label: template.name ?? 'Template' }]" />
    <UPageHeader
      :description="template.description ?? undefined"
      :ui="{ title: 'flex items-center gap-2' }"
      :links="links"
    >
      <template #title>
        <span class="flex items-center">
          {{ template.name }}
          <span class="flex gap-2 ml-4">
            <UBadge
              v-if="template.status === 'archived'"
              label="Archived"
              color="neutral"
              variant="outline"
              size="lg"
            />
            <VersionTags :template="template" size="lg" />
            <TemplateAccessLevelBadge :access-level="template.accessLevel" size="lg" />
          </span>
        </span>
      </template>
    </UPageHeader>
    <UTabs
      variant="link"
      :content="false"
      :items="[
        { label: 'Steps', disabled: template.currentVersion == null },
        { label: 'Details' },
        { label: 'Schedule' },
        { label: 'Access' },
        { label: 'History' }
      ]"
      class="w-full"
    />
  </div>
</template>
