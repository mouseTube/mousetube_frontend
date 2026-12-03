<script setup lang="ts">
// One news, as the visitors see it. By default a short preview with "Read more", which opens the
// page of the news; with `full`, the whole news. The external link is told apart by its icon.
import { useMediaUrl } from '@/composables/useApiBaseUrl';
import { plainNewsText, siteOf } from '@/composables/newsText';

// heading: the level of the title, which depends on the page. The image is shown on the page of the
// news (`full`) and where `withImage` asks for it (the list of the news), not on the home page.
// There, a news without an image shows the logo, in a frame of the same size.
const props = defineProps<{
  news: {
    id: number;
    date: string;
    title: string;
    text: string;
    link: string;
    image?: string | null;
    image_alt?: string;
  };
  heading?: string;
  full?: boolean;
  withImage?: boolean;
}>();

const mediaBase = useMediaUrl('');
const picture = computed(() =>
  props.news.image
    ? { src: mediaBase + props.news.image, alt: props.news.image_alt || '' }
    : { src: '/logo_mousetube_big.png', alt: '', class: 'news-frame--logo' }
);
</script>

<template>
  <div :class="{ 'news-item--side': withImage && !full }">
    <img v-if="withImage && !full" v-bind="picture" class="news-frame news-thumb" loading="lazy" />
    <div class="news-body">
      <div class="news-date">{{ news.date.split('-').reverse().join('/') }}</div>
      <component :is="heading || 'h3'" class="news-title" :class="{ 'news-title--full': full }">
        <template v-if="full">{{ news.title }}</template>
        <nuxt-link v-else :to="`/news/${news.id}`">{{ news.title }}</nuxt-link>
      </component>
      <img v-if="full" v-bind="picture" class="news-frame news-image" />
      <news-text v-if="full" :text="news.text" />
      <p v-else class="news-excerpt text-body-1">{{ plainNewsText(news.text) }}</p>
      <div v-if="!full || news.link" class="d-flex flex-wrap align-center ga-4 mt-2">
        <nuxt-link v-if="!full" :to="`/news/${news.id}`" class="news-more">
          Read more<span class="d-sr-only">: {{ news.title }}</span>
          <v-icon size="16">mdi-arrow-right</v-icon>
        </nuxt-link>
        <a
          v-if="news.link"
          :href="news.link"
          target="_blank"
          rel="noopener noreferrer"
          class="news-external"
        >
          {{ siteOf(news.link) }}
          <v-icon size="15">mdi-open-in-new</v-icon>
          <span class="d-sr-only">(external link, new tab)</span>
        </a>
      </div>
    </div>
  </div>
</template>

<style scoped>
.news-item--side {
  display: flex;
  flex-direction: row-reverse;
  align-items: flex-start;
  gap: 20px;
}
.news-body {
  flex: 1;
  min-width: 0;
}
/* the whole image in a frame that does not depend on its shape */
.news-frame {
  border: 1px solid #eee;
  border-radius: 6px;
  background: #fafafa;
  object-fit: contain;
}
.news-frame--logo {
  padding: 12px;
}
.news-thumb {
  flex: none;
  width: 180px;
  height: 120px;
}
.news-image {
  display: block;
  width: 100%;
  max-width: 360px;
  aspect-ratio: 3 / 2;
  margin: 0 auto 16px;
}
@media (max-width: 599px) {
  .news-item--side {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }
  .news-thumb {
    width: 100%;
    height: 160px;
  }
}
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
