<script setup lang="ts">
// The page of one news. An administrator also sees a draft here, and can edit the news.
import axios from 'axios';
import { useRoute } from 'vue-router';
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
  is_published: boolean;
}

const route = useRoute();
const apiBaseUrl = useApiBaseUrl();
const { token, currentUser, fetchUser } = useAuth();
const news = ref<News | null>(null);
const editing = ref<News | null>(null);
const loading = ref(true);
const failed = ref('');

useSeoMeta({ title: () => news.value?.title || 'News' });

async function load() {
  failed.value = '';
  const id = Number(route.params.id);
  try {
    // only the administrators' address gives the drafts
    news.value = isStaff.value
      ? (
          await axios.get(`${apiBaseUrl}/news-admin/${id}/`, {
            headers: { Authorization: `Bearer ${token.value}` },
          })
        ).data
      : (await axios.get(`${apiBaseUrl}/news/${id}/`)).data;
  } catch (error: any) {
    failed.value =
      error?.response?.status === 404
        ? 'This news does not exist, or is no longer published.'
        : 'The news could not be loaded.';
  } finally {
    loading.value = false;
  }
}

function saved() {
  editing.value = null;
  load();
}

onMounted(async () => {
  if (token.value && !currentUser.value) await fetchUser().catch(() => null);
  await load();
});
</script>

<template>
  <v-main class="w-100">
    <v-container fluid>
      <v-card variant="flat" class="mx-auto pb-8" max-width="1000">
        <div class="d-flex align-center justify-space-between flex-wrap ga-2 mt-1 mb-4">
          <v-btn to="/news" variant="text" prepend-icon="mdi-arrow-left" class="ms-n3">
            All news
          </v-btn>
          <div v-if="isStaff && news" class="d-flex align-center ga-2">
            <v-chip v-if="!news.is_published" size="small" label color="warning">Draft</v-chip>
            <v-btn color="primary" prepend-icon="mdi-pencil" @click="editing = news">Edit</v-btn>
          </div>
        </div>

        <v-progress-linear v-if="loading" indeterminate color="primary" class="my-4" />
        <v-alert v-else-if="failed" type="info" variant="tonal">{{ failed }}</v-alert>
        <v-card v-else-if="news" class="list-card border-sm pa-6">
          <news-item :news="news" heading="h1" full />
        </v-card>
      </v-card>
    </v-container>

    <news-form :news="editing" @saved="saved" @close="editing = null" />
  </v-main>
</template>
