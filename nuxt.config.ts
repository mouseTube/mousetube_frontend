import vuetify from 'vite-plugin-vuetify';
import pkg from './package.json';

export default defineNuxtConfig({
  // Any value of DEBUG (even "false") turns on the debug mode, which adds timing code to the
  // server. With Nitro 2.14 that code breaks the production server (vue/timing.js not found).
  debug: false,
  nitro: { debug: false, timing: false },
  devtools: { enabled: true },
  css: ['vuetify/lib/styles/main.sass', '@mdi/font/css/materialdesignicons.min.css'],
  build: {
    transpile: ['vuetify', 'chart.js'],
  },
  app: {
    head: {
      link: [{ rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }],
      titleTemplate: '%s %separator mouseTube',
    },
  },
  compatibilityDate: '2025-05-20',
  runtimeConfig: {
    // where the Nuxt server reaches the API itself (the pages it renders, the sitemap): inside
    // the Docker network, never through the public address
    apiInternalUrl: process.env.NUXT_API_INTERNAL_URL || 'http://web:8000/api',
    public: {
      // the public address of the site, for the absolute links of the sitemap and of the pages
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || '',
      apiBaseUrl: process.env.NUXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api',
      appVersion: pkg.version, // shown in the footer: written once, in package.json
      // the documentation (user guide and developer documentation), linked from the footer
      docsUrl: process.env.NUXT_PUBLIC_DOCS_URL || 'https://mousetube.github.io/mousetube_API/',
    },
  },
  modules: ['@pinia/nuxt'],
  ssr: false,
  vite: {
    plugins: [vuetify() as any],
    define: {
      'process.env.DEBUG': false,
    },
  },
});
