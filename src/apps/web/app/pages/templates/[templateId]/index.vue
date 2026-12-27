<script setup lang="ts">
import type { ButtonProps } from "@nuxt/ui"
import { compact } from "es-toolkit"

import { templateAccessIncludes } from "@checklog/shared/domain"
import { useSchedulesQuery } from "~/queries/schedules.ts"
import { useTemplateQuery, useTemplateVersionQuery } from "~/queries/templates.ts"

definePageMeta({ title: "Template" })

const route = useRoute()

const id = route.params.templateId as string

const templateQuery = useTemplateQuery(id)
const template = computed(() => templateQuery.data?.value)

const currentVersionQuery = useTemplateVersionQuery(id, () => template.value?.currentVersion?.id)
const currentVersion = computed(() => currentVersionQuery.data?.value)

const schedulesQuery = useSchedulesQuery({ templateId: id })
const nextRunAt = computed(() => schedulesQuery.data.value
  ?.flatMap(s => s.status === "active" && s.nextRunAt ? [s.nextRunAt] : [])
  .sort()[0])

const tabs = ["steps", "schedule", "history"]

const tab = computed({
  get: () => tabs.find(value => value === route.query.tab) ?? "steps",
  set: value => navigateTo({ query: { ...route.query, tab: value } }, { replace: true }),
})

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
  canRun.value && !archived.value && template.value?.currentVersion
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
      <p v-if="nextRunAt" class="mt-2 flex items-center gap-1.5 text-sm text-muted">
        <UIcon name="i-lucide-calendar-clock" class="size-4" />
        <UTooltip text="Shown in your time zone">
          <span>Next run <NuxtTime
            :datetime="nextRunAt"
            date-style="medium"
            time-style="short"
            class="font-medium text-highlighted"
          /></span>
        </UTooltip>
      </p>
    </UPageHeader>
    <UTabs
      v-model="tab"
      variant="link"
      :content="false"
      :items="[
        { label: 'Steps', value: 'steps' },
        { label: 'Schedule', value: 'schedule' },
        { label: 'History', value: 'history' }
      ]"
      :ui="{
        root: 'items-start overflow-x-auto pb-px [scrollbar-width:none]',
        list: 'min-w-max',
        trigger: 'shrink-0',
      }"
      class="w-full"
    />
    <div class="mt-4">
      <div v-if="tab === 'steps'">
        <UEmpty
          v-if="!template.currentVersion"
          icon="i-lucide-file-pen"
          title="Not published yet"
          description="Steps appear here once the template is published."
        />
        <TemplateStepList v-else-if="currentVersion" :steps="currentVersion.steps" />
        <ErrorAlert v-else-if="currentVersionQuery.isError.value" title="Couldn't load the steps" />
        <USkeleton v-else class="w-full h-32" />
      </div>
      <div v-else-if="tab === 'schedule'">
        <TemplateScheduleList :template-id="template.id" />
      </div>
      <div v-else-if="tab === 'history'">
        <TemplateVersionList :template-id="template.id" :current-version-id="template.currentVersion?.id" />
      </div>
    </div>
  </div>
</template>
