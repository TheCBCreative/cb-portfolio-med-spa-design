/* Reads the design tokens straight out of design-system.css, so the style guide can't drift from it. */
import designSystemCss from '../../styles/design-system.css?raw';

export interface Token {
  name: string;
  value: string;
  /* The comment on the same line, if any. */
  note?: string;
  /* The phone override (max-width: 767px), if any. */
  phone?: string;
}

export interface DesignSystem {
  /* Every custom property in :root, in source order. */
  tokens: Token[];
  /* Solid theme fill classes and the palette token each paints, e.g. bg-stone → --stone. */
  fills: Record<string, string>;
}

const DECLARATION_OR_COMMENT = /\/\*([\s\S]*?)\*\/|(--[\w-]+)\s*:\s*([^;]+);/g;
const HEX = /^#[0-9a-f]{3,6}$/i;
const VAR = /^var\((--[\w-]+)\)$/;
/* A role that is a palette color at part strength: color-mix(in srgb, var(--charcoal) 17%, transparent). */
const TINT = /^color-mix\(in srgb, var\((--[\w-]+)\) (\d+)%, transparent\)$/;

function parseBlock(body: string): Token[] {
  const tokens: Token[] = [];
  let lastEnd = -1;
  for (const m of body.matchAll(DECLARATION_OR_COMMENT)) {
    if (m[2]) {
      tokens.push({ name: m[2], value: m[3].replace(/\s+/g, ' ').trim() });
      lastEnd = m.index + m[0].length;
    } else if (lastEnd >= 0 && !body.slice(lastEnd, m.index).includes('\n')) {
      // A comment on the same line as a declaration is that token's note.
      tokens[tokens.length - 1].note = m[1].trim();
    }
  }
  return tokens;
}

export function parseDesignSystem(css: string): DesignSystem {
  const root = /(?:^|\n):root\s*\{([^}]*)\}/.exec(css);
  if (!root) throw new Error('design-system.css has no top-level :root block');
  const tokens = parseBlock(root[1]);
  const phone = /@media\s*\(max-width:\s*767px\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(css);
  for (const override of phone ? parseBlock(phone[1]) : []) {
    const token = tokens.find((t) => t.name === override.name);
    if (token) token.phone = override.value;
  }
  const fills = Object.fromEntries(
    [...css.matchAll(/\.(bg-[\w-]+)\s*\{\s*background-color:\s*var\((--[\w-]+)\);?\s*\}/g)].map((m) => [m[1], m[2]]),
  );
  return { tokens, fills };
}

export function token(ds: DesignSystem, name: string): Token {
  const found = ds.tokens.find((t) => t.name === name);
  if (!found) throw new Error(`design-system.css has no ${name}`);
  return found;
}

export const tokensStartingWith = (ds: DesignSystem, prefix: string) =>
  ds.tokens.filter((t) => t.name.startsWith(prefix));

/* Raw named colors: every token whose value is a hex literal. */
export const palette = (ds: DesignSystem) => ds.tokens.filter((t) => HEX.test(t.value));

/* Roles: tokens that point straight at a palette color, or at one as a tint (with its strength),
   and the token they point to. */
export function roles(ds: DesignSystem): (Token & { points: string; tint?: number })[] {
  const names = new Set(palette(ds).map((t) => t.name));
  return ds.tokens.flatMap((t) => {
    const direct = VAR.exec(t.value)?.[1];
    if (direct && names.has(direct)) return [{ ...t, points: direct }];
    const tint = TINT.exec(t.value);
    return tint && names.has(tint[1]) ? [{ ...t, points: tint[1], tint: Number(tint[2]) }] : [];
  });
}

/* Follows var() references down to a hex value. */
export function resolveColor(ds: DesignSystem, name: string): string {
  const { value } = token(ds, name);
  if (HEX.test(value)) return value;
  // A tint resolves to the color it is a tint of.
  const next = VAR.exec(value)?.[1] ?? TINT.exec(value)?.[1];
  if (!next) throw new Error(`${name} is not a plain color (${value})`);
  return resolveColor(ds, next);
}

/* "clamp(3.75rem, 7vw, 6.25rem)" → "60 → 100px"; "1rem" → "16px"; "18px" stays. */
export function sizeRange(value: string): string {
  const px = (len: string) => {
    const n = parseFloat(len);
    return len.endsWith('rem') ? Math.round(n * 16 * 100) / 100 : n;
  };
  const clamp = /^clamp\(\s*([\d.]+(?:rem|px))\s*,.*,\s*([\d.]+(?:rem|px))\s*\)$/.exec(value);
  if (clamp) return `${px(clamp[1])} → ${px(clamp[2])}px`;
  return /^[\d.]+(?:rem|px)$/.test(value) ? `${px(value)}px` : value;
}

export const designSystem = parseDesignSystem(designSystemCss);
