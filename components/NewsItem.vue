<script setup lang="ts">
// One news, as the visitors see it. By default a short preview with "Read more", which opens the
// page of the news; with `full`, the whole news. The external link is told apart by its icon.
import { plainNewsText, siteOf } from '@/composables/newsText';

// heading: the level of the title, which depends on the page
defineProps<{
  news: { id: number; date: string; title: string; text: string; link: string };
  heading?: string;
  full?: boolean;
}>();
</script>

<template>
  <div>
    <div class="news-date">{{ news.date.split('-').reverse().join('/') }}</div>
    <component :is="heading || 'h3'" class="news-title" :class="{ 'news-title--full': full }">
      <template v-if="full">{{ news.title }}</template>
      <nuxt-link v-else :to="`/news/${news.id}`">{{ news.title }}</nuxt-link>
    </component>
    <news-text v-if="full" :text="news.text" />
    <p v-else class="news-excerpt text-body-1">{{ plainNewsText(news.text) }}</p>
    <div v-if="!full || news.link" class="d-flex flex-wrap align-center ga-4 mt-2">
      <nuxt-link v-if="!full" :to="`/news/${news.id}`" class="news-more">
        Read more<span class="d-sr-only">: {{ news.title }}</span>
        <v-icon size="16">mdi-arrow-right</v-icon>
      </nuxt-link>
      <a v-if="news.link" :href="news.link" target="_blank" rel="noopener" class="news-external">
        {{ siteOf(news.link) }}
        <v-icon size="15">mdi-open-in-new</v-icon>
        <span class="d-sr-only">(external link, new tab)</span>
      </a>
    </div>
  </div>
</template>

<style scoped>
.news-date {
  margin-bottom: 2px;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: #666;
}
.news-title {
  margin: 0 0 6px;
  font-size: 1.1rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}
.news-title--full {
  margin-bottom: 14px;
  font-size: 1.6rem;
}
.news-title a {
  color: inherit;
  text-decoration: none;
}
.news-title a:hover {
  text-decoration: underline;
}
.news-excerpt {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
}
.news-more {
  color: rgb(var(--v-theme-primary));
  font-weight: 700;
  text-decoration: none;
}
.news-external {
  color: #555;
  text-decoration: none;
}
.news-more:hover,
.news-external:hover {
  text-decoration: underline;
}
</style>
