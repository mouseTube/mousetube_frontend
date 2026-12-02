<script setup lang="ts">
// The page of one hardware: what it is, who makes it, what documents it.
interface Reference {
  id: number;
  name: string;
  description?: string | null;
  url?: string | null;
  doi?: string | null;
}
interface ObjectType {
  id: number;
  name: string;
  type?: string | null;
  made_by?: string | null;
  description?: string | null;
  references?: Reference[];
}

const {
  object: item,
  siteUrl,
  pageUrl,
} = await useObjectPage<ObjectType>('hardware', 'hardware', 'Hardware');
const title = item.value.name;
const description = shortText(
  item.value.description,
  `${item.value.name}, equipment used to record or analyze mouse ultrasonic vocalizations.`
);
const references = computed(() => item.value.references ?? []);
const typeLabel = computed(() =>
  item.value.type ? item.value.type.charAt(0).toUpperCase() + item.value.type.slice(1) : ''
);

setPageHead({
  title,
  description,
  pageUrl,
  jsonLd: {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: item.value.name,
    description,
    url: pageUrl,
    ...(item.value.type ? { category: item.value.type } : {}),
    ...(item.value.made_by ? { brand: { '@type': 'Brand', name: item.value.made_by } } : {}),
    isAccessibleForFree: true,
    includedInDataCatalog: { '@type': 'DataCatalog', name: 'mouseTube', url: siteUrl },
  },
});

const copied = ref('');
const copyLink = async () => {
  copied.value = (await copyText(pageUrl)) ? 'Link copied' : 'Link could not be copied';
};
</script>

<template>
  <v-main>
    <v-container class="object-page">
      <NuxtLink to="/hardware" class="back">
        <v-icon size="16">mdi-arrow-left</v-icon> All hardware
      </NuxtLink>

      <header class="o-hero">
        <div class="o-hero__top">
          <div>
            <h1 class="o-hero__title">
              <v-icon size="26">mdi-microphone-variant</v-icon> {{ item.name }}
            </h1>
            <div v-if="item.made_by" class="o-hero__sub">{{ item.made_by }}</div>
          </div>
          <div class="o-hero__side">
            <span v-if="item.type" class="type-badge">
              <span class="type-badge__icon">
                <component
                  :is="hardwareTypeIcon(item.type)"
                  v-if="hardwareTypeIcon(item.type)"
                  :size="22"
                />
              </span>
              {{ typeLabel }}
            </span>
          </div>
        </div>
      </header>

      <div class="o-grid">
        <div class="o-main">
          <section v-if="item.description" class="o-card">
            <h2 class="o-card__title"><v-icon size="18">mdi-text-long</v-icon> About</h2>
            <p>{{ item.description }}</p>
          </section>

          <section v-if="references.length" class="o-card">
            <h2 class="o-card__title">
              <v-icon size="18">mdi-book-open-variant</v-icon> References
            </h2>
            <div v-for="reference in references" :key="reference.id" class="o-row">
              <a v-if="reference.url" :href="reference.url" target="_blank" rel="noopener">{{
                reference.name
              }}</a>
              <strong v-else>{{ reference.name }}</strong>
              <small v-if="reference.description">{{ reference.description }}</small>
            </div>
          </section>
        </div>

        <aside class="o-side">
          <section class="o-card">
            <h2 class="o-card__title"><v-icon size="18">mdi-share-variant</v-icon> Share</h2>
            <div class="o-row">
              <span>Link to this page</span>
              <v-btn
                size="x-small"
                variant="text"
                icon="mdi-content-copy"
                title="Copy the link"
                @click="copyLink"
              />
            </div>
          </section>
        </aside>
      </div>
    </v-container>
    <v-snackbar :model-value="!!copied" timeout="2000" @update:model-value="copied = ''">{{
      copied
    }}</v-snackbar>
  </v-main>
</template>

<style scoped>
/* the icon of the type, in the box of the list, with its name */
.type-badge {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: #555;
}
.type-badge__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background: #fff;
  border: 1px solid #eee;
  border-radius: 10px;
}
</style>
