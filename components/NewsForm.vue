<script setup lang="ts">
// The dialog that writes a news, new or existing: open while `news` is set. Administrators only
// (the API refuses anybody else).
import axios from 'axios';
import { useAuth } from '@/composables/useAuth';
import { useApiBaseUrl } from '@/composables/useApiBaseUrl';

interface News {
  id?: number;
  date: string;
  title: string;
  text: string;
  link: string;
  is_published: boolean;
}

const props = defineProps<{ news: News | null }>();
const emit = defineEmits<(e: 'saved' | 'close') => void>();

const url = `${useApiBaseUrl()}/news-admin/`;
const { token } = useAuth();
const form = ref<News | null>(null);
const errors = ref<Record<string, string[]>>({});
const busy = ref(false);

watch(
  () => props.news,
  (news) => {
    form.value = news ? { ...news } : null;
    errors.value = {};
  },
  { immediate: true }
);

async function save() {
  const news = form.value;
  if (!news) return;
  busy.value = true;
  errors.value = {};
  const config = { headers: token.value ? { Authorization: `Bearer ${token.value}` } : {} };
  try {
    if (news.id) await axios.put(`${url}${news.id}/`, news, config);
    else await axios.post(url, news, config);
    emit('saved');
  } catch (error: any) {
    const data = error?.response?.data;
    errors.value =
      error?.response?.status === 400 ? data : { detail: [data?.detail || 'It was not saved.'] };
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <v-dialog :model-value="!!form" max-width="640" persistent>
    <v-card v-if="form">
      <v-card-title>{{ form.id ? 'Edit the news' : 'Add a news' }}</v-card-title>
      <v-card-text>
        <form id="news-form" @submit.prevent="save">
          <v-alert v-if="errors.detail" type="error" variant="tonal" class="mb-4">
            {{ errors.detail[0] }}
          </v-alert>
          <v-text-field
            v-model="form.date"
            type="date"
            label="Date"
            variant="outlined"
            :error-messages="errors.date"
          />
          <v-text-field
            v-model="form.title"
            label="Title"
            variant="outlined"
            counter="200"
            maxlength="200"
            :error-messages="errors.title"
          />
          <v-textarea
            v-model="form.text"
            label="Text"
            variant="outlined"
            rows="5"
            auto-grow
            counter="2000"
            maxlength="2000"
            hint="The whole news, shown on its page. A link inside a sentence: [words](https://…)"
            persistent-hint
            class="mb-4"
            :error-messages="errors.text"
          />
          <v-text-field
            v-model="form.link"
            type="url"
            label="External link (optional)"
            placeholder="https://"
            variant="outlined"
            prepend-inner-icon="mdi-open-in-new"
            hint="Another website (publication, journal…), opened in a new tab. Not needed for “Read more”, which opens the page of the news."
            persistent-hint
            class="mb-3"
            :error-messages="errors.link"
          />
          <v-switch
            v-model="form.is_published"
            color="primary"
            label="Published"
            hide-details
            inset
          />
        </form>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="emit('close')">Cancel</v-btn>
        <v-btn color="primary" type="submit" form="news-form" :loading="busy">Save</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
