// Makes the link-preview picture and the icons, also at the old site's logo addresses, which Google and WhatsApp still ask for. Run once after the logo or hero photo changes.
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const svg = (f) => readFileSync(new URL(`../public/brand/${f}.svg`, import.meta.url));
const photo = await sharp('public/photos/tshirts-1024.webp').resize(560, 630, { position: 'bottom' }).toBuffer();
const logo = await sharp(svg('stacked-white'), { density: 400 }).resize({ width: 420 }).toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#14264a' } })
  .composite([{ input: photo, left: 640, top: 0 }, { input: logo, left: 110, top: 150 }])
  .jpeg({ quality: 82 })
  .toFile('public/og.jpg');
await sharp(svg('profile-picture')).resize(180).png().toFile('public/apple-touch-icon.png');
const square = (size) => sharp(svg('profile-picture'), { density: 300 }).resize(size);
await square(512).png().toFile('public/icon-512.png');
await square(192).png().toFile('public/icon-192.png');
await square(512).webp({ quality: 90 }).toFile('public/assets/images/final_logo.webp');
await square(512).webp({ quality: 90 }).toFile('public/assets/images/logo.webp');
await square(512).png().toFile('public/assets/images/new_logo.png');

// favicon.ico: a 48 px PNG inside the ICO wrapper
const png = await square(48).png().toBuffer();
const head = Buffer.alloc(22);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(1, 4);
head.set([48, 48, 0, 0, 1, 0, 32, 0], 6);
head.writeUInt32LE(png.length, 14);
head.writeUInt32LE(22, 18);
writeFileSync('public/favicon.ico', Buffer.concat([head, png]));
