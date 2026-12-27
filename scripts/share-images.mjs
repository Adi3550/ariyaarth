// Makes the link-preview picture and the phone home-screen icon. Run once after the logo or hero photo changes.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const svg = (f) => readFileSync(new URL(`../public/brand/${f}.svg`, import.meta.url));
const photo = await sharp('public/photos/tshirts-1024.webp').resize(560, 630, { position: 'bottom' }).toBuffer();
const logo = await sharp(svg('stacked-white'), { density: 400 }).resize({ width: 420 }).toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#14264a' } })
  .composite([{ input: photo, left: 640, top: 0 }, { input: logo, left: 110, top: 150 }])
  .jpeg({ quality: 82 })
  .toFile('public/og.jpg');
await sharp(svg('profile-picture')).resize(180).png().toFile('public/apple-touch-icon.png');
