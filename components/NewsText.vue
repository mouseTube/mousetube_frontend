<script setup lang="ts">
// The text of a news, with its line breaks and its links inside the sentences.
import { newsParts } from '@/composables/newsText';

defineProps<{ text: string }>();
</script>

<template>
  <p class="news-text mb-0 text-body-1">
    <template v-for="(part, index) in newsParts(text)" :key="index">
      <a v-if="part.href" :href="part.href" target="_blank" rel="noopener" class="news-inline">{{
        part.text
      }}</a>
      <template v-else>{{ part.text }}</template>
    </template>
  </p>
</template>

<style scoped>
.news-text {
  white-space: pre-line;
  overflow-wrap: anywhere;
}
.news-inline {
  color: #222;
  text-decoration: underline;
  text-decoration-color: #bbb;
  text-underline-offset: 3px;
}
.news-inline:hover {
  text-decoration-color: #c62828;
}
</style>
