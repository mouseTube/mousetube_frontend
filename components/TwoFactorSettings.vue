<script setup lang="ts">
// Preferences: turn the two-factor authentication on or off. Optional for a user, required for an
// administrator (who cannot turn it off). Turning it on ends every sign-in made without a code, this one
// included: the user signs in again, with the code.
import { ref, computed, onMounted } from 'vue';
import axios from 'axios';
import { useRouter } from 'vue-router';
import { useAuth } from '@/composables/useAuth';
import { useApiBaseUrl } from '@/composables/useApiBaseUrl';
import TwoFactorSetup from '@/components/TwoFactorSetup.vue';

const router = useRouter();
const { token, logout } = useAuth();
const apiBaseUrl = useApiBaseUrl();
const baseUrl = computed(() => apiBaseUrl.replace(/\/api\/?$/, ''));
const headers = () => ({ Authorization: `Bearer ${token.value}` });

const status = ref<{ enabled: boolean; required: boolean; recovery_codes_left: number } | null>(
  null
);
const setting = ref(false);
const confirmed = ref(false); // the codes were shown: the sign-ins are ended, only "Sign in again" is left
const disabling = ref(false);
const password = ref('');
const code = ref('');
const error = ref('');
const loading = ref(false);

const load = async () => {
  try {
    status.value = (
      await axios.get(`${baseUrl.value}/auth/2fa/status/`, { headers: headers() })
    ).data;
  } catch {
    error.value = 'The state of the two-factor authentication could not be read.';
  }
};
onMounted(load);

const start = async () =>
  (await axios.post(`${baseUrl.value}/auth/2fa/enable/`, {}, { headers: headers() })).data;
const confirm = async (value: string) =>
  (
    await axios.post(
      `${baseUrl.value}/auth/2fa/enable/confirm/`,
      { code: value },
      { headers: headers() }
    )
  ).data;
const finishSetup = () => {
  setting.value = false;
  confirmed.value = false;
  logout(); // the server ended the sign-ins made without a code
  router.push('/account/login');
};

const turnOff = async () => {
  loading.value = true;
  error.value = '';
  try {
    await axios.post(
      `${baseUrl.value}/auth/2fa/disable/`,
      { password: password.value, code: code.value },
      { headers: headers() }
    );
    disabling.value = false;
    password.value = code.value = '';
    await load();
  } catch (e) {
    const response = (e as { response?: { status?: number; data?: { detail?: string } } }).response;
    error.value =
      response?.status === 429
        ? 'Too many attempts. Try again in a minute.'
        : response?.data?.detail || 'It could not be turned off.';
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div>
    <p class="text-body-2 mb-3">
      Ask a code from an authenticator app (Google Authenticator, Aegis...) when you sign in with
      your password. It is optional. ORCID has its own two-factor authentication.
    </p>
    <v-alert v-if="error && !disabling" type="error" variant="tonal" density="compact" class="mb-3">
      {{ error }}
    </v-alert>

    <template v-if="status">
      <template v-if="status.enabled">
        <v-chip color="success" variant="tonal" prepend-icon="mdi-shield-check" class="mb-3 mr-3">
          On, {{ status.recovery_codes_left }} recovery code{{
            status.recovery_codes_left === 1 ? '' : 's'
          }}
          left
        </v-chip>
        <p v-if="status.required" class="text-body-2 mb-0">
          Required for administrators: it cannot be turned off.
        </p>
        <v-btn
          v-else
          variant="outlined"
          color="primary"
          prepend-icon="mdi-shield-off-outline"
          @click="disabling = true"
        >
          Turn off
        </v-btn>
      </template>
      <v-btn
        v-else
        variant="outlined"
        color="primary"
        prepend-icon="mdi-shield-lock-outline"
        @click="setting = true"
      >
        Turn on
      </v-btn>
    </template>

    <v-dialog v-model="setting" max-width="520" persistent>
      <v-card class="pa-4">
        <v-card-title class="px-0">Turn on two-factor authentication</v-card-title>
        <p class="text-body-2 mb-4">
          Once it is on, you are signed out everywhere and sign in again with a code.
        </p>
        <TwoFactorSetup
          v-if="setting"
          :start="start"
          :confirm="confirm"
          done-label="Sign in again"
          @confirmed="confirmed = true"
          @done="finishSetup"
        />
        <v-card-actions class="px-0">
          <v-spacer />
          <v-btn v-if="!confirmed" variant="text" @click="setting = false">Cancel</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="disabling" max-width="440">
      <v-card>
        <v-card-title>Turn off two-factor authentication?</v-card-title>
        <v-card-text>
          Your password and a code (or a recovery code) are asked, so that nobody on a stolen
          session can do it.
          <v-alert v-if="error" type="error" variant="tonal" density="compact" class="mt-3">
            {{ error }}
          </v-alert>
          <v-text-field
            v-model="password"
            type="password"
            label="Password"
            variant="outlined"
            density="comfortable"
            autocomplete="current-password"
            class="mt-4"
          />
          <v-text-field
            v-model="code"
            label="Code of the app, or a recovery code"
            variant="outlined"
            density="comfortable"
            autocomplete="one-time-code"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="disabling = false">Cancel</v-btn>
          <v-btn
            color="primary"
            :loading="loading"
            :disabled="loading || !password || !code"
            @click="turnOff"
          >
            Turn off
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
