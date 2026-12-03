import { describe, expect, it } from 'vitest';
import {
  designSystem,
  palette,
  parseDesignSystem,
  resolveColor,
  roles,
  sizeRange,
  tokensStartingWith,
} from '../../src/lib/design/design-tokens';

/* The style guide is generated from design-system.css; these pin the parser it relies on. */

const css = `
:root {
  /* Palette */
  --cream: #f4f2ee; /* page */
  --pine: #2f4a3c;
  /* Roles */
  --bg: var(--cream);
  --accent: var(--pine);
  --text-on-accent: var(--bg);
  --shadow:
    0 1px 2px red,
    0 2px 4px blue;
  --type-body: 1rem; /* 16 */
}
@media (max-width: 767px) {
  :root {
    --type-body: 1.125rem;
  }
}
.bg-pine {
  background-color: var(--pine);
}
`;

describe('parseDesignSystem', () => {
  const ds = parseDesignSystem(css);

  it('reads tokens in order, with same-line notes and phone overrides', () => {
    expect(ds.tokens.map((t) => t.name)).toEqual([
      '--cream',
      '--pine',
      '--bg',
      '--accent',
      '--text-on-accent',
      '--shadow',
      '--type-body',
    ]);
    expect(ds.tokens[0].note).toBe('page');
    expect(ds.tokens[1].note).toBeUndefined();
    expect(ds.tokens[5].value).toBe('0 1px 2px red, 0 2px 4px blue');
    expect(ds.tokens[6]).toMatchObject({ value: '1rem', note: '16', phone: '1.125rem' });
  });

  it('splits palette from roles and resolves chains to hex', () => {
    expect(palette(ds).map((t) => t.name)).toEqual(['--cream', '--pine']);
    expect(roles(ds).map((t) => [t.name, t.points])).toEqual([
      ['--bg', '--cream'],
      ['--accent', '--pine'],
    ]);
    expect(resolveColor(ds, '--text-on-accent')).toBe('#f4f2ee');
    expect(() => resolveColor(ds, '--shadow')).toThrow();
  });

  it('reads the solid fill classes', () => {
    expect(ds.fills).toEqual({ 'bg-pine': '--pine' });
  });
});

describe('the real design system', () => {
  it('has a seven-color palette, a 10-step type scale, and every role resolves', () => {
    expect(palette(designSystem)).toHaveLength(7);
    // The border is charcoal as a tint, not a color of its own.
    expect(roles(designSystem).find((r) => r.name === '--border')).toMatchObject({ points: '--charcoal', tint: 17 });
    expect(tokensStartingWith(designSystem, '--type-')).toHaveLength(10);
    for (const role of roles(designSystem)) expect(resolveColor(designSystem, role.name)).toMatch(/^#/);
  });
});

describe('sizeRange', () => {
  it('describes fluid and fixed sizes in px', () => {
    expect(sizeRange('clamp(3.75rem, 7vw, 6.25rem)')).toBe('60 → 100px');
    expect(sizeRange('clamp(1.75rem, 1.4rem + 0.9vw, 2.125rem)')).toBe('28 → 34px');
    expect(sizeRange('1.0625rem')).toBe('17px');
    expect(sizeRange('18px')).toBe('18px');
  });
});
