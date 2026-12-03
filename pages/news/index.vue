<script setup lang="ts">
// Every published news, the newest first, 10 by page (the page size of the API).
import axios from 'axios';
import { Newspaper } from '@lucide/vue';
import { useAuth, isStaff } from '@/composables/useAuth';
import { useApiBaseUrl } from '@/composables/useApiBaseUrl';

interface News {
  id: number;
  date: string;
  title: string;
  text: string;
  link: string;
  image?: string | null;
  image_alt?: string;
}

useSeoMeta({
  title: 'News',
  description: 'The news of mouseTube and of the research on rodent ultrasonic vocalizations.',
});

const apiBaseUrl = useApiBaseUrl();
useAuth();
const items = ref<News[]>([]);
const page = ref(1);
const pages = ref(1);
const count = ref(0);
const loading = ref(true);
const failed = ref(false);

async function load() {
  loading.value = true;
  failed.value = false;
  try {
    const { data } = await axios.get(`${apiBaseUrl}/news/`, { params: { page: page.value } });
    items.value = data.results;
    count.value = data.count;
    pages.value = Math.ceil(data.count / 10) || 1;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('error while loading the news :', error);
    failed.value = true;
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <!-- the head of the list pages (vocalizations, hardware...): title, count, what the page is -->
  <v-main>
    <v-container fluid>
      <v-card variant="flat" class="mx-auto pb-8" max-width="1000">
        <div class="d-flex align-center justify-space-between flex-wrap ga-2 mt-1 mb-4">
          <div class="d-flex align-center">
            <h1><Newspaper /> News</h1>
            <v-chip v-if="count > 0" class="ms-2">{{ count }}</v-chip>
          </div>
          <v-btn v-if="isStaff" to="/news/manage" color="primary" prepend-icon="mdi-pencil">
            Manage the news
          </v-btn>
        </div>
        <v-card class="mt-5 mb-5" color="grey-lighten-4">
          <v-card-text>
            The news of mouseTube and of the research on rodent ultrasonic vocalizations:
            publications, new datasets and changes of the website. The most recent come first.
          </v-card-text>
        </v-card>

        <v-progress-linear v-if="loading" indeterminate color="primary" class="my-4" />
        <v-alert v-else-if="failed" type="error" variant="tonal">
          The news could not be loaded.
          <template #append
            ><v-btn variant="text" size="small" @click="load">Retry</v-btn></template
          >
        </v-alert>
        <p v-else-if="!items.length">No news yet.</p>
        <template v-else>
          <v-card v-for="item in items" :key="item.id" class="list-card border-sm pa-5">
            <news-item :news="item" heading="h2" with-image />
          </v-card>
        </template>

        <v-pagination
          v-if="pages > 1"
          v-model="page"
          :length="pages"
          :total-visible="5"
          density="comfortable"
          @update:model-value="load"
        />
      </v-card>
    </v-container>
  </v-main>
</template>
