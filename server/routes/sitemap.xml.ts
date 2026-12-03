// The pages worth indexing: the lists, and the page of each public object (read from the API, as a visitor).
const PAGES = [
  '/',
  '/dataset',
  '/vocalizations',
  '/software',
  '/hardware',
  '/repositories',
  '/news',
  '/team',
];
// the kinds the API lists, and the page of each in the website
const OBJECT_PAGES: Record<string, string> = {
  dataset: 'dataset',
  file: 'vocalization',
  software: 'software',
  hardware: 'hardware',
};

const escapeXml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export default defineEventHandler(async (event) => {
  const base = siteUrl(event);
  const config = useRuntimeConfig(event);
  const urls = PAGES.map((path) => `${base}${path === '/' ? '' : path}`);

  // what a visitor may open, in one request: the files are too many for the pages of the lists
  try {
    // The API redirects http to https unless it is told that the proxy ended the TLS (nginx does it
    // for the visitors): without this header it answers 301 to https://web:8000, which has no TLS.
    const ids = await $fetch<Record<string, number[]>>(`${config.apiInternalUrl}/public-index/`, {
      headers: { 'x-forwarded-proto': 'https' },
    });
    for (const [kind, page] of Object.entries(OBJECT_PAGES)) {
      for (const id of ids[kind] ?? []) urls.push(`${base}/${page}/${id}`);
    }
  } catch (error) {
    // the API cannot be read: the lists stay, the sitemap is made again later. Say it, or nobody knows.
    console.warn(
      '[sitemap] the public objects could not be read from the API:',
      (error as Error).message
    );
  }

  setHeader(event, 'content-type', 'application/xml; charset=utf-8');
  setHeader(event, 'cache-control', 'public, max-age=3600'); // the objects change rarely
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`).join('\n') +
    '\n</urlset>\n'
  );
});
