// The enquiry list: kept in this browser only, then sent as one WhatsApp message.

export interface Line {
  slug: string;
  name: string;
  colour: string;
  size: string;
  packs: number;
  pack: number | null;
}

const KEY = 'ariyaarth-enquiry-list';

export function read(): Line[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((l) => l && typeof l.slug === 'string' && l.packs > 0) : [];
  } catch {
    return [];
  }
}

export function write(lines: Line[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    /* private browsing: the list lasts until the page closes */
  }
  document.dispatchEvent(new CustomEvent('list-change', { detail: lines }));
}

const same = (a: Line, b: Line) => a.slug === b.slug && a.colour === b.colour && a.size === b.size;

export function add(lines: Line[], line: Line): Line[] {
  const i = lines.findIndex((l) => same(l, line));
  return i < 0 ? [...lines, line] : lines.map((l, n) => (n === i ? { ...l, packs: l.packs + line.packs } : l));
}

export function describe(l: Line): string {
  return [l.colour, l.size && (/^(mixed|free)/i.test(l.size) ? l.size.toLowerCase() : `size ${l.size}`)].filter(Boolean).join(', ') || 'Any colour and size';
}

export function amount(l: Line): string {
  const packs = `${l.packs} ${l.packs === 1 ? 'pack' : 'packs'}`;
  return l.pack ? `${packs} (${l.packs * l.pack} pieces)` : packs;
}

export function message(lines: Line[], who: { shop?: string; town?: string; note?: string } = {}): string {
  const out = ['Hello AriyaArth, please send me prices for:', ''];
  lines.forEach((l, i) => out.push(`${i + 1}. ${l.name}`, `   ${describe(l)}`, `   ${amount(l)}`));
  const extra = [
    who.shop?.trim() && `Shop: ${who.shop.trim()}`,
    who.town?.trim() && `Town: ${who.town.trim()}`,
    who.note?.trim() && `Note: ${who.note.trim()}`,
  ].filter(Boolean) as string[];
  if (extra.length) out.push('', ...extra);
  return out.join('\n');
}
