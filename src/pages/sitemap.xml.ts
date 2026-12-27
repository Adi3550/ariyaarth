import { categories, site } from '../data/site';
import { getProducts } from '../lib/catalogue';
export async function GET() {
  const products = await getProducts();
  const paths = [
    '/', '/products/', '/brands/', '/how-to-order/', '/about/', '/contact/', '/privacy/',
    ...categories.filter((c) => products.some((p) => p.category === c.slug)).map((c) => `/category/${c.slug}/`),
    ...products.map((p) => `/products/${p.slug}/`),
  ];
  const body = paths.map((p) => `  <url><loc>${site.url}${p}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml' } });
}
