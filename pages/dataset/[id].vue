<script setup lang="ts">
import { Database } from '@lucide/vue';
import { doiLink, downloadLink } from '@/composables/zenodoLink';

// The page of one dataset: what it gathers, its sessions and its files.
interface FileType {
  id: number;
  name: string;
  doi?: string | null;
  link?: string | null;
  spectrogram_url?: string | null;
  plot_url?: string | null;
  downloads?: number;
  session?: { chips: string[]; animal_profiles: string[] } | null;
}
interface DatasetType {
  id: number;
  name: string;
  doi?: string | null;
  link?: string | null;
  description?: string;
  recording_sessions?: { id: number; name: string }[];
  files: FileType[];
}

const {
  object: dataset,
  siteUrl,
  pageUrl,
} = await useObjectPage<DatasetType>('dataset', 'dataset', 'Dataset');
const title = dataset.value.name;
const description = shortText(
  dataset.value.description,
  `Dataset ${dataset.value.name} of mouse ultrasonic vocalization recordings on mouseTube.`
);

const files = computed(() => dataset.value.files ?? []);
const sessions = computed(() => dataset.value.recording_sessions ?? []);

// the files, found by their name, their DOI or what is said of their session
const search = ref('');
const matching = computed(() => {
  const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
  return files.value.filter((file) => {
    const text = [
      file.name,
      file.doi,
      ...(file.session?.chips ?? []),
      ...(file.session?.animal_profiles ?? []).map(profileName),
    ]
      .join(' ')
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });
});

// the files that go with a recording on its repository (images, analyses), and the zips
const {
  signedIn,
  records,
  loadRecord,
  othersOf,
  downloading,
  notice,
  downloadDataset,
  downloadRecord,
} = useDatasetDownloads();
const hasMore = (file: FileType) => !!(file.spectrogram_url || file.plot_url || onZenodo(file));
const unfolded = ref<Record<number, boolean>>({});
const toggle = (file: FileType) => {
  unfolded.value[file.id] = !unfolded.value[file.id];
  if (unfolded.value[file.id] && onZenodo(file) && !records.value[file.id]) loadRecord(file);
};
const apiBaseUrl = useApiBaseUrl();

// the files with an address of their own are the distributions of the dataset (the list is capped)
setPageHead({
  title,
  description,
  pageUrl,
  jsonLd: {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: dataset.value.name,
    description,
    url: pageUrl,
    ...(dataset.value.doi
      ? { identifier: doiLink(dataset.value.doi), sameAs: doiLink(dataset.value.doi) }
      : {}),
    isAccessibleForFree: true,
    includedInDataCatalog: { '@type': 'DataCatalog', name: 'mouseTube', url: siteUrl },
    distribution: files.value
      .filter((f) => downloadLink(f))
      .slice(0, 100)
      .map((f) => ({ '@type': 'DataDownload', name: f.name, contentUrl: downloadLink(f) })),
  },
});

const copied = ref('');
const copy = async (what: string, text: string) => {
  copied.value = (await copyText(text)) ? `${what} copied` : `${what} could not be copied`;
};
</script>

<template>
  <v-main>
    <v-container class="object-page">
      <NuxtLink to="/dataset" class="back">
        <v-icon size="16">mdi-arrow-left</v-icon> All datasets
      </NuxtLink>

      <header class="o-hero">
        <div class="o-hero__top">
          <h1 class="o-hero__title"><Database :size="26" /> {{ dataset.name }}</h1>
          <div class="o-hero__side">
            <v-btn
              variant="outlined"
              color="grey-darken-2"
              prepend-icon="mdi-code-json"
              :href="`${apiBaseUrl}/dataset/${dataset.id}/metadata/`"
              target="_blank"
              title="The metadata of the dataset (JSON)"
            >
              Metadata
            </v-btn>
            <!-- a link given with the dataset, else the zip (signed-in users only) -->
            <v-btn
              v-if="dataset.link"
              color="teal-darken-2"
              variant="tonal"
              prepend-icon="mdi-download"
              :href="dataset.link"
              target="_blank"
              title="Download the dataset (archive)"
            >
              Download the dataset
            </v-btn>
            <v-menu v-else-if="signedIn" location="bottom end">
              <template #activator="{ props: menuProps }">
                <v-btn
                  v-bind="menuProps"
                  color="teal-darken-2"
                  variant="tonal"
                  prepend-icon="mdi-download"
                  append-icon="mdi-menu-down"
                  :loading="downloading['dataset:' + dataset.id]"
                  :disabled="downloading['dataset:' + dataset.id]"
                  title="Download the dataset in one zip: choose what it holds"
                >
                  Download the dataset
                </v-btn>
              </template>
              <v-list density="compact">
                <v-list-item
                  prepend-icon="mdi-waveform"
                  title="Sound files only"
                  subtitle="The recordings of the dataset (.wav)"
                  @click="downloadDataset(dataset, 'sound')"
                />
                <v-list-item
                  prepend-icon="mdi-folder-zip-outline"
                  title="All files"
                  subtitle="Recordings, images and analyses"
                  @click="downloadDataset(dataset, 'all')"
                />
              </v-list>
            </v-menu>
            <v-btn
              v-else
              color="teal-darken-2"
              variant="tonal"
              prepend-icon="mdi-download"
              to="/account/login"
              title="The zip of a dataset is for signed-in users"
            >
              Sign in to download
            </v-btn>
          </div>
        </div>
        <div v-if="dataset.doi || dataset.link" class="o-hero__chips">
          <v-chip v-if="dataset.doi" label variant="tonal" color="blue">
            DOI:
            <a :href="doiLink(dataset.doi)" target="_blank" rel="noopener" class="doi">{{
              dataset.doi
            }}</a>
          </v-chip>
          <v-chip
            v-if="dataset.link"
            label
            variant="tonal"
            :href="dataset.link"
            target="_blank"
            rel="noopener"
            prepend-icon="mdi-open-in-new"
          >
            Repository record
          </v-chip>
        </div>
        <p v-if="dataset.description" class="o-hero__text">{{ dataset.description }}</p>
      </header>

      <div class="o-grid">
        <div class="o-main">
          <section class="o-card">
            <h2 class="o-card__title">
              <v-icon size="18">mdi-file-music-outline</v-icon> Files ({{ matching.length }})
            </h2>
            <v-text-field
              v-if="files.length > 8"
              v-model="search"
              placeholder="Find a file by its name, its DOI, its animals or its protocol"
              prepend-inner-icon="mdi-magnify"
              variant="outlined"
              density="compact"
              hide-details
              clearable
              class="mb-3"
            />

            <article v-for="file in matching" :key="file.id" class="file-row">
              <div class="file-row__main">
                <div class="file-row__name">
                  <NuxtLink
                    :to="`/vocalization/${file.id}`"
                    class="file-link"
                    title="Open the page of this recording"
                  >
                    {{ file.name }}<v-icon size="16">mdi-chevron-right</v-icon>
                  </NuxtLink>
                </div>
                <div
                  v-if="file.session?.animal_profiles?.length || file.session?.chips?.length"
                  class="file-row__meta"
                >
                  <v-chip
                    v-for="animal in file.session?.animal_profiles ?? []"
                    :key="animal"
                    size="small"
                    label
                    variant="outlined"
                    prepend-icon="mdi-paw"
                    >{{ profileName(animal) }}</v-chip
                  >
                  <v-chip
                    v-for="chip in file.session?.chips ?? []"
                    :key="chip"
                    size="small"
                    label
                    variant="tonal"
                    >{{ chip }}</v-chip
                  >
                </div>
                <div v-if="file.doi" class="file-row__doi">
                  DOI
                  <a :href="doiLink(file.doi)" target="_blank" rel="noopener">{{ file.doi }}</a>
                </div>
              </div>

              <div class="file-row__actions">
                <span v-if="file.downloads" class="text-caption text-medium-emphasis">
                  <v-icon size="14">mdi-download</v-icon> {{ file.downloads }}
                </span>
                <v-btn
                  v-if="downloadLink(file)"
                  color="teal-darken-2"
                  variant="tonal"
                  size="small"
                  prepend-icon="mdi-download"
                  :href="downloadLink(file)"
                  target="_blank"
                  rel="noopener"
                  :title="`Download only ${file.name}`"
                >
                  WAV
                </v-btn>
                <v-btn
                  v-if="hasMore(file)"
                  size="small"
                  variant="outlined"
                  color="grey-darken-2"
                  :append-icon="unfolded[file.id] ? 'mdi-chevron-up' : 'mdi-chevron-down'"
                  :aria-expanded="!!unfolded[file.id]"
                  title="The other files of this recording: images, analyses"
                  @click="toggle(file)"
                >
                  Complementary files
                </v-btn>
              </div>

              <div v-if="unfolded[file.id]" class="file-row__more">
                <template v-if="onZenodo(file)">
                  <div class="d-flex align-center flex-wrap ga-2">
                    <strong>Files of this record</strong>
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
                  <v-progress-linear
                    v-if="!records[file.id] || records[file.id].loading"
                    indeterminate
                    class="my-2"
                  />
                  <v-alert
                    v-else-if="records[file.id]?.error"
                    type="warning"
                    variant="tonal"
                    density="compact"
                    class="mt-2"
                  >
                    {{ records[file.id].error }}
                  </v-alert>
                  <p v-else-if="!othersOf(file).length" class="text-medium-emphasis mt-2 mb-0">
                    This record holds only the recording.
                  </p>
                  <div v-else class="mt-1">
                    <div v-for="recordFile in othersOf(file)" :key="recordFile.name" class="o-row">
                      <a
                        :href="`${records[file.id].record}/preview/${encodeURIComponent(recordFile.name)}`"
                        target="_blank"
                        rel="noopener"
                        title="Preview on the repository"
                        >{{ recordFile.name }}</a
                      >
                      <small>{{ formatSize(recordFile.size) }}</small>
                      <v-btn
                        color="teal-darken-2"
                        variant="tonal"
                        class="ms-auto"
                        size="x-small"
                        prepend-icon="mdi-download"
                        :href="recordFile.url"
                        :title="`Download ${recordFile.name}`"
                      >
                        Download
                      </v-btn>
                    </div>
                  </div>
                </template>
                <div v-if="file.spectrogram_url || file.plot_url" class="images mt-3">
                  <figure v-if="file.spectrogram_url" class="o-image">
                    <a :href="file.spectrogram_url" target="_blank" title="Open full size">
                      <img :src="file.spectrogram_url" :alt="`Spectrogram of ${file.name}`" />
                    </a>
                    <figcaption>Spectrogram</figcaption>
                  </figure>
                  <figure v-if="file.plot_url" class="o-image">
                    <a :href="file.plot_url" target="_blank" title="Open full size">
                      <img :src="file.plot_url" :alt="`Plot of ${file.name}`" />
                    </a>
                    <figcaption>Analysis</figcaption>
                  </figure>
                </div>
              </div>
            </article>
            <p v-if="!matching.length" class="text-medium-emphasis">No file matches.</p>
          </section>
        </div>

        <aside class="o-side">
          <section v-if="sessions.length" class="o-card">
            <h2 class="o-card__title">
              <v-icon size="18">mdi-microphone-variant</v-icon> Recording sessions ({{
                sessions.length
              }})
            </h2>
            <v-chip
              v-for="session in sessions"
              :key="session.id"
              label
              variant="tonal"
              size="small"
              class="me-2 mb-2"
              >{{ session.name }}</v-chip
            >
          </section>

          <section class="o-card">
            <h2 class="o-card__title">
              <v-icon size="18">mdi-share-variant</v-icon> Cite and share
            </h2>
            <div v-if="dataset.doi" class="o-row">
              <a :href="doiLink(dataset.doi)" target="_blank" rel="noopener"
                >DOI {{ dataset.doi }}</a
              >
              <v-btn
                size="x-small"
                variant="text"
                icon="mdi-content-copy"
                title="Copy the DOI"
                @click="copy('DOI', dataset.doi!)"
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
/* downloads are teal, the links to a page are red: nobody takes the one for the other */
.file-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px 16px;
  align-items: center;
  padding: 18px 0;
  border-top: 1px solid #eee;
}
.file-row:first-of-type {
  border-top: 0;
}
.file-row__name {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.file-link {
  display: inline-flex;
  align-items: center;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.file-row__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}
.file-row__doi {
  margin-top: 8px;
  font-size: 0.8rem;
  color: #777;
}
.file-row__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.file-row__more {
  grid-column: 1 / -1;
  padding: 12px 14px;
  background: #f6f6f6;
  border-radius: 12px;
}
.images {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 12px;
}
@media (max-width: 640px) {
  .file-row {
    grid-template-columns: 1fr;
  }
}
</style>
