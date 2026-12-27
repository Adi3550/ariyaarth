import sample from '../data/sample-products.json';
import { LIVE } from '../data/site';

export type Stock = 'available' | 'limited' | 'out';
export interface Product {
  slug: string;
  name: string;
  category: string;
  brand: string | null;
  gender: string | null;
  colours: string[];
  sizes: string[];
  pack_quantity: number | null;
  minimum_order: string | null;
  stock: Stock;
  is_new: boolean;
  description: string;
  photos: { src: string; small: string }[];
}

export const stockLabel: Record<Stock, string> = {
  available: 'Available',
  limited: 'Limited stock',
  out: 'Out of stock',
};

let cache: Promise<Product[]> | undefined;

/** Products from Supabase when it is connected. Otherwise samples, and never on the live site. */
export function getProducts(): Promise<Product[]> {
  cache ??= load();
  return cache;
}

/** Until there are products, the site asks shops to send their needs instead of building a list. */
export const hasProducts = async () => (await getProducts()).length > 0;

async function load(): Promise<Product[]> {
  const url = import.meta.env.PUBLIC_SUPABASE_URL;
  const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return LIVE ? [] : (sample as Product[]);
  const res = await fetch(`${url}/rest/v1/products?select=*&published=eq.true&order=is_new.desc,name.asc`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  // Stop the build: publishing an empty catalogue would be worse than keeping the old one.
  if (!res.ok) throw new Error(`Could not read products: ${res.status} ${await res.text()}`);
  return res.json();
}
