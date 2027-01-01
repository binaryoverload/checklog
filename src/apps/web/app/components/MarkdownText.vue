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

const contentClasses = [
  "space-y-2",
  "[&_ul]:list-disc",
  "[&_ol]:list-decimal",
  "[&_ul]:pl-5",
  "[&_ol]:pl-5",
  "[&_a]:text-primary",
  "[&_a]:underline",
]

</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- micromark escapes dangerous HTML -->
  <div :class="contentClasses" v-html="html" />
</template>
