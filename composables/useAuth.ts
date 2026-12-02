import { ref, computed } from 'vue';
import { useStorage } from '@vueuse/core';
import axios from 'axios';
import { useFavoriteStore } from '@/stores/favorite';

export const currentUser = ref<string | null>(null);
export const id_user = ref<number | null>(null);
export const isStaff = ref(false); // administrators see the admin-only buttons
export const token = useStorage<string | null>('auth_token', null, localStorage);
export const refresh = useStorage<string | null>('refresh_token', null, localStorage);

export function useAuth() {
  const apiBaseUrl = useApiBaseUrl();
  const baseUrl = computed(() => apiBaseUrl.replace(/\/api\/?$/, ''));
  const favoriteStore = useFavoriteStore();

  const init = async () => {
    if (token.value) {
      try {
        await fetchUser();
      } catch {
        console.warn('[auth] Token invalid, logging out');
        logout();
      }
    }
  };

  const login = async (username: string, password: string, otp = '') => {
    try {
      const res = await axios.post(
        `${baseUrl.value}/auth/jwt/create/`,
        {
          username,
          password,
          ...(otp ? { otp } : {}),
        },
        {
          headers: { 'Content-Type': 'application/json' },
        }
      );
      token.value = res.data.access;
      if (res.data.refresh) refresh.value = res.data.refresh;
      currentUser.value = username;
      await fetchUser();
      await favoriteStore.fetchAllFavorites();
      return true;
    } catch (error: any) {
      const msg =
        error.response?.data?.detail ||
        error.response?.data?.non_field_errors?.[0] ||
        error.response?.data?.username?.[0] ||
        error.message;
      // account_status: set by the API when the password is right but the account is pending
      throw Object.assign(new Error(msg), {
        accountStatus: error.response?.data?.account_status as string | undefined,
        // an administrator: the code of the authenticator app is asked, or must be set up first
        twoFactorRequired: !!error.response?.data?.two_factor_required,
        setupToken: error.response?.data?.setup_token as string | undefined,
      });
    }
  };

  const logout = () => {
    currentUser.value = null;
    isStaff.value = false;
    token.value = null;
    refresh.value = null;
  };

  const loginWithToken = async (accessToken: string) => {
    try {
      token.value = accessToken;

      const res = await axios.get(`${baseUrl.value}/auth/users/me/`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      currentUser.value = res.data.username;
      id_user.value = res.data.id;
      isStaff.value = !!res.data.is_staff;

      await favoriteStore.fetchAllFavorites();

      return true;
    } catch (error) {
      logout();
      throw new Error('Invalid token', { cause: error });
    }
  };

  const fetchUser = async () => {
    if (!token.value) return null;

    const res = await axios.get(`${baseUrl.value}/auth/users/me/`, {
      headers: {
        Authorization: `Bearer ${token.value}`,
      },
    });
    id_user.value = res.data.id;
    currentUser.value = res.data.username;
    isStaff.value = !!res.data.is_staff;
    return res.data;
  };

  const refreshToken = async () => {
    if (!refresh.value) return;
    const res = await axios.post(`${baseUrl.value}/auth/jwt/refresh/`, {
      refresh: refresh.value,
    });
    token.value = res.data.access;
  };

  const loggedIn = computed(() => !!token.value);

  return {
    currentUser,
    token,
    refresh,
    id_user,
    isStaff,
    loggedIn,
    login,
    logout,
    fetchUser,
    refreshToken,
    loginWithToken,
    init,
  };
}
