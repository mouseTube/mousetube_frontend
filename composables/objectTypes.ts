// How the lists show the kind of a software or of a piece of hardware: the pages of one object
// show it the same way.
import { MicVocal, Speaker, BoomBox, Microchip } from '@lucide/vue';

// One color per kind of software, so the type reads at a glance.
export const softwareTypeColor = (type?: string | null): string =>
  ({ acquisition: 'blue', analysis: 'red', 'acquisition and analysis': 'orange' })[type ?? ''] ||
  'grey-darken-3';

export const hardwareTypeIcon = (type?: string | null) =>
  ({ microphone: MicVocal, speaker: Speaker, amplifier: BoomBox, soundcard: Microchip })[
    type ?? ''
  ];
