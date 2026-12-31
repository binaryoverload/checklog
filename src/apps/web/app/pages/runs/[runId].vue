<script setup lang="ts">
import { useRunQuery } from "~/queries/runs.ts"

definePageMeta({ title: "Run" })

const route = useRoute()

const id = route.params.runId as string

const { data: run } = useRunQuery(id)

const waitingForStep = computed(() => {
  const halt = run.value?.steps.find(s => s.templateStep.isHalt && s.status === "pending")
  return halt && halt.templateStep.position + 1
})

// TODO (person): how many steps are resolved
// TODO (person): show ErrorAlert when the run can't be loaded, and a skeleton while it loads
</script>

<template>
  <div v-if="run">
    <div class="flex flex-col gap-6">
      <RunStepItem
        v-for="step in run.steps"
        :key="step.id"
        :step="step"
        :run-status="run.status"
        :waiting-for-step="waitingForStep"
      />
    </div>
    <!-- TODO (person): breadcrumb and header: name, RunStatusBadge, the template's name when the viewer can see it, and who started it and when -->
    <!-- TODO (person): progress, as resolved steps out of the total -->
    <!-- TODO (person): fill in fields, complete, skip, add notes, reassign, cancel, and approve or reject -->
  </div>
</template>
