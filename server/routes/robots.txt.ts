// What robots may read: the public pages. The pages of an account and of the review hold nothing for them.
export default defineEventHandler((event) => {
  setHeader(event, 'content-type', 'text/plain; charset=utf-8');
  return [
    'User-agent: *',
    'Disallow: /account/',
    'Disallow: /auth/',
    'Disallow: /activate/',
    'Disallow: /password/',
    'Disallow: /review',
    'Disallow: /check-links',
    'Disallow: /vocalization/create',
    '',
    `Sitemap: ${siteUrl(event)}/sitemap.xml`,
    '',
  ].join('\n');
});
