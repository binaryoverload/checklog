<script setup lang="ts">
import { micromark } from "micromark"

const props = defineProps<{
  source: string
}>()

const html = computed(() => micromark(
  props.source,
  {
    allowDangerousHtml: false,
    allowDangerousProtocol: false,
  },
))

</script>

<template>
  <div>
    <!-- eslint-disable-next-line vue/no-v-html -- Output from Micromark -->
    <div v-html="html"/>
  </div>
</template>
