// The Christmas theme: on by itself during the season, and each visitor can turn it off.
import { computed } from 'vue';
import { useStorage } from '@vueuse/core';

// from 1 December to 6 January, by the clock of the visitor
const season = (date = new Date()) =>
  date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 6);

export const inChristmasSeason = season();

// the choice, kept in this browser (with or without account); nothing is stored until it is made
export const christmasWanted = useStorage('christmas_theme', true, localStorage, {
  writeDefaults: false,
});

export const christmas = computed(() => inChristmasSeason && christmasWanted.value);
