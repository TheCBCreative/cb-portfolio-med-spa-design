import { describe, expect, it } from 'vitest';
import { emphasize } from '../../src/lib/text/emphasis';
import { slugify } from '../../src/lib/text/slug';
import { getReadingTime } from '../../src/lib/text/reading-time';
import { docTitle, metaDescription, concernPath, treatmentPath } from '../../src/lib/services/service-pages';

describe('emphasize', () => {
  it('turns *asterisks* into <em>', () => {
    expect(emphasize('Care for every *season of skin.*')).toBe('Care for every <em>season of skin.</em>');
  });

  it('escapes HTML before adding emphasis, so copy can never inject markup', () => {
    expect(emphasize('<script>x</script> & *y*')).toBe('&lt;script&gt;x&lt;/script&gt; &amp; <em>y</em>');
  });

  it('handles more than one emphasized run', () => {
    expect(emphasize('*a* and *b*')).toBe('<em>a</em> and <em>b</em>');
  });
});

describe('slugify', () => {
  it('lowercases, hyphenates and trims', () => {
    expect(slugify('  Peels, Lasers & Microneedling ')).toBe('peels-lasers-microneedling');
  });

  it('strips accents and trademark marks', () => {
    expect(slugify('Crème Facial®')).toBe('creme-facial');
  });
});

describe('getReadingTime', () => {
  it('is at least one minute', () => {
    expect(getReadingTime(undefined)).toBe(1);
    expect(getReadingTime('<p>Short.</p>')).toBe(1);
  });

  it('counts words, not tags, at 200 wpm', () => {
    const body = `<p>${'word '.repeat(600)}</p>`;
    expect(getReadingTime(body)).toBe(3);
  });
});

describe('service page helpers', () => {
  it('builds concern and treatment paths', () => {
    expect(concernPath('injectables', 'lips')).toBe('/services/injectables/concerns/lips');
    expect(treatmentPath('injectables', 'Lip Filler')).toBe('/services/injectables/lip-filler');
  });

  it('keeps document titles to about 60 characters', () => {
    expect(docTitle('Injectables')).toBe('Injectables — Cascade Aesthetics');
    const long = docTitle('A very long treatment name that goes on and on past any sensible title length');
    expect(long.length).toBeLessThanOrEqual(60);
    expect(long.endsWith('…')).toBe(true);
  });

  it('cuts meta descriptions at a sentence boundary', () => {
    const text = `${'One sentence here. '.repeat(12)}`;
    const out = metaDescription(text);
    expect(out.length).toBeLessThanOrEqual(158);
    expect(out.endsWith('.')).toBe(true);
  });

  it('adds the booking tail to short descriptions', () => {
    expect(metaDescription('Short copy.')).toBe('Short copy. Book a consultation at Cascade Aesthetics.');
  });
});
