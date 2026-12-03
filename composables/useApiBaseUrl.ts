export const useApiBaseUrl = () => {
  const config = useRuntimeConfig();
  let url = config.public.apiBaseUrl;
  if (!url.endsWith('/api')) {
    url = url.replace(/\/+$/, '') + '/api';
  }

  return url;
};

// where the API serves a file of /media/
export const useMediaUrl = (path: string) => useApiBaseUrl().replace(/\/api\/?$/, '') + path;
