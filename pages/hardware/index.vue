<!--
Created by Nicolas Torquet at 02/07/2024
torquetn@igbmc.fr
Copyright: CNRS - INSERM - UNISTRA - ICS - IGBMC
CNRS - Mouse Clinical Institute
PHENOMIN, CNRS UMR7104, INSERM U964, Université de Strasbourg
Code under GPL v3.0 licence
-->

<script setup>
////////////////////////////
// IMPORT
////////////////////////////
import { ref, onMounted, watch } from 'vue';
import axios from 'axios';
import debounce from 'lodash-es/debounce';
import { Mic, MicVocal, Speaker, BoomBox, Microchip } from '@lucide/vue';
import { useAuth } from '@/composables/useAuth';
import { useRouter } from 'vue-router';
import ListFilters from '@/components/ListFilters.vue';
import ActiveFilters from '@/components/ActiveFilters.vue';
import HardwareModal from '@/components/modals/HardwareModal.vue';

useSeoMeta({
  title: 'Hardware',
  description:
    'The microphones, sound cards, amplifiers and speakers used to record mouse ultrasonic vocalizations.',
});

const { currentUser, token, id_user, fetchUser } = useAuth();
////////////////////////////
// DATA
////////////////////////////

const hardwareList = ref([]);
const dataLoaded = ref(false);
const next = ref(null);
const previous = ref(null);
const count = ref(0);
const currentPage = ref(1);
const perPage = ref(10);
const showFilters = ref(false);
const emptyFilters = () => ({
  type: [],
  used: false,
  documented: false,
  favorites: false,
  mine: false,
});
const filters = ref(emptyFilters());
const activeFilters = ref(null);
const apiBaseUrl = useApiBaseUrl();
const search = ref('');
const viewMode = ref('cards');
const userProfile = ref(null);
const router = useRouter();
const showHardwareModal = ref(false);
const newHardwareFromHardware = ref(false);

////////////////////////////
// METHODS
////////////////////////////

function openHardwareModal() {
  newHardwareFromHardware.value = true;
  showHardwareModal.value = true;
}

function onHardwareSaved(_hardwareId) {
  showHardwareModal.value = false;

  if (newHardwareFromHardware.value) {
    router.push({ path: '/account/details', query: { tab: 'hardware' } });
    newHardwareFromHardware.value = false;
  }
}

/** The URL of the list for the search, the filters and a page (the first one by default). */
const buildUrl = (page = 1) => {
  const params = new URLSearchParams({ page_size: perPage.value, page });
  if (search.value) params.set('search', search.value);
  if (filters.value.type.length) params.set('type', filters.value.type.join(','));
  for (const name of ['used', 'documented', 'favorites', 'mine']) {
    if (filters.value[name]) params.set(name, '1');
  }
  // the list shows what was validated; "my entries" also shows the drafts of the user
  if (!filters.value.mine) params.set('status', 'validated');
  return `${apiBaseUrl}/hardware/?${params}`;
};

const resetFilters = () => {
  filters.value = emptyFilters();
};
const filterToggles = computed(() => [
  { key: 'used', label: 'Used in vocalizations', default: false },
  { key: 'documented', label: 'With documentation', default: false },
  ...(currentUser.value
    ? [
        { key: 'favorites', label: 'My favorites', default: false },
        { key: 'mine', label: 'My entries (with drafts)', default: false },
      ]
    : []),
]);
const filterGroups = [
  {
    key: 'type',
    title: 'Type',
    icon: 'mdi-shape-outline',
    options: ['microphone', 'speaker', 'soundcard', 'amplifier'],
  },
];

const fetchHardware = async (url = buildUrl()) => {
  dataLoaded.value = false;
  try {
    // signed in: the server also knows who asks (favorites, own entries)
    const response = await axios.get(
      url,
      token.value ? { headers: { Authorization: `Bearer ${token.value}` } } : {}
    );
    hardwareList.value = response.data.results;
    next.value = response.data.next;
    previous.value = response.data.previous;
    count.value = response.data.count;
    currentPage.value = new URL(url).searchParams.get('page') || 1;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('error while loading hardware :', error);
  } finally {
    dataLoaded.value = true;
  }
};

/**
 * Debounced search function
 * @param {string} searchTerm - The search term to filter hardware
 */
const onSearch = debounce(() => {
  fetchHardware(buildUrl());
}, 600);

const lastPage = computed(() => Math.ceil(count.value / perPage.value));
const lastPageUrl = computed(() => buildUrl(lastPage.value));
const firstPageUrl = computed(() => buildUrl(1));

async function fetchUserProfile() {
  if (!id_user.value || !token.value) return;

  const res = await axios.get(`${apiBaseUrl}/user_profile/?user_id=${id_user.value}`, {
    headers: { Authorization: `Bearer ${token.value}` },
  });
  userProfile.value = res.data[0];
}

async function loadUserPreferences() {
  try {
    await fetchUser();
    await fetchUserProfile();

    if (userProfile.value?.view_mode) {
      viewMode.value = userProfile.value.view_mode;
    } else {
      viewMode.value = 'cards';
    }

    await fetchHardware();
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Error loading user preferences or software:', error);
    await fetchHardware();
  }
}

////////////////////////////////
// WATCHER
////////////////////////////////

watch(perPage, async () => {
  await fetchHardware();
});

watch(search, async (newSearch) => {
  if (newSearch === null) {
    search.value = '';
    await fetchHardware();
  }
});

// Watch filters value and trigger fetchHardware

//////////////////////////////
// ON MOUNTED
//////////////////////////////
// Fetch hardware when the component is mounted
watch(filters, () => fetchHardware(), { deep: true });

onMounted(async () => {
  await loadUserPreferences();
});
</script>

<template>
  <v-main>
    <v-container fluid>
      <v-row>
        <!-- Filters -->
        <v-navigation-drawer v-model="showFilters" location="left" temporary width="360">
          <ListFilters
            v-model="filters"
            :groups="filterGroups"
            :toggles="filterToggles"
            noun="hardware"
            :total="count"
            @reset="resetFilters"
            @close="showFilters = false"
          />
        </v-navigation-drawer>

        <v-col>
          <v-card variant="flat" class="mx-auto" max-width="1000">
            <div class="d-flex align-center justify-space-between flex-wrap ga-2 mt-1 mb-4">
              <div class="d-flex align-center">
                <h1><Mic /> Hardware</h1>
                <v-chip v-if="count > 0" class="me-1 my-1 mx-2">
                  {{ count }}
                </v-chip>
              </div>
              <div v-if="currentUser">
                <v-btn color="primary" prepend-icon="mdi-plus" @click="openHardwareModal">
                  Add hardware
                </v-btn>
              </div>
            </div>
            <v-card class="mt-5 mb-5" color="grey-lighten-4">
              <v-card-text>
                A non-exhaustive list of commercial and custom-made hardware (arranged in
                alphabetical order) to record ultrasonic vocalization files.
                <strong>mouseTube</strong> is not a seller. Information about the hardware is an
                important metadata.
              </v-card-text>
            </v-card>
            <v-toolbar rounded="lg" class="px-2 border-sm">
              <v-text-field
                v-model="search"
                @input="onSearch"
                clearable
                density="comfortable"
                hide-details
                placeholder="Search"
                prepend-inner-icon="mdi-magnify"
                style="max-width: 300px"
                variant="solo"
              ></v-text-field>
              <ActiveFilters
                ref="activeFilters"
                v-model="filters"
                :groups="filterGroups"
                :toggles="filterToggles"
                @reset="resetFilters"
              />

              <v-btn
                icon
                variant="text"
                @click="viewMode = viewMode === 'cards' ? 'table' : 'cards'"
                :title="viewMode === 'cards' ? 'Switch to Table View' : 'Switch to Card View'"
                class="me-2"
              >
                <v-icon>
                  {{ viewMode === 'cards' ? 'mdi-table' : 'mdi-view-module' }}
                </v-icon>
              </v-btn>

              <v-select
                v-model="perPage"
                :items="[10, 20, 50, 100]"
                density="compact"
                variant="outlined"
                style="max-width: 100px; font-size: 12px"
                attach="body"
                :menu-props="{ contentClass: 'select-dropdown-zfix' }"
                hide-details
              />

              <v-badge
                :content="activeFilters?.total"
                :model-value="!!activeFilters?.total"
                color="primary"
                offset-x="6"
                offset-y="6"
                class="me-2"
              >
                <v-btn
                  icon="mdi-filter-variant"
                  variant="text"
                  aria-label="Filters"
                  @click="showFilters = !showFilters"
                />
              </v-badge>
            </v-toolbar>

            <!-- Loading spinner  -->
            <v-progress-circular
              v-if="!dataLoaded"
              indeterminate
              color="primary"
              class="d-block mx-auto my-5"
            ></v-progress-circular>
            <!-- No data message -->
            <v-alert
              v-else-if="(count === 0) & dataLoaded"
              class="mt-5 border"
              type="info"
              color="grey-lighten-2"
            >
              <v-row>
                <v-col class="text-center">
                  <h3>No hardware available</h3>
                  <p>Try to change the search term or remove the filters.</p>
                </v-col>
              </v-row>
            </v-alert>

            <!-- Table View -->
            <v-data-table
              v-if="viewMode === 'table'"
              :items="hardwareList"
              :headers="[
                { title: 'Name', value: 'name' },
                { title: 'Type', value: 'type' },
                { title: 'Made by', value: 'made_by' },
                { title: 'References', value: 'references' },
              ]"
              :items-per-page="perPage"
              class="elevation-1 mt-5"
              :loading="!dataLoaded"
              loading-text="Loading..."
              density="comfortable"
              hide-default-footer
            >
              <!-- Name -->
              <template #item.name="{ item }">
                <v-tooltip location="top">
                  <template #activator="{ props }">
                    <span
                      v-bind="props"
                      class="text-truncate"
                      style="max-width: 300px; display: inline-block; cursor: help"
                    >
                      <NuxtLink
                        v-if="item.status === 'validated'"
                        :to="`/hardware/${item.id}`"
                        class="object-link"
                        @click.stop
                        >{{ item.name }}</NuxtLink
                      >
                      <template v-else>{{ item.name }}</template>
                    </span>
                  </template>
                  <span>{{ item.description }}</span>
                </v-tooltip>
              </template>

              <!-- Made by -->
              <template #item.made_by="{ item }">
                <v-tooltip location="top">
                  <template #activator="{ props }">
                    <span
                      v-bind="props"
                      style="
                        max-width: 200px;
                        display: inline-block;
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                        cursor: help;
                      "
                    >
                      {{ item.made_by }}
                    </span>
                  </template>
                  <span>{{ item.made_by }}</span>
                </v-tooltip>
              </template>

              <!-- References -->
              <template #item.references="{ item }">
                <v-tooltip location="top">
                  <template #activator="{ props }">
                    <span
                      v-bind="props"
                      style="
                        max-width: 250px;
                        display: inline-block;
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                        cursor: help;
                      "
                    >
                      <template v-if="item.references && item.references.length">
                        {{ item.references.map((ref) => ref.url).join(', ') }}
                      </template>
                      <template v-else>-</template>
                    </span>
                  </template>
                  <span>
                    <template v-if="item.references && item.references.length">
                      {{ item.references.map((ref) => ref.url).join(', ') }}
                    </template>
                    <template v-else>-</template>
                  </span>
                </v-tooltip>
              </template>
            </v-data-table>

            <v-data-iterator v-else class="mt-5" :items="hardwareList" :items-per-page="perPage">
              <template v-slot:default="{ items }">
                <v-container class="pa-2" fluid>
                  <v-card
                    class="list-card border-sm"
                    v-bind="hard"
                    v-for="hard in items"
                    :key="hard.raw.name"
                    elevated
                  >
                    <v-tooltip location="right">
                      <template #activator="{ props }">
                        <div
                          v-if="hard.raw.type"
                          v-bind="props"
                          style="
                            position: absolute;
                            top: 12px;
                            right: 16px;
                            width: 36px;
                            height: 36px;
                            background: #fff;
                            border: 1px solid #eee;
                            border-radius: 10px;
                            overflow: hidden;
                            z-index: 2;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                          "
                        >
                          <MicVocal
                            v-if="hard.raw.type === 'microphone'"
                            class="w-100 h-100"
                            style="width: 100%; height: 100%; object-fit: contain"
                          />
                          <Speaker
                            v-else-if="hard.raw.type === 'speaker'"
                            class="w-100 h-100"
                            style="width: 100%; height: 100%; object-fit: contain"
                          />
                          <BoomBox
                            v-else-if="hard.raw.type === 'amplifier'"
                            class="w-100 h-100"
                            style="width: 100%; height: 100%; object-fit: contain"
                          />
                          <Microchip
                            v-else-if="hard.raw.type === 'soundcard'"
                            class="w-100 h-100"
                            style="width: 100%; height: 100%; object-fit: contain"
                          />
                        </div>
                      </template>
                      <span>{{
                        hard.raw.type.charAt(0).toUpperCase() + hard.raw.type.slice(1)
                      }}</span>
                    </v-tooltip>
                    <v-card-title>
                      <NuxtLink
                        v-if="hard.raw.status === 'validated'"
                        :to="`/hardware/${hard.raw.id}`"
                        class="object-link"
                        @click.stop
                        >{{ hard.raw.name }}</NuxtLink
                      >
                      <template v-else>{{ hard.raw.name }}</template>
                    </v-card-title>
                    <v-card-subtitle v-if="hard.raw.made_by"
                      >made by {{ hard.raw.made_by }}</v-card-subtitle
                    >
                    <v-card-item>
                      {{ hard.raw.description }}
                    </v-card-item>

                    <v-divider
                      v-if="hard.raw.references && hard.raw.references.length > 0"
                      class="mx-4 mt-2 mb-1"
                    ></v-divider>
                    <v-card-actions v-if="hard.raw.references && hard.raw.references.length > 0">
                      <v-btn
                        color="rgba(198, 40, 40, 0.9)"
                        v-for="(reference, referenceIndex) in hard.raw.references"
                        :key="referenceIndex"
                        prepend-icon="mdi-link-variant"
                      >
                        <a :href="reference.url" target="_blank"> {{ reference.name }}</a>
                      </v-btn>
                    </v-card-actions>
                  </v-card>
                </v-container>
              </template>
            </v-data-iterator>
            <!-- Pagination -->
            <div class="d-flex align-center justify-center pa-4">
              <v-btn
                :disabled="currentPage == 1"
                icon="mdi-skip-backward"
                density="comfortable"
                variant="outlined"
                rounded
                @click="fetchHardware(firstPageUrl)"
              ></v-btn>
              <v-btn
                :disabled="!previous"
                icon="mdi-arrow-left"
                density="comfortable"
                variant="outlined"
                rounded
                @click="fetchHardware(previous)"
              ></v-btn>
              <div class="mx-2 text-caption">
                Page {{ currentPage }} / {{ Math.ceil(count / perPage) }}
              </div>
              <v-btn
                :disabled="!next"
                icon="mdi-arrow-right"
                density="comfortable"
                variant="outlined"
                rounded
                @click="fetchHardware(next)"
              ></v-btn>
              <v-btn
                :disabled="currentPage == Math.ceil(count / perPage)"
                icon="mdi-skip-forward"
                density="comfortable"
                variant="outlined"
                rounded
                @click="fetchHardware(lastPageUrl)"
              ></v-btn>
            </div>
          </v-card>
        </v-col>
      </v-row>
    </v-container>
  </v-main>
  <HardwareModal v-model="showHardwareModal" @saved="onHardwareSaved" />
</template>

<style scoped>
.hover-effect:hover {
  transform: scale(1.05);
  background-color: #f7e2e2;
  transition:
    background-color 0.3s ease,
    transform 0.3s ease;
}
.nuxt-link {
  color: white;
  text-decoration: None;
}

.nuxt-link:hover {
  text-decoration: underline;
}

a {
  text-decoration: none;
  color: rgba(198, 40, 40, 0.9);
}

a:hover {
  text-decoration: underline;
}

::v-deep(.v-data-table-footer) {
  display: none !important;
}
</style>
