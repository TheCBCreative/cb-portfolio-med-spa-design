/* WCAG 2.x contrast math: relative luminance, contrast ratio and the AA level a ratio earns. */

export type Rgb = readonly [number, number, number];
export type WcagLevel = 'AA' | 'AA-large' | 'fail';

export function hexToRgb(hex: string): Rgb {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error(`Not a hex color: ${hex}`);
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as unknown as Rgb;
}

/* One sRGB channel (0–255) to linear light. */
const linear = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

export function relativeLuminance([r, g, b]: Rgb): number {
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/* Ratio of two luminances, lighter over darker, from 1 to 21. */
export function contrastRatio(l1: number, l2: number): number {
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function hexContrast(a: string, b: string): number {
  return contrastRatio(relativeLuminance(hexToRgb(a)), relativeLuminance(hexToRgb(b)));
}

/* AA: 4.5 for body text, 3 for large text (24px, or 18.66px bold). Never rounded up. */
export function wcagLevel(ratio: number): WcagLevel {
  return ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA-large' : 'fail';
}

/* Shown to two decimals, truncated, so a ratio just under a threshold never displays as passing. */
export function formatRatio(ratio: number): string {
  return `${(Math.floor(ratio * 100) / 100).toFixed(2)}:1`;
}

/* Nearest-rank percentile (0–1) of an ascending list. */
export function percentile(sorted: readonly number[], p: number): number {
  if (!sorted.length) throw new Error('percentile of an empty list');
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
}
