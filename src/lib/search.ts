// Search that forgives the ways people type garment names on a phone.

const SAME: Record<string, string[]> = {
  tshirt: ['tshirts', 'teeshirt', 'teeshirts', 'tee', 'tees', 'tishirt', 'tshrt'],
  trackpant: ['trackpants', 'tracks', 'track', 'trackpent', 'trackpents', 'lower', 'lowers'],
  jogger: ['joggers', 'jogers', 'joger'],
  short: ['shorts', 'bermuda', 'bermudas', 'halfpant', 'halfpants'],
  innerwear: ['innerware', 'inner', 'inners', 'innerwears', 'undergarment', 'undergarments', 'underwear', 'vest', 'vests', 'baniyan', 'banian', 'brief', 'briefs'],
  sportswear: ['sportwear', 'sports', 'sport', 'activewear', 'gymwear'],
  sock: ['socks', 'sox', 'hosiery'],
  handkerchief: ['handkerchiefs', 'hanky', 'hankies', 'hankie', 'kerchief', 'kerchiefs', 'hankerchief', 'rumal'],
};
const CANON = new Map(Object.entries(SAME).flatMap(([k, list]) => [[k, k], ...list.map((w) => [w, k])] as [string, string][]));

// Two-word spellings joined before splitting
const JOIN: [RegExp, string][] = [
  [/\bt[\s-]*shirts?\b/g, 'tshirt'],
  [/\btee[\s-]+shirts?\b/g, 'tshirt'],
  [/\btrack[\s-]*(pants?|pents?|suits?)\b/g, 'trackpant'],
  [/\b(inner|under)[\s-]+(wear|ware|garments?)\b/g, 'innerwear'],
  [/\bsports?[\s-]+wear\b/g, 'sportswear'],
  [/\bhalf[\s-]+pants?\b/g, 'short'],
  [/\bhand[\s-]+kerchiefs?\b/g, 'handkerchief'],
];

export function words(text: string): string[] {
  let t = text.toLowerCase().replace(/[’']/g, '');
  for (const [from, to] of JOIN) t = t.replace(from, to);
  return t
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((w) => CANON.get(w) ?? w);
}

/** True when a and b differ by at most `max` single-letter edits (a swap of neighbours counts as one). */
export function near(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length] <= max;
}

/** Every word typed must match something in the product text. */
export function matches(query: string, haystack: string): boolean {
  const hay = words(haystack);
  return words(query).every((q) =>
    hay.some((h) => h === q || (q.length >= 2 && h.startsWith(q)) || (q.length >= 5 && near(q, h, q.length >= 8 ? 2 : 1))),
  );
}
