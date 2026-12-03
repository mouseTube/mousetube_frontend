<script setup lang="ts">
// The dialog that writes a news, new or existing: open while `news` is set. Administrators only
// (the API refuses anybody else).
import axios from 'axios';
import { useAuth } from '@/composables/useAuth';
import { useApiBaseUrl, useMediaUrl } from '@/composables/useApiBaseUrl';

interface News {
  id?: number;
  date: string;
  title: string;
  text: string;
  link: string;
  is_published: boolean;
  image?: string | null;
  image_alt?: string;
}

const props = defineProps<{ news: News | null }>();
const emit = defineEmits<(e: 'saved' | 'close') => void>();

const url = `${useApiBaseUrl()}/news-admin/`;
const { token } = useAuth();
const form = ref<News | null>(null);
const errors = ref<Record<string, string[]>>({});
const busy = ref(false);

// formatting: the marks are written around the words selected in the text, or, for a list and a
// subheading, at the start of the selected lines
const textField = ref<{ $el: HTMLElement } | null>(null);
async function mark(before: string, after: string) {
  const area = textField.value?.$el.querySelector('textarea');
  const news = form.value;
  if (!area || !news) return;
  const { selectionStart: from, selectionEnd: to } = area;
  // an empty "after": a mark that starts a line
  if (!after) {
    const start = news.text.slice(0, from).lastIndexOf('\n') + 1;
    const next = news.text.indexOf('\n', to);
    const end = next < 0 ? news.text.length : next;
    const lines = news.text.slice(start, end);
    const written = (lines || 'words').replace(/^/gm, before);
    news.text = news.text.slice(0, start) + written + news.text.slice(end);
    await nextTick();
    area.focus();
    area.setSelectionRange(
      lines ? start + written.length : start + before.length,
      start + written.length
    );
    return;
  }
  const words = news.text.slice(from, to) || 'words';
  news.text = news.text.slice(0, from) + before + words + after + news.text.slice(to);
  await nextTick();
  area.focus();
  // a link: the address is what is left to type, or to paste over "https://"
  const address = after.indexOf('https://');
  const start = address < 0 ? from + before.length : from + before.length + words.length + address;
  area.setSelectionRange(start, start + (address < 0 ? words.length : 'https://'.length));
}
const marks = [
  { label: 'Bold', icon: 'mdi-format-bold', before: '**', after: '**' },
  { label: 'Italic', icon: 'mdi-format-italic', before: '*', after: '*' },
  { label: 'Underline', icon: 'mdi-format-underline', before: '__', after: '__' },
  { label: 'Strikethrough', icon: 'mdi-format-strikethrough-variant', before: '~~', after: '~~' },
  { label: 'Superscript', icon: 'mdi-format-superscript', before: '^', after: '^' },
  { label: 'Subscript', icon: 'mdi-format-subscript', before: '~', after: '~' },
  { label: 'Link', icon: 'mdi-link-variant', before: '[', after: '](https://)' },
  { label: 'Bulleted list', icon: 'mdi-format-list-bulleted', before: '- ', after: '' },
  { label: 'Subheading', icon: 'mdi-format-title', before: '## ', after: '' },
];

// the image: sent after the news itself, to its own address
const picked = ref<File | File[] | null>(null);
const file = computed(() => (Array.isArray(picked.value) ? picked.value[0] : picked.value));
const removed = ref(false);
const savedWithoutImage = ref(false);
const mediaBase = useMediaUrl('');
const preview = ref('');
watch(file, (chosen) => {
  if (preview.value) URL.revokeObjectURL(preview.value);
  preview.value = chosen ? URL.createObjectURL(chosen) : '';
});
const shown = computed(() => {
  if (preview.value) return preview.value;
  return form.value?.image && !removed.value ? mediaBase + form.value.image : '';
});
function removeImage() {
  if (picked.value) picked.value = null;
  else removed.value = true;
}

watch(
  () => props.news,
  (news) => {
    form.value = news ? { ...news } : null;
    errors.value = {};
    picked.value = null;
    removed.value = false;
    savedWithoutImage.value = false;
  },
  { immediate: true }
);

// the news may be saved although its image was refused: the list must then be read again
const close = () => (savedWithoutImage.value ? emit('saved') : emit('close'));

async function save() {
  const news = form.value;
  if (!news) return;
  busy.value = true;
  errors.value = {};
  const config = { headers: token.value ? { Authorization: `Bearer ${token.value}` } : {} };
  let textSaved = false;
  try {
    const { data } = news.id
      ? await axios.put(`${url}${news.id}/`, news, config)
      : await axios.post(url, news, config);
    news.id = data.id; // a second "Save" must not add the news twice
    savedWithoutImage.value = textSaved = true;
    if (file.value) {
      const body = new FormData();
      body.append('image', file.value);
      await axios.post(`${url}${news.id}/image/`, body, config);
    } else if (removed.value) await axios.delete(`${url}${news.id}/image/`, config);
    emit('saved');
  } catch (error: any) {
    const data = error?.response?.data;
    if (textSaved) {
      const why = data?.image?.[0] || 'It could not be sent.';
      errors.value = { detail: [`The news is saved, but not its image. ${why}`] };
    } else {
      errors.value =
        error?.response?.status === 400 ? data : { detail: [data?.detail || 'It was not saved.'] };
    }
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
          <div
            class="d-flex flex-wrap ga-1 mb-1"
            role="toolbar"
            aria-label="Formatting of the text"
          >
            <v-btn
              v-for="m in marks"
              :key="m.label"
              :icon="m.icon"
              :title="m.label"
              :aria-label="m.label"
              variant="text"
              size="small"
              @click="mark(m.before, m.after)"
            />
          </div>
          <v-textarea
            ref="textField"
            v-model="form.text"
            label="Text"
            variant="outlined"
            rows="5"
            auto-grow
            counter="2000"
            maxlength="2000"
            hint="The whole news, shown on its page. Select words, then use the buttons above."
            persistent-hint
            class="mb-4"
            :error-messages="errors.text"
          />
          <v-card v-if="form.text" color="grey-lighten-4" class="pa-3 mb-4">
            <div class="text-caption text-medium-emphasis mb-1">Preview</div>
            <news-text :text="form.text" />
          </v-card>
          <v-file-input
            v-model="picked"
            accept="image/jpeg,image/png,image/webp"
            label="Image (optional)"
            variant="outlined"
            prepend-icon=""
            prepend-inner-icon="mdi-image-outline"
            show-size
            hint="JPEG, PNG or WebP, 5 MB at most. Shown on the news pages, not on the home page. Its location and camera data are removed."
            persistent-hint
            class="mb-3"
            :error-messages="errors.image"
            @update:model-value="removed = false"
          />
          <template v-if="shown">
            <div class="d-flex align-start flex-wrap ga-3 mb-3">
              <img :src="shown" alt="" class="news-form-image" />
              <v-btn variant="text" prepend-icon="mdi-delete" @click="removeImage">
                {{ picked ? 'Do not use this file' : 'Remove the image' }}
              </v-btn>
            </div>
            <v-text-field
              v-model="form.image_alt"
              label="Description of the image"
              variant="outlined"
              counter="200"
              maxlength="200"
              hint="Read aloud to people who cannot see it."
              persistent-hint
              class="mb-3"
              :error-messages="errors.image_alt"
            />
          </template>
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
        <v-btn variant="text" @click="close">Cancel</v-btn>
        <v-btn color="primary" type="submit" form="news-form" :loading="busy">Save</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.news-form-image {
  max-width: 240px;
  max-height: 160px;
  border-radius: 6px;
}
</style>
