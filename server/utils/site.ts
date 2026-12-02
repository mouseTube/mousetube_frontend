import type { H3Event } from 'h3';

// The public address of the site, with no slash at the end: NUXT_PUBLIC_SITE_URL, else the host the
// request came with (https: the proxies in front of the site end the TLS, except on a developer's machine).
export function siteUrl(event: H3Event): string {
  const config = useRuntimeConfig(event);
  if (config.public.siteUrl) return String(config.public.siteUrl).replace(/\/+$/, '');
  const host = getRequestHost(event);
  return `${import.meta.dev ? 'http' : 'https'}://${host}`;
}
