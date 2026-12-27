import { LIVE, site } from '../data/site';
export const GET = () =>
  new Response(LIVE ? `User-agent: *\nDisallow: /admin/\n\nSitemap: ${site.url}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
