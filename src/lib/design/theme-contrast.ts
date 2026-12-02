/* Contrast of a theme's text on its card, at build time. Solid themes compare two token colors.
   Texture themes are measured from the image's own pixels after the card's brightness filter and
   color veil, against the worst-case background: the 90th-percentile luminance under light text,
   the 10th under dark text (light text is the case tests/e2e/helpers.ts checks with p90). */
import sharp from 'sharp';
import { join } from 'node:path';
import { THEMES, tileSurface, type ThemeName } from './background-themes';
import { contrastRatio, hexContrast, hexToRgb, percentile, relativeLuminance, type Rgb } from './contrast';
import { resolveColor, type DesignSystem } from './design-tokens';

export interface Veil {
  rgb: Rgb;
  alpha: number;
}

/* "brightness(0.42)" → 0.42. Any other filter throws, so an unmeasured look can't pass silently. */
export function brightnessOf(filter: string | undefined): number {
  if (!filter || filter === 'none') return 1;
  const m = /^brightness\(\s*([\d.]+)\s*\)$/.exec(filter.trim());
  if (!m) throw new Error(`Can't measure the filter "${filter}"`);
  return parseFloat(m[1]);
}

/* "color-mix(in srgb, var(--bg) 40%, transparent)" → the --bg color at 40% opacity. */
export function parseVeil(ds: DesignSystem, veil: string | undefined): Veil | undefined {
  if (!veil) return undefined;
  const m = /^color-mix\(in srgb,\s*var\((--[\w-]+)\)\s+([\d.]+)%,\s*transparent\)$/.exec(veil.trim());
  if (!m) throw new Error(`Can't measure the veil "${veil}"`);
  return { rgb: hexToRgb(resolveColor(ds, m[1])), alpha: parseFloat(m[2]) / 100 };
}

/* Luminance of every pixel after the filter and veil, ascending. Sized near a card's width. */
async function luminances(file: string, brightness: number, veil?: Veil): Promise<number[]> {
  const { data, info } = await sharp(file)
    .resize({ width: 480, withoutEnlargement: true })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const out: number[] = [];
  for (let i = 0; i < data.length; i += info.channels) {
    const px = [0, 1, 2].map((c) => {
      const v = Math.min(255, data[i + c] * brightness);
      return veil ? v * (1 - veil.alpha) + veil.rgb[c] * veil.alpha : v;
    }) as unknown as Rgb;
    out.push(relativeLuminance(px));
  }
  return out.sort((a, b) => a - b);
}

/* The lower of the desktop and mobile textures' ratios, since a card shows either. */
async function textureContrast(opts: {
  images: string[];
  text: string;
  /* Light text on a dark look (the theme's onDark). */
  light: boolean;
  brightness: number;
  veil?: Veil;
}): Promise<number> {
  const textLum = relativeLuminance(hexToRgb(opts.text));
  const ratios = await Promise.all(
    opts.images.map(async (src) => {
      const lums = await luminances(join(process.cwd(), 'public', src), opts.brightness, opts.veil);
      // Light text fails on the brightest patches, dark text on the darkest.
      const bg = percentile(lums, opts.light ? 0.9 : 0.1);
      return contrastRatio(textLum, bg);
    }),
  );
  return Math.min(...ratios);
}

export interface ThemeContrast {
  /* The ink token the card's text uses. */
  ink: '--text' | '--text-inverse';
  ratio: number;
}

export async function themeContrast(ds: DesignSystem, name: ThemeName): Promise<ThemeContrast> {
  const def = THEMES[name];
  const surface = tileSurface(def);
  const ink = surface.onDark ? '--text-inverse' : '--text';
  const text = resolveColor(ds, ink);
  if (def.background.kind === 'solid') {
    const fill = ds.fills[def.background.class];
    if (!fill) throw new Error(`design-system.css has no .${def.background.class} fill`);
    return { ink, ratio: hexContrast(text, resolveColor(ds, fill)) };
  }
  const ratio = await textureContrast({
    images: [def.background.desktop, def.background.mobile],
    text,
    light: surface.onDark,
    brightness: brightnessOf(surface.filter),
    veil: parseVeil(ds, surface.veil),
  });
  return { ink, ratio };
}
