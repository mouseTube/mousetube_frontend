// The page of one object (a dataset, a vocalization, a software, a piece of hardware): it reads the
// object from the API as a visitor, so the API answers 404 for what is not public.
export async function useObjectPage<T>(page: string, apiPath: string, label: string) {
  const route = useRoute();
  const config = useRuntimeConfig();
  const apiBaseUrl = useApiBaseUrl();

  const notFound = () => {
    useSeoMeta({ robots: 'noindex' }); // the page answers 200 in a single-page application
    return createError({ statusCode: 404, statusMessage: `${label} not found`, fatal: true });
  };
  const id = String(route.params.id);
  if (!/^\d+$/.test(id)) throw notFound(); // nothing else goes into the address of the API

  const { data } = await useAsyncData(`${page}-${id}`, async () => {
    try {
      return await $fetch<T>(`${apiBaseUrl}/${apiPath}/${id}/`);
    } catch (error: any) {
      if (error?.statusCode === 404 || error?.response?.status === 404) return null;
      throw error;
    }
  });
  if (!data.value) throw notFound();

  const siteUrl = (config.public.siteUrl || window.location.origin).replace(/\/+$/, '');
  return { object: data as Ref<T>, siteUrl, pageUrl: `${siteUrl}/${page}/${id}`, id };
}

// A text cut for a description of a page: one line, 300 characters at most.
export const shortText = (text: string | null | undefined, fallback: string) =>
  (text || '').replace(/\s+/g, ' ').trim().slice(0, 300) || fallback;

// The title, the description, the canonical address, the previews of links and the data of schema.org.
export function setPageHead(page: {
  title: string;
  description: string;
  pageUrl: string;
  jsonLd: object;
}) {
  useSeoMeta({
    title: page.title,
    description: page.description,
    ogTitle: page.title,
    ogDescription: page.description,
    ogType: 'website',
    ogUrl: page.pageUrl,
    twitterCard: 'summary',
  });
  useHead({
    link: [{ rel: 'canonical', href: page.pageUrl }],
    script: [
      {
        type: 'application/ld+json',
        // "<" is escaped: a text that closes the script tag cannot leave it
        innerHTML: JSON.stringify(page.jsonLd).replace(/</g, '\\u003c'),
      },
    ],
  });
}

// Copy a text to the clipboard (a link, a DOI); false when the browser refuses.
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
