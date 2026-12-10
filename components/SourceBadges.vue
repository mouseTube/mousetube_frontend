<script setup lang="ts">
// The vocabularies a field searches, each one with its colour (white text stays readable on them)
const SOURCES: Record<string, { name: string; color: string }> = {
  efo: { name: 'EFO', color: '#1565c0' },
  mgi: { name: 'MouseMine', color: '#6a1b9a' },
  rs: { name: 'RS', color: '#00695c' },
  mmusdv: { name: 'MmusDv', color: '#2e7d32' },
  chebi: { name: 'ChEBI', color: '#bf360c' },
  nbo: { name: 'NBO', color: '#ad1457' },
  ncbitaxon: { name: 'NCBITaxon', color: '#4e342e' },
  pato: { name: 'PATO', color: '#37474f' },
  ror: { name: 'ROR', color: '#006064' },
};

defineProps<{ sources: string[] }>();
</script>

<template>
  <span
    v-for="key in sources"
    :key="key"
    class="source-badge"
    :style="{ backgroundColor: SOURCES[key]?.color }"
  >
    {{ SOURCES[key]?.name ?? key }}
  </span>
</template>

<!-- Vuetify fades a whole field title: here only its text, so that the colours stay -->
<style>
.v-label:has(.source-badge) {
  opacity: 1;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
</style>

<style scoped>
.source-badge {
  display: inline-block;
  margin-left: 6px;
  padding: 0 6px;
  border-radius: 4px;
  color: #fff;
  font-size: 0.8em;
  font-weight: 600;
  line-height: 1.5;
}
</style>
