<script setup lang="ts">
import { useMemberQuery } from "~/queries/members.ts"

const props = defineProps<{
  userId: string
}>()

const { data: member, isLoading } = useMemberQuery(() => props.userId)

</script>

<template>
  <UUser v-if="member" :name="member.user.name" :avatar="{ src: member.user?.image ?? undefined, alt: member.user.name }" />
  <div v-else-if="!member && isLoading" class="flex items-center gap-2">
    <USkeleton class="rounded-full size-8" />
    <USkeleton class="w-24 h-4 rounded-sm" />
  </div>
  <p v-else>Unknown user</p>
</template>
