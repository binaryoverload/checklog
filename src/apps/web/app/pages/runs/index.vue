<script setup lang="ts">
import type { TableColumn } from "@nuxt/ui"

import type { RunListItemDto } from "@checklog/shared/api"
import { runListScopes, runStatuses } from "@checklog/shared/domain"
import { useRunsQuery } from "~/queries/runs.ts"

definePageMeta({ title: "Runs" })

const NuxtLink = resolveComponent("NuxtLink")
const NuxtTime = resolveComponent("NuxtTime")
const RunStatusBadge = resolveComponent("RunStatusBadge")
const UserName = resolveComponent("UserName")

const scopeItems = [
  { label: "All", value: "all" },
  { label: "Assigned to me", value: "mine" },
  { label: "My groups and roles", value: "groups" },
]
const statusItems = [
  { label: "In progress", value: "in_progress" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
  { label: "Any status", value: "any" },
]

const scope = useQueryVariable("scope", "all", runListScopes)
const status = useQueryVariable("status", "in_progress", [...runStatuses, "any"] as const)
const page = useQueryVariableInteger("page", 1, 1)

watch([scope, status], () => {
  page.value = 1
})

const itemsPerPage = 10

const { data, isLoading, isError } = useRunsQuery(() => ({
  scope: scope.value,
  status: status.value === "any" ? undefined : status.value,
  page: page.value,
  limit: itemsPerPage,
}))

const columns: TableColumn<RunListItemDto>[] = [
  {
    header: "Name",
    cell: ({ row }) => {
      const { name, templateName } = row.original
      return h("div", { class: "space-y-1" }, [
        h(NuxtLink, { to: `/runs/${row.original.id}`, class: "font-semibold text-highlighted" }, () => name),
        templateName ? h("p", { class: "text-muted" }, templateName) : null,
      ])
    },
  },
  {
    header: "Status",
    cell: ({ row }) => h(RunStatusBadge, { status: row.original.status }),
  },
  {
    header: "Progress",
    cell: ({ row }) => `${row.original.resolvedStepCount} of ${row.original.stepCount} steps`,
  },
  {
    header: "Started",
    cell: ({ row }) => h("div", { class: "space-y-1" }, [
      h(NuxtTime, { datetime: row.original.createdAt, dateStyle: "medium", timeStyle: "short" }),
      h("p", { class: "text-muted" }, [h(UserName, { userId: row.original.createdBy })]),
    ]),
  },
]

const runs = computed(() => data.value?.items ?? [])
const total = computed(() => data.value?.total)
const pageDescription = computed(() => `${total.value ?? "-"} ${total.value === 1 ? "run" : "runs"}`)
</script>

<template>
  <div>
    <UPageHeader
      title="Runs"
      :description="pageDescription"
    />
    <div class="flex flex-wrap items-center justify-between gap-2">
      <UTabs
        v-model="scope"
        variant="pill"
        :items="scopeItems"
        :content="false"
      />
      <USelect
        v-model="status"
        :items="statusItems"
        aria-label="Status"
        class="w-40"
      />
    </div>

    <ErrorAlert v-if="isError" title="Couldn't load the runs" class="mt-4" />
    <UTable
      v-else
      :ui="{ tr: 'data-[selectable=true]:cursor-pointer' }"
      :loading="isLoading"
      :data="runs"
      :columns="columns"
      empty="No runs match these filters"
      @select="(_event, row) => navigateTo(`/runs/${row.original.id}`)"
    />
    <div v-if="(total ?? 0) > itemsPerPage" class="flex justify-center py-4">
      <UPagination v-model:page="page" :total="total ?? 0" :items-per-page="itemsPerPage" />
    </div>
  </div>
</template>
