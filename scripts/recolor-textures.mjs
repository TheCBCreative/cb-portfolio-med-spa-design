#!/usr/bin/env node
/* Makes the recoloured textures from photographed ones: the same surface, in another palette color.
   Usage: node scripts/recolor-textures.mjs   (rewrites the files listed in RECIPES)
   Each pixel keeps its light-and-shadow relative to the texture's average, applied to the target
   color, so the plaster or clay relief survives and the overall color is the palette's. */
import sharp from 'sharp';

const DIR = 'public/images/textures';
const PINE = [0x2f, 0x4a, 0x3c];
const STONE = [0xe5, 0xe1, 0xd9];
/* strength: how much of the source's relief to apply (1 = as photographed). The sources are pale, so
   their relief is faint; on a dark color it needs amplifying to show at all. */
const RECIPES = [
  { from: 'slate-plaster', to: 'pine-plaster', color: PINE, strength: 4 },
  { from: 'slate-clay', to: 'pine-clay', color: PINE, strength: 3 },
  { from: 'slate-clay', to: 'stone-clay', color: STONE, strength: 0.9 },
];

for (const { from, to, color, strength } of RECIPES) {
  for (const size of ['desktop', 'mobile']) {
    const { data, info } = await sharp(`${DIR}/${from}-${size}.webp`)
      .greyscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    let sum = 0;
    for (const v of data) sum += v;
    const mean = sum / data.length;
    const out = Buffer.alloc(info.width * info.height * 3);
    for (let i = 0; i < data.length; i++) {
      const relief = 1 + strength * (data[i] / mean - 1);
      for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.max(0, Math.min(255, Math.round(color[c] * relief)));
    }
    await sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } })
      .webp({ quality: 80 })
      .toFile(`${DIR}/${to}-${size}.webp`);
    console.log(`${DIR}/${to}-${size}.webp`);
  }
}
