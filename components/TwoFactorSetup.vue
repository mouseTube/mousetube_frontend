<script setup lang="ts">
// The two steps of turning the two-factor authentication on: scan the QR code and give back a first code,
// then keep the recovery codes. The calls differ (an administrator who is not signed in, or a signed-in
// user): the parent gives them in `start` and `confirm`.
import { ref, onMounted } from 'vue';
import QRCode from 'qrcode';

const props = defineProps<{
  start: () => Promise<{ secret: string; otpauth_uri: string }>;
  confirm: (code: string) => Promise<{ recovery_codes: string[] }>;
  doneLabel: string;
}>();
const emit = defineEmits<(e: 'done' | 'confirmed') => void>();

const secret = ref('');
const qr = ref('');
const code = ref('');
const recoveryCodes = ref<string[]>([]);
const error = ref('');
const busy = ref(false);
const copied = ref(false);

const fail = (e: unknown) => {
  const err = e as { response?: { data?: { detail?: string } }; message?: string };
  error.value = err.response?.data?.detail || err.message || 'Something went wrong.';
};

onMounted(async () => {
  try {
    const res = await props.start();
    secret.value = res.secret;
    qr.value = await QRCode.toDataURL(res.otpauth_uri, { margin: 1, width: 220 });
  } catch (e) {
    fail(e);
  }
});

const submit = async () => {
  error.value = '';
  busy.value = true;
  try {
    recoveryCodes.value = (await props.confirm(code.value)).recovery_codes;
    emit('confirmed');
  } catch (e) {
    fail(e);
  } finally {
    busy.value = false;
  }
};

const copyCodes = async () => {
  await navigator.clipboard.writeText(recoveryCodes.value.join('\n'));
  copied.value = true;
};
</script>

<template>
  <div>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" role="alert">
      {{ error }}
    </v-alert>

    <template v-if="recoveryCodes.length">
      <v-alert type="success" variant="tonal" class="mb-4">
        Two-factor authentication is on. Keep these recovery codes somewhere safe: each one replaces
        the app once, and they are not shown again.
      </v-alert>
      <ul
        class="mb-4"
        style="column-count: 2; font-family: monospace; list-style: none; padding: 0"
      >
        <li v-for="c in recoveryCodes" :key="c">{{ c }}</li>
      </ul>
      <v-btn variant="outlined" class="mr-2" @click="copyCodes">
        {{ copied ? 'Copied' : 'Copy the codes' }}
      </v-btn>
      <v-btn color="primary" @click="emit('done')">{{ doneLabel }}</v-btn>
    </template>

    <template v-else-if="secret">
      <ol class="mb-4 pl-4">
        <li class="mb-2">
          Open an authenticator app (Google Authenticator, Aegis, Microsoft Authenticator...) and
          scan this code.
        </li>
        <li>Type here the 6 digits it shows.</li>
      </ol>
      <div class="d-flex flex-column align-center mb-4">
        <img
          v-if="qr"
          :src="qr"
          alt="QR code to scan in the authenticator app"
          width="220"
          height="220"
        />
        <p class="text-caption mt-2 mb-0" style="color: #666">
          Cannot scan? Enter this key in the app:
          <code style="word-break: break-all">{{ secret }}</code>
        </p>
      </div>
      <v-form @submit.prevent="submit">
        <v-text-field
          v-model="code"
          label="Code of the app"
          variant="outlined"
          density="comfortable"
          autocomplete="one-time-code"
          inputmode="numeric"
          autofocus
          class="mb-2"
        />
        <v-btn
          color="primary"
          type="submit"
          style="width: 100%; border-radius: 12px"
          size="large"
          :loading="busy"
          :disabled="busy || !code"
        >
          Turn on two-factor authentication
        </v-btn>
      </v-form>
    </template>
  </div>
</template>
