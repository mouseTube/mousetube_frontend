<script setup lang="ts">
import axios from 'axios';
import TwoFactorSetup from '@/components/TwoFactorSetup.vue';

// Reached from the login of an administrator who has no two-factor yet: the login left a
// `setup_token` in sessionStorage, which proves the password was right.
const router = useRouter();
const baseUrl = useApiBaseUrl().replace(/\/api\/?$/, '');
const setupToken = ref('');

onMounted(() => {
  setupToken.value = sessionStorage.getItem('two_factor_setup_token') || '';
  if (!setupToken.value) router.replace('/account/login');
});

const start = async () =>
  (await axios.post(`${baseUrl}/auth/2fa/setup/`, { setup_token: setupToken.value })).data;
const confirm = async (code: string) =>
  (await axios.post(`${baseUrl}/auth/2fa/confirm/`, { setup_token: setupToken.value, code })).data;
const finish = () => {
  sessionStorage.removeItem('two_factor_setup_token');
  router.push('/account/login');
};
</script>

<template>
  <v-main
    class="d-flex flex-column align-center"
    style="min-height: 100vh; background-color: white"
  >
    <div class="d-flex flex-column align-center my-auto py-8 px-3" style="width: 100%">
      <img
        src="/logo_mousetube_big.png"
        alt="mouseTube Logo"
        style="width: 300px; max-width: 80%; margin-bottom: 12px"
      />
      <h1 class="text-h5 font-weight-medium mb-1">Two-factor authentication</h1>
      <p class="text-body-2 mb-6" style="color: #666">Required for administrator accounts.</p>

      <v-card
        class="pa-6"
        style="border-radius: 20px; max-width: 520px; width: 100%; box-shadow: 0 4px 16px #00000015"
      >
        <TwoFactorSetup
          v-if="setupToken"
          :start="start"
          :confirm="confirm"
          done-label="Log in with a code"
          @done="finish"
        />
        <p class="text-body-2 mt-4 mb-0">
          <nuxt-link class="text-primary" to="/account/login">Back to the login</nuxt-link>
        </p>
      </v-card>
    </div>
  </v-main>
</template>
