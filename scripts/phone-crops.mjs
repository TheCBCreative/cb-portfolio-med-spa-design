#!/usr/bin/env node
/* Cuts a portrait phone crop of each home hero slide, centred on the slide's `focus`, and saves it
   beside the original as <name>-phone.webp. Phones download this instead of the full wide photo,
   most of which they would crop away. Run after adding a slide or changing a focus:
     npm run images:phone-crops */
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const ASPECT = 0.6; // portrait, a little wider than a phone hero (about 0.46) to leave room for its slow pan
const home = JSON.parse(await readFile('src/content/pages/home.json', 'utf8'));

for (const slide of home.hero.slides) {
  if (!slide.src) continue;
  const input = slide.src.replace(/^\/images\//, 'src/assets/images/');
  const output = input.replace(/\.webp$/, '-phone.webp');
  const { width, height } = await sharp(input).metadata();
  const cropWidth = Math.min(width, Math.round(height * ASPECT));
  const centre = (width * (slide.focus ?? 50)) / 100;
  const left = Math.round(Math.min(Math.max(centre - cropWidth / 2, 0), width - cropWidth));
  await sharp(input).extract({ left, top: 0, width: cropWidth, height }).webp({ quality: 90 }).toFile(output);
  console.log(`${output}  ${cropWidth}×${height}, centred at ${slide.focus ?? 50}%`);
}
