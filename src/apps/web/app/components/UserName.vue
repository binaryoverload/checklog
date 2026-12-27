<script setup lang="ts">
import { systemScheduleActor } from "@checklog/shared/auth"
import { useMemberQuery } from "~/queries/members.ts"

const props = defineProps<{
  // A user ID, or a system actor such as systemScheduleActor
  userId: string
}>()

const { data: member, isLoading } = useMemberQuery(() => props.userId)

const name = computed(() => {
  if (props.userId === systemScheduleActor) return "Scheduled"
  return member.value?.user.name ?? "Unknown user"
})

</script>

<template>
  <USkeleton v-if="isLoading && userId !== systemScheduleActor" as="span" class="inline-block w-24 h-4 align-middle" />
  <span v-else>
    {{ name }}
  </span>
</template>
