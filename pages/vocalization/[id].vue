<script setup lang="ts">
import { AudioLines } from '@lucide/vue';
import axios from 'axios';
import FileDetails from '@/components/FileDetails.vue';
import UsvDetections from '@/components/UsvDetections.vue';
import { doiLink, downloadLink } from '@/composables/zenodoLink';
import { fileFacts, fileTerms } from '@/composables/fileFacts';

// The page of one vocalization (a file): what it is, how it sounds and looks, how it was recorded.
interface FileType {
  id: number;
  name: string;
  doi?: string | null;
  link?: string | null;
  external_url?: string | null;
  notes?: string | null;
  date?: string | null;
  duration?: number | string | null;
  format?: string | null;
  downloads?: number;
  spectrogram?: string | null;
  plot?: string | null;
  repository?: { name: string; logo?: string | null } | null;
  usv_detections?: any[];
  recording_session?: {
    id: number;
    name: string;
    description?: string | null;
    laboratory?: { name?: string } | null;
    created_by?: { first_name?: string; last_name?: string } | null;
  } | null;
}

const {
  object: file,
  siteUrl,
  pageUrl,
} = await useObjectPage<FileType>('vocalization', 'file', 'Vocalization');
const apiBaseUrl = useApiBaseUrl();
const baseUrl = apiBaseUrl.replace(/\/api\/?$/, ''); // the media are served next to the API
const session = computed(() => file.value.recording_session);
const facts = computed(() => fileFacts(file.value));
const terms = computed(() => fileTerms(file.value));

const author = computed(() =>
  [session.value?.created_by?.first_name, session.value?.created_by?.last_name]
    .filter(Boolean)
    .join(' ')
);
const byline = computed(() =>
  [author.value, session.value?.laboratory?.name].filter(Boolean).join(' · ')
);

// the figures of the recording, as tiles
const TILES = ['Duration', 'Sampling rate', 'Bit depth', 'Format', 'Date'];
const tiles = computed(() =>
  TILES.map((label) => facts.value.find((fact) => fact.label === label)).filter(
    (fact) => fact && fact.value !== 'N/A'
  )
);

const images = computed(() =>
  [
    { src: file.value.spectrogram, title: 'Spectrogram' },
    { src: file.value.plot, title: 'Analysis' },
  ]
    .filter((image) => image.src)
    .map((image) => ({ ...image, src: `${baseUrl}${image.src}` }))
);
const imageTab = ref(0);

// the other recordings of the session (the API only gives the ones the visitor may open)
interface Sibling {
  id: number;
  name: string;
  duration?: number | string | null;
  format?: string | null;
}
const siblings = ref<Sibling[]>([]);
const siblingTotal = ref(0);
const nextPage = ref(1); // 0 once the last page is read
const loadingMore = ref(false);
const loadSiblings = async () => {
  if (!session.value || !nextPage.value || loadingMore.value) return;
  loadingMore.value = true;
  try {
    const data = await $fetch<{ results: Sibling[]; count: number; next: string | null }>(
      `${apiBaseUrl}/file/`,
      { query: { recording_session: session.value.id, page: nextPage.value } }
    );
    siblings.value.push(...data.results.filter((other) => other.id !== file.value.id));
    siblingTotal.value = data.count;
    nextPage.value = data.next ? nextPage.value + 1 : 0;
  } catch {
    nextPage.value = 0; // the rest of the page does not depend on it
  } finally {
    loadingMore.value = false;
  }
};
onMounted(loadSiblings);
const moreCount = computed(() => Math.max(0, siblingTotal.value - 1 - siblings.value.length));

const factLine = computed(() =>
  tiles.value
    .filter((fact) => ['Duration', 'Format', 'Sampling rate'].includes(fact!.label))
    .map((fact) => fact!.value)
);
const title = file.value.name;
const description = shortText(
  session.value?.description,
  `Recording of mouse ultrasonic vocalizations${factLine.value.length ? ` (${factLine.value.join(', ')})` : ''}${session.value ? `, session ${session.value.name}` : ''}.`
);

const MEDIA_TYPES: Record<string, string> = {
  wav: 'audio/wav',
  flac: 'audio/flac',
  mp3: 'audio/mpeg',
};
const extension = (file.value.name.split('.').pop() || '').toLowerCase();

setPageHead({
  title,
  description,
  pageUrl,
  jsonLd: {
    '@context': 'https://schema.org',
    '@type': 'AudioObject',
    name: file.value.name,
    description,
    url: pageUrl,
    ...(file.value.doi ? { identifier: doiLink(file.value.doi) } : {}),
    ...(downloadLink(file.value) ? { contentUrl: downloadLink(file.value) } : {}),
    ...(MEDIA_TYPES[extension] ? { encodingFormat: MEDIA_TYPES[extension] } : {}),
    ...(file.value.duration ? { duration: `PT${Number(file.value.duration)}S` } : {}),
    ...(file.value.date ? { dateCreated: file.value.date } : {}),
    isAccessibleForFree: true,
    includedInDataCatalog: { '@type': 'DataCatalog', name: 'mouseTube', url: siteUrl },
  },
});

// a visitor is counted once per file and hour by the server; the file opens whatever happens
const download = async () => {
  try {
    const { data } = await axios.post(`${apiBaseUrl}/file/${file.value.id}/download/`);
    file.value.downloads = data.downloads;
  } catch {
    // the count is not worth stopping the download
  } finally {
    window.open(downloadLink(file.value), '_blank');
  }
};

// the files that go with the recording on its repository (detections, images, analyses)
const { signedIn, records, loadRecord, othersOf, downloading, notice, downloadRecord } =
  useDatasetDownloads();
const record = computed(() => records.value[file.value.id]);
// shown once read, and only when the record holds something besides the recording itself
const complementary = computed(() => othersOf(file.value));
onMounted(() => {
  if (onZenodo(file.value)) loadRecord(file.value);
});

// a long description is cut after a few lines
const aboutOpen = ref(false);
const aboutIsLong = computed(() => {
  const text = session.value?.description ?? '';
  return text.length > 450 || text.split('\n').length > 6;
});

const copied = ref('');
const copy = async (what: string, text: string) => {
  copied.value = (await copyText(text)) ? `${what} copied` : `${what} could not be copied`;
};
</script>

<template>
  <v-main>
    <v-container class="object-page">
      <NuxtLink to="/vocalizations" class="back">
        <v-icon size="16">mdi-arrow-left</v-icon> All vocalizations
      </NuxtLink>

      <header class="o-hero">
        <div class="o-hero__top">
          <div>
            <h1 class="o-hero__title"><AudioLines :size="26" /> {{ file.name }}</h1>
            <div v-if="byline" class="o-hero__sub">{{ byline }}</div>
          </div>
          <div class="o-hero__side">
            <span class="downloads-pill" :title="`${file.downloads ?? 0} downloads`">
              <v-icon size="14">mdi-download</v-icon>{{ file.downloads ?? 0 }}
            </span>
            <span v-if="file.repository?.logo" class="repo-logo-badge">
              <img :src="baseUrl + file.repository.logo" :alt="file.repository.name" />
            </span>
            <v-btn
              v-if="downloadLink(file)"
              color="primary"
              prepend-icon="mdi-download"
              variant="flat"
              elevation="0"
              class="hover-effect"
              :title="`Download only ${file.name}`"
              @click="download"
            >
              Download
            </v-btn>
          </div>
        </div>
        <div v-if="terms.length" class="o-hero__chips">
          <v-chip
            v-for="item in terms"
            :key="item.term.curie"
            :href="item.term.iri"
            :title="item.term.curie"
            target="_blank"
            size="small"
            label
            variant="outlined"
          >
            <span class="text-medium-emphasis me-1">{{ item.kind }}</span>
            {{ item.term.label }}
          </v-chip>
        </div>
      </header>

      <div v-if="tiles.length" class="o-tiles">
        <div v-for="tile in tiles" :key="tile!.label" class="o-tile">
          <div class="o-tile__value">{{ tile!.value }}</div>
          <div class="o-tile__label">{{ tile!.label }}</div>
        </div>
      </div>

      <div class="o-grid">
        <div class="o-main">
          <section v-if="session?.description || file.notes" class="o-card">
            <h2 class="o-card__title">
              <v-icon size="18">mdi-text-long</v-icon> About this recording
            </h2>
            <p
              v-if="session?.description"
              :class="{ clamped: aboutIsLong && !aboutOpen }"
              class="about"
            >
              {{ session.description }}
            </p>
            <v-btn
              v-if="aboutIsLong"
              variant="text"
              size="small"
              class="px-0 mt-1"
              :append-icon="aboutOpen ? 'mdi-chevron-up' : 'mdi-chevron-down'"
              @click="aboutOpen = !aboutOpen"
            >
              {{ aboutOpen ? 'Show less' : 'Read more' }}
            </v-btn>
            <p v-if="file.notes"><strong>Notes:</strong> {{ file.notes }}</p>
          </section>

          <section v-if="file.usv_detections?.length" class="o-card">
            <h2 class="o-card__title"><v-icon size="18">mdi-waveform</v-icon> USV detections</h2>
            <UsvDetections :detections="file.usv_detections" />
          </section>

          <section v-if="images.length" class="o-card">
            <h2 class="o-card__title"><v-icon size="18">mdi-image-outline</v-icon> Spectrogram</h2>
            <v-tabs v-if="images.length > 1" v-model="imageTab" density="compact" class="mb-3">
              <v-tab v-for="(image, i) in images" :key="image.src" :value="i">{{
                image.title
              }}</v-tab>
            </v-tabs>
            <figure class="o-image">
              <a :href="images[imageTab].src" target="_blank" rel="noopener" title="Full size">
                <img
                  :src="images[imageTab].src"
                  :alt="`${images[imageTab].title} of ${file.name}`"
                />
              </a>
            </figure>
          </section>

          <section
            v-if="record && !record.loading && !record.error && complementary.length"
            class="o-card"
          >
            <h2 class="o-card__title">
              <v-icon size="18">mdi-paperclip</v-icon> Complementary files
            </h2>
            <div class="d-flex align-center flex-wrap ga-2">
              <span class="text-medium-emphasis"
                >The other files of this recording on its repository: detections, images,
                analyses.</span
              >
              <v-spacer />
              <v-btn
                v-if="signedIn"
                color="teal-darken-2"
                variant="tonal"
                size="small"
                prepend-icon="mdi-folder-zip-outline"
                :loading="downloading['record:' + file.id]"
                :disabled="downloading['record:' + file.id]"
                title="Download every file of this record in one zip"
                @click="downloadRecord(file)"
              >
                Download all (zip)
              </v-btn>
            </div>
            <div class="mt-2">
              <div v-for="recordFile in complementary" :key="recordFile.name" class="o-row">
                <a
                  :href="`${record.record}/preview/${encodeURIComponent(recordFile.name)}`"
                  target="_blank"
                  rel="noopener"
                  title="Preview on the repository"
                  >{{ recordFile.name }} <v-icon size="12">mdi-open-in-new</v-icon></a
                >
                <small>{{ formatSize(recordFile.size) }}</small>
                <v-btn
                  color="teal-darken-2"
                  variant="tonal"
                  size="x-small"
                  class="ms-auto"
                  prepend-icon="mdi-download"
                  :href="recordFile.url"
                  :title="`Download ${recordFile.name}`"
                >
                  Download
                </v-btn>
              </div>
            </div>
          </section>

          <section v-if="siblings.length" class="o-card">
            <h2 class="o-card__title">
              <v-icon size="18">mdi-folder-music-outline</v-icon> Other recordings of this session
            </h2>
            <div v-for="other in siblings" :key="other.id" class="o-row">
              <NuxtLink :to="`/vocalization/${other.id}`">{{ other.name }}</NuxtLink>
              <small>{{
                [other.duration ? `${other.duration} s` : '', other.format]
                  .filter(Boolean)
                  .join(' · ')
              }}</small>
            </div>
            <v-btn
              v-if="moreCount"
              variant="tonal"
              size="small"
              class="mt-3"
              :loading="loadingMore"
              @click="loadSiblings"
            >
              Show more ({{ moreCount }})
            </v-btn>
          </section>
        </div>

        <aside class="o-side">
          <FileDetails :file="file" />

          <section class="o-card">
            <h2 class="o-card__title">
              <v-icon size="18">mdi-share-variant</v-icon> Cite and share
            </h2>
            <div v-if="file.doi" class="o-row">
              <a :href="doiLink(file.doi)" target="_blank" rel="noopener">DOI {{ file.doi }}</a>
              <v-btn
                size="x-small"
                variant="text"
                icon="mdi-content-copy"
                title="Copy the DOI"
                @click="copy('DOI', file.doi!)"
              />
            </div>
            <div class="o-row">
              <span>Link to this page</span>
              <v-btn
                size="x-small"
                variant="text"
                icon="mdi-content-copy"
                title="Copy the link"
                @click="copy('Link', pageUrl)"
              />
            </div>
            <div v-if="file.external_url" class="o-row">
              <a :href="file.external_url" target="_blank" rel="noopener"
                >Repository record <v-icon size="12">mdi-open-in-new</v-icon></a
              >
            </div>
          </section>
        </aside>
      </div>
    </v-container>
    <v-snackbar v-model="notice.shown" :color="notice.color" timeout="7000">{{
      notice.text
    }}</v-snackbar>
    <v-snackbar :model-value="!!copied" timeout="2000" @update:model-value="copied = ''">{{
      copied
    }}</v-snackbar>
  </v-main>
</template>

<style scoped>
/* the description, cut after six lines until "Read more" */
.about.clamped {
  display: -webkit-box;
  -webkit-line-clamp: 6;
  line-clamp: 6;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
/* the terms: an outline and a soft red, as in the list */
.o-hero__chips .v-chip {
  color: rgb(219, 98, 98);
}
</style>
