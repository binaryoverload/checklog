<script setup lang="ts">
import type { Assignee } from "@checklog/shared/domain"
import { useMembersQuery } from "~/queries/members.ts"
import { useTeamsQuery } from "~/queries/teams.ts"

const props = defineProps<{
  assignee: Assignee | null
  assigneeMissing: boolean
}>()

const { data: membersData, isLoading: membersLoading } = useMembersQuery()
const { data: teamsData, isLoading: teamsLoading } = useTeamsQuery()

const name = computed(() => {
  const assignee = props.assignee
  if (assignee?.type === "member") {
    return membersData.value?.members.find(member => member.id === assignee.memberId)?.user.name
  }
  if (assignee?.type === "team") {
    return teamsData.value?.find(team => team.id === assignee.teamId)?.name
  }
  return undefined
})

</script>

<template>
  <div v-if="assigneeMissing" class="flex gap-1 items-center text-error">
    <UIcon name="i-lucide-user-x" /> Assignee removed
  </div>
  <div v-else-if="assignee == null">
    <slot name="no-assignee">
      No assignee
    </slot>
  </div>
  <div v-else-if="assignee.type === 'member'">
    <USkeleton v-if="membersLoading" class="h-4 w-24" />
    <template v-else>{{ name ?? "Unknown member" }}</template>
  </div>
  <div v-else-if="assignee.type === 'team'" class="flex gap-1 items-center">
    <UIcon name="i-lucide-users-round" class="size-4" />
    <USkeleton v-if="teamsLoading" class="h-4 w-24" />
    <template v-else>{{ name ?? "Unknown group" }}</template>
  </div>
  <div v-else-if="assignee.type === 'role'" class="flex gap-1 items-center">
    <UIcon name="i-lucide-shield" /> Any {{ assignee.role }}
  </div>
</template>
