<script setup lang="ts">
// The "What's new?" block of the home page. The administrators write the news and choose how many
// are shown and how (list, cards or carousel) in /news/manage; nothing is shown when there is none.
import axios from 'axios';
import { useApiBaseUrl } from '@/composables/useApiBaseUrl';

interface News {
  id: number;
  date: string;
  title: string;
  text: string;
  link: string;
}

const apiBaseUrl = useApiBaseUrl();
const news = ref<News[]>([]);
const display = ref('carousel');
const slide = ref(0); // the news shown by the carousel
const loading = ref(true); // a placeholder holds the place of the news meanwhile
// `loaded`: the block has its final height, what is below it no longer moves
const emit = defineEmits<(e: 'loaded') => void>();

onMounted(async () => {
  try {
    const { data } = await axios.get(`${apiBaseUrl}/news/home/`, { timeout: 5000 });
    display.value = data.display;
    news.value = data.news;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('error while loading the news :', error);
  }
  loading.value = false;
  await nextTick();
  emit('loaded');
});
</script>

<template>
  <!-- no band behind them: the white cards stand out on the page -->
  <section v-if="loading || news.length" aria-labelledby="news-title" :aria-busy="loading">
    <div class="d-flex align-center justify-space-between flex-wrap ga-2 mb-3">
      <h2 id="news-title" class="text-h5 font-weight-bold d-flex align-center">
        <v-icon class="me-2">mdi-newspaper-variant-outline</v-icon>
        What’s new?
      </h2>
      <v-btn to="/news" variant="text" size="small" append-icon="mdi-arrow-right">All news</v-btn>
    </div>

    <!-- the shape of the carousel, the default display: one card and the arrows -->
    <template v-if="loading">
      <div class="news-card news-skeleton">
        <v-skeleton-loader type="heading, paragraph" loading-text="Loading the news" />
      </div>
      <div class="news-skeleton-arrows mt-3" />
    </template>

    <v-row v-else-if="display === 'cards'" dense>
      <v-col v-for="item in news" :key="item.id" cols="12" sm="6" md="4">
        <article class="news-card h-100">
          <news-item :news="item" />
        </article>
      </v-col>
    </v-row>

    <!-- it does not turn by itself: the reader keeps the time to read -->
    <div v-else-if="display === 'carousel'" aria-roledescription="carousel">
      <v-window v-model="slide" continuous aria-live="polite">
        <v-window-item v-for="(item, index) in news" :key="item.id" :value="index">
          <article class="news-card">
            <news-item :news="item" />
          </article>
        </v-window-item>
      </v-window>
      <div v-if="news.length > 1" class="d-flex align-center justify-center ga-3 mt-3">
        <v-btn
          icon="mdi-chevron-left"
          variant="text"
          size="small"
          aria-label="Previous news"
          @click="slide = (slide + news.length - 1) % news.length"
        />
        <span class="news-position text-body-2">{{ slide + 1 }} / {{ news.length }}</span>
        <v-btn
          icon="mdi-chevron-right"
          variant="text"
          size="small"
          aria-label="Next news"
          @click="slide = (slide + 1) % news.length"
        />
      </div>
    </div>

    <div v-else class="d-flex flex-column ga-3">
      <article v-for="item in news" :key="item.id" class="news-card">
        <news-item :news="item" />
      </article>
    </div>
  </section>
</template>

<style scoped>
/* the cards of the lists of the site: a visible edge, the brand color on the left */
.news-card {
  padding: 16px 20px;
  border: 1.5px solid #d6d6d6;
  border-left: 5px solid rgb(var(--v-theme-primary));
  border-radius: 16px;
  background: #fff;
}
.news-skeleton {
  min-height: 210px; /* about the height of a news of the carousel */
}
.news-skeleton-arrows {
  height: 40px;
}
@media (prefers-reduced-motion: reduce) {
  .news-skeleton :deep(.v-skeleton-loader__bone::after) {
    animation: none;
  }
}
</style>
