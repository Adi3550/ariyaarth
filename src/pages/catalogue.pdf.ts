// The PDF catalogue, built from the same product data as the pages.
import { readFile } from 'node:fs/promises';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb } from 'pdf-lib';
import sharp from 'sharp';
import { LIVE, categories, fullAddress, site } from '../data/site';
import { getProducts, stockLabel } from '../lib/catalogue';

const navy = rgb(0.078, 0.149, 0.29);
const soft = rgb(0.231, 0.286, 0.388);
const pale = rgb(0.914, 0.929, 0.949);
const white = rgb(1, 1, 1);
const [W, H, M] = [595, 842, 40];

const photo = async (src: string) => {
  const raw = src.startsWith('/') ? await readFile(`public${src}`) : Buffer.from(await (await fetch(src)).arrayBuffer());
  return sharp(raw).resize(420, 420, { fit: 'cover' }).jpeg({ quality: 72 }).toBuffer();
};

export async function GET() {
  const products = await getProducts();
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle('AriyaArth wholesale catalogue');
  const head = await pdf.embedFont(await readFile('src/assets/Archivo-Heading.ttf'), { subset: true });
  const body = await pdf.embedFont(await readFile('src/assets/PublicSans-Regular.ttf'), { subset: true });
  const logo = await pdf.embedPng(await sharp('public/brand/horizontal-white.svg', { density: 300 }).resize({ width: 900 }).png().toBuffer());

  const wrap = (text: string, font: typeof body, size: number, width: number) => {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && font.widthOfTextAtSize(next, size) > width) { lines.push(line); line = word; } else line = next;
    }
    return line ? [...lines, line] : lines;
  };

  const cover = pdf.addPage([W, H]);
  cover.drawRectangle({ x: 0, y: 0, width: W, height: H, color: navy });
  cover.drawImage(logo, { x: M, y: H - 130, width: 260, height: (260 * logo.height) / logo.width });
  cover.drawText('Wholesale catalogue', { x: M, y: 470, size: 40, font: head, color: white });
  const made = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date());
  cover.drawText(LIVE ? made : `${made}. Test version with sample products.`, { x: M, y: 440, size: 14, font: body, color: white });
  [`WhatsApp and calls: ${site.phones.map((p) => p.text).join(' or ')}`, site.email, ...wrap(fullAddress, body, 12, W - 2 * M)]
    .reverse()
    .forEach((t, i) => cover.drawText(t, { x: M, y: 50 + i * 18, size: 12, font: body, color: white }));

  const cw = (W - 2 * M - 24) / 2;
  const ch = 350;
  let page = cover;
  let slot = 4;
  for (const cat of categories) {
    for (const p of products.filter((x) => x.category === cat.slug)) {
      if (slot === 4) {
        page = pdf.addPage([W, H]);
        slot = 0;
        page.drawText('Ask for prices on WhatsApp: ' + site.phones[0].text, { x: M, y: 30, size: 10, font: body, color: soft });
      }
      const x = M + (slot % 2) * (cw + 24);
      const top = H - M - Math.floor(slot / 2) * (ch + 34);
      const ph = 200;
      if (p.photos[0]) {
        const im = await pdf.embedJpg(await photo(p.photos[0].src));
        page.drawImage(im, { x, y: top - ph, width: ph, height: ph });
      } else {
        page.drawRectangle({ x, y: top - ph, width: ph, height: ph, color: pale });
        page.drawText('Photo coming soon', { x: x + ph / 2 - 48, y: top - ph / 2, size: 11, font: body, color: soft });
      }
      let y = top - ph - 22;
      for (const t of wrap(p.name, head, 14, cw).slice(0, 2)) { page.drawText(t, { x, y, size: 14, font: head, color: navy }); y -= 17; }
      const facts = [
        [cat.name, p.brand, p.gender].filter(Boolean).join(', '),
        p.colours.length && `Colours: ${p.colours.join(', ')}`,
        p.sizes.length && `Sizes: ${p.sizes.join(', ')}`,
        [p.pack_quantity && `Pack of ${p.pack_quantity}`, p.minimum_order && `minimum ${p.minimum_order}`].filter(Boolean).join(', '),
        stockLabel[p.stock],
      ].filter(Boolean) as string[];
      for (const t of facts.flatMap((f) => wrap(f, body, 10.5, cw)).slice(0, 7)) { page.drawText(t, { x, y, size: 10.5, font: body, color: soft }); y -= 14.5; }
      slot++;
    }
  }
  return new Response(await pdf.save() as BodyInit, { headers: { 'Content-Type': 'application/pdf' } });
}
