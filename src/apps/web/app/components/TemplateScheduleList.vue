<script setup lang="ts">
import { describeRecurrence, scheduleStatuses } from "@checklog/shared/domain"
import { describeTimezone } from "@checklog/shared/utils"
import { useSchedulesQuery } from "~/queries/schedules.ts"

const props = defineProps<{ templateId: string }>()

const { data: allSchedules, isError } = useSchedulesQuery(() => ({ templateId: props.templateId }))

const schedules = computed(() => allSchedules.value?.toSorted(
  (a, b) => scheduleStatuses.indexOf(a.status) - scheduleStatuses.indexOf(b.status),
))
</script>

<template>
  <UEmpty
    v-if="schedules?.length === 0"
    icon="i-lucide-calendar-clock"
    title="No schedules"
    description="Runs of this template are started by hand."
  />
  <ul
    v-else-if="schedules"
    class="divide-y divide-default rounded-md border border-default sm:grid sm:grid-cols-[fit-content(28rem)_auto_1fr] sm:gap-x-6"
  >
    <li
      v-for="s in schedules"
      :key="s.id"
      class="flex flex-wrap items-center gap-x-2 gap-y-1 px-4 py-3 text-sm sm:col-span-full sm:grid sm:grid-cols-subgrid sm:gap-x-6"
    >
      <span class="w-full font-medium" :class="{ 'text-muted': s.status === 'archived' }">{{ describeRecurrence(s.recurrence) }}</span>
      <UTooltip :text="s.timezone">
        <span class="justify-self-start text-muted">{{ describeTimezone(s.timezone, s.nextRunAt ? new Date(s.nextRunAt) : new Date()) }}</span>
      </UTooltip>
      <UBadge
        v-if="s.status === 'paused'"
        label="Paused"
        color="warning"
        variant="subtle"
        class="justify-self-start"
      />
      <UBadge
        v-else-if="s.status === 'archived'"
        label="Archived"
        color="neutral"
        variant="subtle"
        class="justify-self-start"
      />
      <UTooltip v-else-if="s.nextRunAt" text="Shown in your time zone">
        <span class="whitespace-nowrap text-muted justify-self-start">
          Next run <NuxtTime
            :datetime="s.nextRunAt"
            date-style="medium"
            time-style="short"
            class="font-medium text-highlighted"
          />
        </span>
      </UTooltip>
      <span v-else class="text-muted">No more runs</span>
    </li>
  </ul>
  <ErrorAlert v-else-if="isError" title="Couldn't load the schedules" />
  <USkeleton v-else class="h-32 w-full" />
</template>
