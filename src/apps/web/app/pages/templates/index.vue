<script setup lang="ts">
import type { ButtonProps, TableColumn } from "@nuxt/ui"
import { capitalize } from "es-toolkit"

import type { TemplateListItemDto } from "@checklog/shared/api"
import { templateStatuses } from "@checklog/shared/domain"
import { useTemplatesQuery } from "~/queries/templates.ts"

definePageMeta({ title: "Templates" })

const TemplateVersionTags = resolveComponent("TemplateVersionTags")
const TemplateAccessLevelBadge = resolveComponent("TemplateAccessLevelBadge")
const UserDisplay = resolveComponent("UserDisplay")
const NuxtLink = resolveComponent("NuxtLink")
const TemplateRowActions = resolveComponent("TemplateRowActions")

const columns: TableColumn<TemplateListItemDto>[] = [
  {
    header: "Name",
    cell: ({ row }) => {
      const { name, description } = row.original
      return h("div", { class: "space-y-1" }, [
        h(NuxtLink, { to: `/templates/${row.original.id}`, class: "font-semibold text-highlighted" }, () => name),
        description ? h("p", {}, description) : null,
      ])
    },
  },
  {
    header: "Version",
    cell: ({ row }) => {
      return h(TemplateVersionTags, { template: row.original })
    },
  },
  {
    header: "Access",
    cell: ({ row }) => h(TemplateAccessLevelBadge, { accessLevel: row.original.accessLevel }),
  },
  {
    header: "Steps",
    cell: ({ row }) => row.original.currentVersion?.stepCount ?? "-",
  },
  {
    header: "Created By",
    meta: { class: { th: "hidden xl:table-cell", td: "hidden xl:table-cell" } },
    cell: ({ row }) => h(UserDisplay, { userId: row.original.createdBy }),
  },
  {
    id: "actions",
    cell: ({ row }) => h(TemplateRowActions, { template: row.original }),
  },
]

const pageDescription = computed(() => `${data.value?.total ?? "-"} ${data.value?.total === 1 ? "template" : "templates"}`)

const can = useCan()

const pageLinks = computed<ButtonProps[]>(() => [
  {
    label: "New Template",
    color: "primary",
    variant: "soft",
    icon: "i-lucide-plus",
    onClick: () => createModalOpen.value = true,
    disabled: !can({ template: ["create"] }),
  },
])

const createModalOpen = ref(false)

const selectedTab = useQueryVariable("status", "active", templateStatuses)
const page = useQueryVariableInteger("page", 1, 1)

watch(selectedTab, () => {
  page.value = 1
})

const tabItems = templateStatuses.map(s => ({ label: capitalize(s), value: s }))

const itemsPerPage = 10

const { data, isLoading, isError } = useTemplatesQuery(() => ({ status: selectedTab.value, limit: itemsPerPage, page: page.value }))

const templates = computed(() => data.value?.items ?? [])
const total = computed(() => data.value?.total)
</script>

<template>
  <div>
    <TemplateCreateModal :open="createModalOpen" @close="createModalOpen = false" />
    <UPageHeader
      title="Templates"
      :description="pageDescription"
      :links="pageLinks"
    />
    <div class="w-max">
      <UTabs
        v-model="selectedTab"
        variant="pill"
        :items="tabItems"
        :content="false"
      />
    </div>

    <ErrorAlert v-if="isError" title="Couldn't load the templates" class="mt-4" />
    <UTable
      v-else
      :ui="{ tr: 'data-[selectable=true]:cursor-pointer' }"
      :loading="isLoading"
      :data="templates"
      :columns="columns"
      empty="No templates yet"
      @select="(_event, row) => navigateTo(`/templates/${row.original.id}`)"
    />
    <div v-if="(total ?? 0) > itemsPerPage" class="flex justify-center py-4">
      <UPagination v-model:page="page" :total="total ?? 0" :items-per-page="itemsPerPage" />
    </div>
  </div>
</template>
