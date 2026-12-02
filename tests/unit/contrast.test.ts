import { describe, expect, it } from 'vitest';
import {
  formatRatio,
  hexContrast,
  hexToRgb,
  percentile,
  relativeLuminance,
  wcagLevel,
} from '../../src/lib/design/contrast';
import { parseDesignSystem } from '../../src/lib/design/design-tokens';
import { brightnessOf, parseVeil } from '../../src/lib/design/theme-contrast';

/* The style guide's contrast badges come from this math, so pin it to known WCAG pairs. */

describe('contrast math', () => {
  it('reads 3- and 6-digit hex', () => {
    expect(hexToRgb('#fff')).toEqual([255, 255, 255]);
    expect(hexToRgb('#2F4A3C')).toEqual([47, 74, 60]);
    expect(() => hexToRgb('pine')).toThrow();
  });

  it('gives black and white their known luminances', () => {
    expect(relativeLuminance([0, 0, 0])).toBe(0);
    expect(relativeLuminance([255, 255, 255])).toBe(1);
  });

  it('matches known ratios', () => {
    expect(hexContrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(hexContrast('#ffffff', '#000000')).toBeCloseTo(21, 5);
    expect(hexContrast('#2f4a3c', '#2f4a3c')).toBe(1);
    expect(hexContrast('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
    expect(hexContrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
    expect(hexContrast('#ff0000', '#ffffff')).toBeCloseTo(4.0, 2);
  });

  it('grades ratios without rounding up', () => {
    expect(wcagLevel(21)).toBe('AA');
    expect(wcagLevel(4.5)).toBe('AA');
    expect(wcagLevel(4.499)).toBe('AA-large');
    expect(wcagLevel(3)).toBe('AA-large');
    expect(wcagLevel(2.999)).toBe('fail');
    expect(formatRatio(4.499)).toBe('4.49:1');
    expect(formatRatio(21)).toBe('21.00:1');
  });

  it('takes nearest-rank percentiles', () => {
    const xs = Array.from({ length: 10 }, (_, i) => i);
    expect(percentile(xs, 0.1)).toBe(1);
    expect(percentile(xs, 0.9)).toBe(9);
    expect(percentile([5], 0.9)).toBe(5);
  });
});

describe('theme looks', () => {
  const ds = parseDesignSystem(':root {\n  --cream: #f4f2ee;\n  --bg: var(--cream);\n}');

  it('reads brightness filters and refuses ones it cannot measure', () => {
    expect(brightnessOf(undefined)).toBe(1);
    expect(brightnessOf('brightness(0.42)')).toBe(0.42);
    expect(() => brightnessOf('blur(2px)')).toThrow();
  });

  it('resolves a veil to its color and opacity', () => {
    expect(parseVeil(ds, 'color-mix(in srgb, var(--bg) 40%, transparent)')).toEqual({
      rgb: [0xf4, 0xf2, 0xee],
      alpha: 0.4,
    });
    expect(parseVeil(ds, undefined)).toBeUndefined();
    expect(() => parseVeil(ds, 'rgba(0, 0, 0, 0.4)')).toThrow();
  });
});
