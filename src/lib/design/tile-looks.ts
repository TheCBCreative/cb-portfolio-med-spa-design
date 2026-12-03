import type { ThemeName } from './background-themes';

/* The recipe. */
const SOFT_POOL: ThemeName[] = ['sage-satin', 'stone-plaster', 'stone-clay', 'stone-satin'];
export const ANCHOR_POOL: ThemeName[] = [
  'forest-mist',
  'pine-satin',
  'slate-clay',
  'pine-plaster',
  'slate-plaster',
  'walnut-plaster',
  'pine-clay',
];
const RARE_POOL: ThemeName[] = ['cream-marble'];
/* One non-photo card in this many takes a rare look. */
const RARE_EVERY = 16;
const PATTERN = ['accent', 'soft', 'anchor', 'accent', 'soft'] as const;

/* Tile grids are three across; exactly four tiles sit in one row of four instead of 3 + 1. */
export const gridColumns = (count: number) => (count === 4 ? 4 : 3);

export interface TileInput<P> {
  /* The service's flat color. */
  solid: ThemeName;
  /* The service's accent texture, if it has one. */
  texture?: ThemeName;

  pin?: ThemeName;
  /* The tile's photo. */
  photo?: P;
  /* Identifies the photo, so the same image is never a photo card twice on one grid. */
  photoKey?: string;
}

/* A stable number for a grid, from what its tiles are. */
function gridSeed<P>(tiles: TileInput<P>[]): number {
  const key = tiles.map((t) => t.photoKey ?? t.texture ?? t.solid).join('|');
  // FNV-1a: small differences between grids spread across the whole range.
  let hash = 2166136261;
  for (const ch of key) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619) >>> 0;
  return hash;
}

export interface TileLook<P> {
  theme: ThemeName;
  /* Set when this card is a photo card. */
  photo?: P;
}

/**
 * @param tiles one entry per tile, in grid order
 * @param cols  columns the grid shows at desktop width; a short last row is centered, as in the CSS
 * @param avoid looks not to use on this grid, e.g. the texture of the band above
 */
export function tileLooks<P>(tiles: TileInput<P>[], cols: number, avoid: ThemeName[] = []): TileLook<P>[] {
  const n = tiles.length;
  const rows = Math.ceil(n / cols);
  // Position in half-columns, so a centered short row sits between the tiles above it.
  const x: number[] = [];
  const row: number[] = [];
  for (let r = 0; r < rows; r++) {
    const inRow = Math.min(cols, n - r * cols);
    for (let c = 0; c < inRow; c++) {
      x.push(cols - inRow + 2 * c);
      row.push(r);
    }
  }
  const stackRule = n <= 6;
  const isPhoto: boolean[] = new Array(n).fill(false);
  const usedPhotos = new Set<string>();
  const keyOf = (i: number) => tiles[i].photoKey ?? `#${i}`;
  if (cols === 2) {
    // A two-wide grid is a plain checkerboard that starts with a photo (photo, texture / texture, photo).
    tiles.forEach((tile, i) => {
      if ((Math.floor(i / 2) + (i % 2)) % 2 === 0 && tile.photo !== undefined && !usedPhotos.has(keyOf(i))) {
        isPhoto[i] = true;
        usedPhotos.add(keyOf(i));
      }
    });
  }
  const photoAt: number[] = [];
  for (let i = 1; cols !== 2 && i < n; i++) {
    if (tiles[i].photo === undefined || usedPhotos.has(keyOf(i))) continue;
    const touches = photoAt.some((j) => {
      const d = i - j;
      const desktopNear = (row[j] === row[i] && d === 1) || (row[j] === row[i] - 1 && Math.abs(x[j] - x[i]) <= 1);
      return desktopNear || d === 1 || (stackRule && d === 2);
    });
    const stripe =
      photoAt.length >= 2 && (i - photoAt[photoAt.length - 1]) % 2 === 0 && (i - photoAt[photoAt.length - 2]) % 2 === 0;
    if (touches || stripe) continue;
    isPhoto[i] = true;
    usedPhotos.add(keyOf(i));
    photoAt.push(i);
  }

  const looks: TileLook<P>[] = [];
  const heavy = new Set<ThemeName>(ANCHOR_POOL);
  const ok = (l: ThemeName) => !avoid.includes(l);
  // Each grid starts at its own point in the pools, so the whole set appears across the site. (Every
  // grid starting at the front only ever reached the first one or two looks in each pool.) The
  // starting point comes from the grid's own tiles, so it is the same on every build.
  const seed = gridSeed(tiles);
  const used = { accent: 0, soft: seed % SOFT_POOL.length, anchor: (seed >>> 8) % ANCHOR_POOL.length, rare: 0 };
  let slot = 0;
  tiles.forEach((tile, i) => {
    if (isPhoto[i]) {
      looks.push({ theme: tile.solid, photo: tile.photo });
      return;
    }
    // Never the same look as a card next to it (left, above, or diagonally above).
    const touching = new Set<ThemeName>();
    let heavyNear = false;
    for (let j = 0; j < i; j++) {
      const near = i - j <= 2 || (row[j] === row[i] - 1 && Math.abs(x[j] - x[i]) <= 2);
      if (near && !isPhoto[j]) {
        touching.add(looks[j].theme);
        if (heavy.has(looks[j].theme)) heavyNear = true;
      }
    }
    const pinned = tile.pin && ok(tile.pin) && !touching.has(tile.pin) ? tile.pin : undefined;
    if (pinned) {
      slot++;
      looks.push({ theme: pinned });
      return;
    }
    const n = slot++;
    const want = n % RARE_EVERY === RARE_EVERY - 3 ? 'rare' : PATTERN[n % PATTERN.length];
    const accent = tile.texture && ok(tile.texture) ? tile.texture : undefined;
    const pools: Record<string, ThemeName[]> = {
      accent: accent ? [accent] : [],
      soft: SOFT_POOL.filter(ok),
      rare: RARE_POOL.filter(ok),
      anchor: (accent && heavy.has(accent)) || heavyNear ? [] : ANCHOR_POOL.filter(ok),
    };
    const order = [want, 'accent', 'soft'].filter((k, idx, all) => all.indexOf(k) === idx);
    let theme: ThemeName | undefined;
    for (const kind of order) {
      const pool = pools[kind];
      for (let s = 0; s < pool.length && !theme; s++) {
        const cand = pool[(used[kind as keyof typeof used] + s) % pool.length];
        if (!touching.has(cand)) theme = cand;
      }
      if (theme) {
        used[kind as keyof typeof used]++;
        break;
      }
    }
    looks.push({ theme: theme ?? (ok(tile.solid) ? tile.solid : 'cream-marble') });
  });
  return looks;
}
