import { describe, expect, it } from 'vitest';
import { tileLooks, ANCHOR_POOL, type TileInput } from '../../src/lib/design/tile-looks';
import { THEMES, type ThemeName } from '../../src/lib/design/background-themes';

/* The grid recipe's promises: no two touching cards share a look, photo cards never touch,
   pinned looks win when they can, and an `avoid` list is honored. */

type Photo = { src: string };

const tiles = (n: number, withPhotos = true): TileInput<Photo>[] =>
  Array.from({ length: n }, (_, i) => ({
    solid: 'stone-solid' as ThemeName,
    texture: (i % 2 ? 'sage-satin' : 'stone-satin') as ThemeName,
    photo: withPhotos ? { src: `/images/p${i}.webp` } : undefined,
    photoKey: `/images/p${i}.webp`,
  }));

/* Desktop grid neighbors: the card to the left and the card directly above. */
function neighbors(i: number, cols: number): number[] {
  const out: number[] = [];
  if (i % cols !== 0) out.push(i - 1);
  if (i - cols >= 0) out.push(i - cols);
  return out;
}

describe('tileLooks', () => {
  for (const [n, cols] of [
    [8, 4],
    [9, 3],
    [12, 4],
    [6, 3],
  ] as const) {
    it(`gives touching cards different looks (${n} cards, ${cols} columns)`, () => {
      const looks = tileLooks(tiles(n), cols);
      expect(looks).toHaveLength(n);
      for (let i = 0; i < n; i++) {
        for (const j of neighbors(i, cols)) {
          if (looks[i].photo || looks[j].photo) continue;
          expect(looks[i].theme, `cards ${j} and ${i}`).not.toBe(looks[j].theme);
        }
      }
    });

    it(`never puts two photo cards side by side (${n} cards, ${cols} columns)`, () => {
      const looks = tileLooks(tiles(n), cols);
      for (let i = 0; i < n; i++) {
        for (const j of neighbors(i, cols)) {
          expect(Boolean(looks[i].photo && looks[j].photo), `cards ${j} and ${i}`).toBe(false);
        }
      }
    });
  }

  it('never reuses the same photo on one grid', () => {
    const same = tiles(8).map((t) => ({ ...t, photoKey: '/images/same.webp' }));
    const photos = tileLooks(same, 4).filter((l) => l.photo);
    expect(photos.length).toBeLessThanOrEqual(1);
  });

  it('honors a pinned look when nothing next to it already uses it', () => {
    const input = tiles(4, false);
    input[0] = { ...input[0], pin: 'forest-mist' };
    expect(tileLooks(input, 4)[0].theme).toBe('forest-mist');
  });

  it('never uses a look from the avoid list', () => {
    const looks = tileLooks(tiles(12, false), 4, ['sage-satin', 'stone-plaster']);
    for (const l of looks) expect(['sage-satin', 'stone-plaster']).not.toContain(l.theme);
  });

  it('only draws from themes that exist', () => {
    for (const l of tileLooks(tiles(12, false), 4)) expect(THEMES).toHaveProperty(l.theme);
    for (const t of ANCHOR_POOL) expect(THEMES).toHaveProperty(t);
  });
});
