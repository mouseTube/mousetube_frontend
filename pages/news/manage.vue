<script setup lang="ts">
// The administrators write the news and choose how the home page shows them. The rights are those of the API
// (/news-admin/ answers 403 to anybody else); the redirect below only avoids an empty page.
import axios from 'axios';
import { useRouter } from 'vue-router';
import { useAuth, isStaff } from '@/composables/useAuth';
import { useApiBaseUrl } from '@/composables/useApiBaseUrl';

interface News {
  id?: number;
  date: string;
  title: string;
  text: string;
  link: string;
  is_published: boolean;
}

useSeoMeta({ title: 'Manage the news' });

const router = useRouter();
const url = `${useApiBaseUrl()}/news-admin/`;
const { token, currentUser, fetchUser } = useAuth();
const config = () => ({
  headers: token.value ? { Authorization: `Bearer ${token.value}` } : {},
});

const items = ref<News[]>([]);
const loading = ref(true);
const failed = ref('');
const busy = ref(false);
const form = ref<News | null>(null); // the news being written, in the dialog
const toDelete = ref<News | null>(null);

// the home page: how many news, and how
const home = ref({ home_count: 3, home_display: 'carousel' });
const savingHome = ref(false);
const homeSaved = ref(false);
const homeFailed = ref('');
const displays = [
  { value: 'list', title: 'List: one under the other' },
  { value: 'cards', title: 'Cards: side by side' },
  { value: 'carousel', title: 'Carousel: one at a time, with arrows' },
];

async function saveHome() {
  savingHome.value = true;
  homeFailed.value = '';
  try {
    home.value = (await axios.put(`${url}settings/`, home.value, config())).data;
    homeSaved.value = true;
  } catch (error: any) {
    homeFailed.value = error?.response?.data?.detail || 'The settings were not saved.';
  } finally {
    savingHome.value = false;
  }
}

const shownDate = (iso: string) => iso.split('-').reverse().join('/');
// en-CA writes a date as YYYY-MM-DD, in the time zone of the reader
const today = () => new Date().toLocaleDateString('en-CA');

async function load() {
  loading.value = true;
  failed.value = '';
  try {
    items.value = (await axios.get(url, config())).data;
    home.value = (await axios.get(`${url}settings/`, config())).data;
  } catch (error: any) {
    failed.value = error?.response?.data?.detail || 'The news could not be loaded.';
  } finally {
    loading.value = false;
  }
}

function write(news?: News) {
  form.value = news
    ? { ...news }
    : { date: today(), title: '', text: '', link: '', is_published: true };
}

async function saved() {
  form.value = null;
  await load();
}

async function remove() {
  busy.value = true;
  try {
    await axios.delete(`${url}${toDelete.value?.id}/`, config());
    toDelete.value = null;
    await load();
  } catch (error: any) {
    toDelete.value = null;
    failed.value = error?.response?.data?.detail || 'The news could not be deleted.';
  } finally {
    busy.value = false;
  }
}

onMounted(async () => {
  if (!currentUser.value) await fetchUser();
  if (!isStaff.value) {
    router.replace('/');
    return;
  }
  await load();
});
</script>

<template>
  <v-main class="w-100">
    <v-container>
      <v-card variant="flat" class="mx-auto pb-8" max-width="900">
        <div class="d-flex align-center justify-space-between flex-wrap ga-3">
          <div>
            <span class="text-overline">Admin</span>
            <h1>Manage the news</h1>
          </div>
          <v-btn color="primary" prepend-icon="mdi-plus" @click="write()">Add a news</v-btn>
        </div>
        <p class="text-medium-emphasis mt-2">
          Published news are on the <nuxt-link to="/news" class="news-link">News page</nuxt-link>,
          and the most recent ones on the home page. A draft is only seen here.
        </p>

        <v-card v-if="!loading && !failed" color="grey-lighten-4" class="pa-4 mt-4">
          <h2 class="text-subtitle-1 font-weight-bold mb-3">On the home page</h2>
          <v-alert v-if="homeFailed" type="error" variant="tonal" class="mb-3">
            {{ homeFailed }}
          </v-alert>
          <form class="d-flex flex-wrap align-center ga-3" @submit.prevent="saveHome">
            <v-select
              v-model="home.home_count"
              :items="Array.from({ length: 12 }, (_, i) => i + 1)"
              label="Number of news"
              variant="outlined"
              density="comfortable"
              bg-color="white"
              hide-details
              class="home-count"
            />
            <v-select
              v-model="home.home_display"
              :items="displays"
              label="Display"
              variant="outlined"
              density="comfortable"
              bg-color="white"
              hide-details
              class="home-display"
            />
            <v-btn type="submit" color="primary" :loading="savingHome">Apply</v-btn>
          </form>
        </v-card>

        <v-progress-linear v-if="loading" indeterminate color="primary" class="my-4" />
        <v-alert v-else-if="failed" type="error" variant="tonal" class="my-4">
          {{ failed }}
          <template #append
            ><v-btn variant="text" size="small" @click="load">Retry</v-btn></template
          >
        </v-alert>
        <p v-else-if="!items.length" class="my-6">No news yet.</p>

        <v-card v-for="item in loading ? [] : items" :key="item.id" class="list-card border-sm">
          <v-card-text>
            <div class="d-flex align-center ga-2">
              <strong>{{ shownDate(item.date) }}</strong>
              <v-chip v-if="!item.is_published" size="x-small" label color="warning">Draft</v-chip>
              <v-spacer />
              <v-btn
                icon="mdi-pencil"
                variant="text"
                size="small"
                aria-label="Edit this news"
                @click="write(item)"
              />
              <v-btn
                icon="mdi-delete-outline"
                variant="text"
                size="small"
                aria-label="Delete this news"
                @click="toDelete = item"
              />
            </div>
            <h2 class="text-subtitle-1 font-weight-bold mt-1">
              <nuxt-link :to="`/news/${item.id}`" class="news-page">{{ item.title }}</nuxt-link>
            </h2>
            <news-text :text="item.text" class="my-2" />
            <a v-if="item.link" :href="item.link" target="_blank" rel="noopener" class="news-link"
              >{{ item.link }} <v-icon size="15">mdi-open-in-new</v-icon></a
            >
          </v-card-text>
        </v-card>
      </v-card>
    </v-container>

    <v-snackbar v-model="homeSaved" color="success" timeout="4000" location="top">
      The home page is up to date.
    </v-snackbar>

    <news-form :news="form" @saved="saved" @close="form = null" />

    <v-dialog :model-value="!!toDelete" max-width="440" @update:model-value="toDelete = null">
      <v-card>
        <v-card-title>Delete this news?</v-card-title>
        <v-card-text>It cannot be brought back. To only hide it, make it a draft.</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="toDelete = null">Cancel</v-btn>
          <v-btn color="error" :loading="busy" @click="remove">Delete</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-main>
</template>

<style scoped>
.home-count {
  flex: 0 1 180px;
}
.home-display {
  flex: 1 1 280px;
}
.news-page {
  color: inherit;
  text-decoration: none;
}
.news-page:hover {
  text-decoration: underline;
}
.news-link {
  overflow-wrap: anywhere;
  color: #222;
  text-decoration: underline;
  text-decoration-color: #bbb;
  text-underline-offset: 3px;
}
.news-link:hover {
  text-decoration-color: #c62828;
}
</style>
