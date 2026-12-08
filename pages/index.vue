<!--
Created by Nicolas Torquet at 27/10/2023
torquetn@igbmc.fr
Copyright: CNRS - INSERM - UNISTRA - ICS - IGBMC
CNRS - Mouse Clinical Institute
PHENOMIN, CNRS UMR7104, INSERM U964, Université de Strasbourg
Code under GPL v3.0 licence
-->

<script setup>
////////////////////////////////
// IMPORT
////////////////////////////////
import { ref, onMounted, onBeforeUnmount } from 'vue';
import axios from 'axios';
import { christmas } from '@/composables/useChristmas';

useSeoMeta({
  title: 'Mouse ultrasonic vocalizations',
  description:
    'The open database of mouse ultrasonic vocalizations: recordings, protocols, animals, equipment and analyses, shared with their DOI.',
});

////////////////////////////////
// DATA
////////////////////////////////
const numberOfFiles = ref(0);
const dataLoaded = ref(false);
const apiBaseUrl = useApiBaseUrl();
const filters = ref(['is_valid_link']);

const tiles = [
  {
    to: '/vocalizations',
    icon: 'mdi-waveform',
    title: 'Vocalizations',
    text: 'Search recordings by species, protocol or equipment.',
  },
  {
    to: '/dataset',
    icon: 'mdi-database',
    title: 'Datasets',
    text: 'Curated collections with their metadata, ready to cite.',
  },
  {
    to: '/software',
    icon: 'mdi-application-cog',
    title: 'Software',
    text: 'Tools used to record and analyse vocalizations.',
  },
  {
    to: '/hardware',
    icon: 'mdi-microphone',
    title: 'Hardware',
    text: 'Microphones, sound cards and speakers.',
  },
  {
    to: '/repositories',
    icon: 'mdi-warehouse',
    title: 'Repositories',
    text: 'Where the files are stored and how to reach them.',
  },
];
const fair = [
  { name: 'Findable', text: 'Described with their metadata, and cited with a DOI.' },
  { name: 'Accessible', text: 'Open to everyone, with the files in public repositories.' },
  { name: 'Interoperable', text: 'Common terms taken from ontologies.' },
  { name: 'Reusable', text: 'With the protocol and the context of each recording.' },
];

////////////////////////////////
// METHODS
////////////////////////////////
const getNumberOfFiles = () => {
  axios
    .get(`${apiBaseUrl}/file/?filter=${filters.value}`)
    .then((response) => {
      numberOfFiles.value = response.data.count;
      dataLoaded.value = true;
    })
    .catch((error) => {
      //eslint-disable-next-line no-console
      console.error(JSON.stringify(error));
    });
};

// the four principles appear one after the other, the first time they come into view. Watched only
// once the news above are there: before, a tall screen shows them for an instant.
const fairList = ref(null);
const fairShown = ref(false);
let fairObserver;
const watchFair = () => {
  fairObserver = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      fairShown.value = true;
      fairObserver.disconnect();
    },
    { threshold: 0.6 }
  );
  fairObserver.observe(fairList.value);
};
onBeforeUnmount(() => fairObserver?.disconnect());

// from the head of the page down to "What is MouseTube?"
const goToAbout = () => {
  const title = document.getElementById('about');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  title.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
  title.focus({ preventScroll: true }); // the keyboard goes on from there
};

onMounted(() => {
  getNumberOfFiles();
});
</script>

<template>
  <v-main class="w-100 home">
    <!-- Hero -->
    <section class="hero">
      <v-container class="pt-5 pb-8 pb-md-10">
        <v-row align="center">
          <v-col cols="12" md="7">
            <div class="eyebrow">
              <span class="title-bar" aria-hidden="true"></span>
              <span class="text-overline">Open science</span>
            </div>
            <h1 class="hero-title">
              Share, find and reuse<br />
              rodent ultrasonic <span class="hero-accent">vocalizations</span>
            </h1>
            <p class="hero-lead">
              MouseTube is an open database of raw recordings, with the protocols, animals and
              equipment behind each of them.
            </p>
            <div class="d-flex flex-wrap align-center ga-5 mt-6">
              <nuxt-link to="/vocalizations" class="stat" aria-live="polite">
                <div class="soundwaves" aria-hidden="true">
                  <div></div>
                  <div></div>
                  <div></div>
                  <div></div>
                  <div></div>
                  <div></div>
                </div>
                <span v-if="dataLoaded">
                  <strong>{{ numberOfFiles }}</strong> vocalization files available
                </span>
                <v-progress-circular v-else color="primary" size="16" width="2" indeterminate />
              </nuxt-link>
              <a href="#about" class="about-link" @click.prevent="goToAbout">
                What is MouseTube?
                <span class="about-arrow" aria-hidden="true">
                  <v-icon size="18">mdi-arrow-down</v-icon>
                </span>
              </a>
            </div>
          </v-col>
          <v-col cols="12" md="5" class="d-flex justify-center">
            <div class="hero-waves">
              <span
                v-for="n in 2"
                :key="n"
                class="hero-ring"
                :style="{ animationDelay: `${(n - 1) * 1.8}s` }"
                aria-hidden="true"
              ></span>
              <img src="/logo_mousetube_big.png" alt="MouseTube logo" class="hero-logo" />
              <SantaHat v-if="christmas" class="hero-hat" />
            </div>
          </v-col>
        </v-row>
      </v-container>
    </section>

    <v-container class="py-8">
      <!-- Where to go -->
      <v-row>
        <v-col v-for="tile in tiles" :key="tile.to" cols="12" sm="6" md="4" class="tile-col">
          <v-card :to="tile.to" variant="outlined" class="tile h-100" rounded="xl">
            <v-card-text class="d-flex flex-column ga-2">
              <v-avatar color="grey-darken-3" variant="tonal" size="44">
                <v-icon class="tile-icon">{{ tile.icon }}</v-icon>
              </v-avatar>
              <div class="text-subtitle-1 font-weight-bold">{{ tile.title }}</div>
              <div class="text-body-2 text-medium-emphasis">{{ tile.text }}</div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>

      <home-news class="mt-8" @loaded="watchFair" />

      <!-- About -->
      <v-row class="mt-6">
        <v-col cols="12">
          <h2
            id="about"
            tabindex="-1"
            class="about-title text-h5 font-weight-bold d-flex align-center"
          >
            <v-icon class="me-2">mdi-rodent</v-icon>
            What is MouseTube?
          </h2>
          <div class="accent mt-3"></div>
        </v-col>
        <v-col cols="12">
          <p class="prose">
            Rodents communicate with each other through their various sensory modalities: olfaction
            (scent marking, glands), vision (postures), touch (contacts) and hearing
            (vocalizations). In the latter case, vocalizations are mainly emitted in the ultrasonic
            range, beyond human perception capabilities (<nuxt-link
              href="https://doi.org/10.1126/science.119.3101.808"
              target="_blank"
              >Anderson, 1954</nuxt-link
            >; Brudzynski,
            <nuxt-link href="https://doi.org/10.1007/s10519-004-0858-3" target="_blank"
              >2005</nuxt-link
            >,
            <nuxt-link href="https://doi.org/10.3390/brainsci11050605" target="_blank"
              >2021</nuxt-link
            >;
            <nuxt-link
              href="https://www.metris.nl/media/documents/TypesandFunctionsofUSVinLabRatsandMice.pdf"
              target="_blank"
              >Portfors, 2007</nuxt-link
            >;
            <nuxt-link href="https://doi.org/10.7554/eLife.54020" target="_blank"
              >Schweinfurth, 2020</nuxt-link
            >). Ultrasonic vocalizations are emitted in various contexts: by isolated pups during
            the first two weeks of life, by juveniles and adults during same-sex social
            interactions, by males in the presence of females, and by individuals in aversive or
            appetitive situations (restraint stress, anticipation of pain, social play, food
            rewards) and exploring an unfamiliar environment. These ultrasonic vocalizations are
            used as markers of motivation and social communication (<nuxt-link
              href="https://doi.org/10.1111/j.1601-183X.2010.00610.x"
              target="_blank"
              >Fischer and Hammerschmidt, 2010</nuxt-link
            >;
            <nuxt-link href="https://doi.org/10.7554/eLife.54020" target="_blank"
              >Schweinfurth, 2020</nuxt-link
            >), or of susceptibility to stress or anxiety, depending on the type of signal examined
            (<nuxt-link href="https://doi.org/10.1007/s10519-004-0858-3" target="_blank"
              >Brudzynski, 2005</nuxt-link
            >). Ultrasonic vocalizations are therefore routinely measured in rodent models of
            neuropsychiatric conditions (<nuxt-link
              href="https://doi.org/10.1111/ejn.15957"
              target="_blank"
              >Premoli et al., 2023</nuxt-link
            >).
          </p>
          <p class="prose">
            The mechanisms of production, the temporal organization into sequences, the significance
            of the acoustic features and the effect on the recipient are far from elucidated.
            Understanding the complexity of this communication system requires a vast amount of data
            to explore with high-performance analysis methods. For that purpose, we developed
            <strong>MouseTube</strong>, a database designed to facilitate sharing, archiving and
            analysing raw recording files of rodent ultrasonic vocalizations following the FAIR
            (Findable, Accessible, Interoperable, Reusable) principles (<nuxt-link
              href="https://doi.org/10.1038/sdata.2016.18"
              target="_blank"
              >Wilkinson et al., 2016</nuxt-link
            >).
          </p>
          <ul
            ref="fairList"
            class="fair mt-4"
            :class="fairShown ? 'fair--shown' : 'fair--waiting'"
            aria-label="The FAIR principles"
          >
            <li
              v-for="(p, i) in fair"
              :key="p.name"
              :style="{ animationDelay: `${400 + i * 180}ms` }"
            >
              <span class="fair-letter" aria-hidden="true">{{ p.name[0] }}</span>
              <div>
                <strong>{{ p.name }}</strong>
                <p>{{ p.text }}</p>
              </div>
            </li>
          </ul>
        </v-col>
      </v-row>
    </v-container>

    <!-- the partners, in their own colours, on a light band at the foot of the page -->
    <section class="partners" aria-labelledby="partners-title">
      <v-container class="py-8">
        <h2 id="partners-title" class="partners-title">With the support of</h2>
        <logo-strip />
      </v-container>
    </section>
  </v-main>
</template>

<style scoped>
.partners {
  background: #f6f6f6;
  border-top: 1px solid #e4e4e4;
}
.partners-title {
  margin: 0 0 4px;
  color: #666;
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.1em;
  text-align: center;
  text-transform: uppercase;
}

a {
  color: #222;
  text-decoration: underline;
  text-decoration-color: #bbb;
  text-underline-offset: 3px;
}

a:hover {
  text-decoration-color: #c62828;
}

.hero {
  position: relative;
  background: linear-gradient(180deg, #fff 0%, #f6f6f6 100%);
  border-bottom: 1px solid #ececec;
}
/* a thin red line that fades out, where the hero ends */
.hero::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  background: linear-gradient(90deg, rgba(198, 40, 40, 0.75), rgba(198, 40, 40, 0) 65%);
  pointer-events: none;
}

.eyebrow {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  color: #555;
}

.title-bar {
  width: 40px;
  height: 4px;
  border-radius: 4px;
  background: rgb(var(--v-theme-primary));
}

.hero-title {
  font-size: clamp(1.9rem, 4vw, 3rem);
  line-height: 1.15;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.hero-accent {
  color: rgb(var(--v-theme-primary));
}

.hero-lead {
  max-width: 34rem;
  margin-top: 16px;
  font-size: 1.15rem;
  line-height: 1.6;
  color: #555;
}

.hero-logo {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 380px;
  height: auto;
}

/* Christmas: on the head of the mouse of the logo, leaning back until it rests on its back */
.hero-hat {
  position: absolute;
  z-index: 2;
  left: 86.2%;
  top: 29.6%;
  width: 13%;
  transform: rotate(37deg);
  transform-origin: 16% 81%; /* the front end stays on the head */
}

/* rings that spread from the mouth of the megaphone, towards the left where the logo has its
   waves, and fade out before they leave the hero (nothing is clipped): like the ones of the logo of the top bar, slower */
.hero-waves {
  position: relative;
  width: 100%;
  max-width: 380px;
}
.hero-ring {
  position: absolute;
  left: 52%;
  top: 36%;
  width: 100%; /* the wave reaches the far end of the logo, where its drawn waves end */
  aspect-ratio: 1.3; /* flatter than a circle: it goes to the far end of the logo without climbing too high */
  /* a thick soft wave: a bright crest on the outside and a trail that fades towards the middle,
     like the brush strokes of the waves of the logo */
  background: radial-gradient(
    ellipse closest-side,
    transparent 66%,
    rgba(198, 40, 40, 0.1) 76%,
    rgba(198, 40, 40, 0.38) 88%,
    rgba(198, 40, 40, 0.78) 95%,
    rgba(198, 40, 40, 0) 100%
  );
  filter: blur(1.2px);
  border-radius: 50%;
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.12);
  /* only the cone of the drawn waves of the logo: towards the upper left, soft on both sides */
  mask-image: conic-gradient(
    from 218deg at 50% 50%,
    transparent 0deg,
    #000 32deg,
    #000 84deg,
    transparent 116deg,
    transparent 360deg
  );
  /* two slow rings (about 8 seconds), then a rest, so the eye is not held all the time */
  animation: hero-ring 14s linear infinite;
  pointer-events: none;
}
/* the wave travels (a slowing expansion written by hand) and fades only as it reaches the far end
   of the logo */
@keyframes hero-ring {
  0% {
    opacity: 0.6;
    transform: translate(-50%, -50%) scale(0.1);
  }
  11% {
    opacity: 0.5;
    transform: translate(-50%, -50%) scale(0.5);
  }
  23% {
    opacity: 0.34;
    transform: translate(-50%, -50%) scale(0.78);
  }
  36% {
    opacity: 0.12;
    transform: translate(-50%, -50%) scale(0.94);
  }
  46%,
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1);
  }
}
@media (prefers-reduced-motion: reduce) {
  .hero-ring {
    animation: none;
  }
}

.stat,
.tile {
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease,
    border-color 0.15s ease;
}

.stat:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.14);
  border-color: #222;
}

.stat {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 8px 20px;
  border-radius: 999px;
  background: #fff;
  border: 1.5px solid #cfcfcf;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.1);
  color: #111;
  font-size: 1rem;
  text-decoration: none;
}

.stat strong {
  font-size: 1.2rem;
  font-weight: 800;
  line-height: 1;
}

.stat:hover .soundwaves div {
  animation-duration: 0.6s;
}

.tile {
  color: rgb(var(--v-theme-on-surface));
  text-decoration: none;
  border-color: #e4e4e4;
}

.tile:hover :deep(.v-card__overlay) {
  opacity: 0;
}

.tile:hover .tile-icon {
  color: rgb(var(--v-theme-primary));
  animation: wiggle 0.5s ease-in-out;
}

@keyframes wiggle {
  0% {
    transform: rotate(0deg) scaleY(1);
  }
  25% {
    transform: rotate(-3deg) scaleY(1.1);
  }
  50% {
    transform: rotate(3deg) scaleY(1.05);
  }
  75% {
    transform: rotate(-2deg) scaleY(1.08);
  }
  100% {
    transform: rotate(0deg) scaleY(1);
  }
}

.tile:hover {
  text-decoration: none;
  transform: translateY(-3px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08);
  border-color: #222;
}

/* a light link next to the counter: the words, and an arrow in a ring that goes down */
.about-link {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: #222;
  font-weight: 600;
  text-decoration: none;
}
.about-arrow {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1.5px solid rgb(var(--v-theme-primary));
  border-radius: 50%;
  color: rgb(var(--v-theme-primary));
  transition:
    background-color 0.15s ease,
    color 0.15s ease,
    transform 0.15s ease;
}
.about-link:hover .about-arrow,
.about-link:focus-visible .about-arrow {
  background: rgb(var(--v-theme-primary));
  color: #fff;
  transform: translateY(3px);
}
@media (prefers-reduced-motion: reduce) {
  .about-arrow {
    transition: none;
  }
}
.about-title {
  scroll-margin-top: 80px; /* below the top bar */
}
.about-title:focus {
  outline: none;
}

.accent {
  width: 56px;
  height: 4px;
  border-radius: 4px;
  background: rgb(var(--v-theme-primary));
}

/* the four FAIR principles, in a row under the text */
.fair {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 18px;
  padding: 0;
  list-style: none;
}
.fair li {
  display: flex;
  gap: 14px;
  align-items: flex-start;
}
/* before they are seen */
.fair--waiting li {
  opacity: 0;
}
/* an animation, not a transition: it also plays when the section is on screen as the page loads
   (a reload that keeps the place). It starts after a short wait, one block after the other */
.fair--shown li {
  animation: fair-in 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) both;
}
@keyframes fair-in {
  from {
    opacity: 0;
    transform: translateX(-18px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .fair--waiting li {
    opacity: 1;
  }
  .fair--shown li {
    animation: none;
  }
}

.fair-letter {
  flex: 0 0 44px;
  height: 44px;
  border-radius: 12px;
  background: rgb(var(--v-theme-primary));
  color: #fff;
  font-size: 1.3rem;
  font-weight: 800;
  line-height: 44px;
  text-align: center;
}
.fair p {
  margin: 0;
  font-size: 0.9rem;
  color: #555;
}

.prose {
  margin-bottom: 1rem;
  font-size: 1rem;
  line-height: 1.75;
  color: #333;
}

/* five tiles on one row on large screens (Vuetify has no 1/5 column) */
@media (min-width: 1280px) {
  .tile-col {
    flex: 0 0 20%;
    max-width: 20%;
  }
}

/* small equalizer in the counter pill: thin bars that stay inside it */
.soundwaves {
  display: flex;
  gap: 3px;
  height: 16px;
  align-items: center;
}

.soundwaves div {
  width: 2px;
  height: 100%;
  background-color: rgb(var(--v-theme-primary));
  animation: wave 1.1s infinite ease-in-out;
  transform-origin: center center;
  border-radius: 2px;
  transform: scaleY(0.35);
}

.soundwaves div:nth-child(1) {
  animation-delay: -0.2s;
}
.soundwaves div:nth-child(2) {
  animation-delay: -0.7s;
  animation-duration: 0.9s;
}
.soundwaves div:nth-child(3) {
  animation-delay: -0.4s;
  animation-duration: 1.3s;
}
.soundwaves div:nth-child(4) {
  animation-delay: -0.9s;
}
.soundwaves div:nth-child(5) {
  animation-delay: -0.1s;
  animation-duration: 1s;
}
.soundwaves div:nth-child(6) {
  animation-delay: -0.6s;
  animation-duration: 1.2s;
}

@keyframes wave {
  0%,
  100% {
    transform: scaleY(0.3);
  }
  50% {
    transform: scaleY(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .soundwaves div {
    animation: none;
  }
  .soundwaves div:nth-child(odd) {
    transform: scaleY(0.9);
  }
  .soundwaves div:nth-child(even) {
    transform: scaleY(0.5);
  }
  .tile,
  .stat {
    transition: none;
  }
  .tile:hover .tile-icon {
    animation: none;
  }
}
</style>
