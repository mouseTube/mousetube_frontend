<script setup lang="ts">
// The page of one software: what it is, who makes it, what documents it.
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
  technical_requirements?: string | null;
  references?: Reference[];
}

const {
  object: item,
  siteUrl,
  pageUrl,
} = await useObjectPage<ObjectType>('software', 'software', 'Software');
const title = item.value.name;
const description = shortText(
  item.value.description,
  `${item.value.name}, software used to record or analyze mouse ultrasonic vocalizations.`
);
const references = computed(() => item.value.references ?? []);

setPageHead({
  title,
  description,
  pageUrl,
  jsonLd: {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: item.value.name,
    description,
    url: pageUrl,
    ...(item.value.type ? { applicationCategory: item.value.type } : {}),
    ...(item.value.made_by
      ? { author: { '@type': 'Organization', name: item.value.made_by } }
      : {}),
    ...(item.value.technical_requirements
      ? { softwareRequirements: item.value.technical_requirements }
      : {}),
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
      <NuxtLink to="/software" class="back">
        <v-icon size="16">mdi-arrow-left</v-icon> All software
      </NuxtLink>

      <header class="o-hero">
        <div class="o-hero__top">
          <div>
            <h1 class="o-hero__title">
              <v-icon size="26">mdi-application-cog-outline</v-icon> {{ item.name }}
            </h1>
            <div v-if="item.made_by" class="o-hero__sub">{{ item.made_by }}</div>
          </div>
          <div class="o-hero__side">
            <v-chip
              v-if="item.type"
              label
              size="small"
              variant="tonal"
              :color="softwareTypeColor(item.type)"
              >{{ item.type }}</v-chip
            >
          </div>
        </div>
      </header>

      <div class="o-grid">
        <div class="o-main">
          <section v-if="item.description" class="o-card">
            <h2 class="o-card__title"><v-icon size="18">mdi-text-long</v-icon> About</h2>
            <p>{{ item.description }}</p>
          </section>

          <section v-if="item.technical_requirements" class="o-card">
            <h2 class="o-card__title">
              <v-icon size="18">mdi-clipboard-check-outline</v-icon> Technical requirements
            </h2>
            <p>{{ item.technical_requirements }}</p>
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
