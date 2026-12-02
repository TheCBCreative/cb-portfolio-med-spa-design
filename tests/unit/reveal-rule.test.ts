/* The global scroll-reveal rule lives in two places that must agree: animations.css hides the blocks
   from the first frame, and public/scripts/reveal.js picks the same blocks up and plays them in. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/animations.css', 'utf8');
const js = readFileSync('public/scripts/reveal.js', 'utf8');
const jsList = (name: string) => js.match(new RegExp(`var ${name} = '([^']+)'`))?.[1];
const cssList = (name: string) => css.match(new RegExp(`${name}: ([^\\n]+)`))?.[1].replace(/ \*\/$/, '');

describe('the global reveal rule', () => {
  it('names the same blocks (AUTO) and exceptions (SKIP) in the CSS and the script', () => {
    for (const name of ['AUTO', 'SKIP']) {
      expect(jsList(name), `${name} in reveal.js`).toBeTruthy();
      expect(cssList(name), `${name} in animations.css`).toBe(jsList(name));
    }
  });

  it('uses those lists in the CSS selector itself, not just in its comment', () => {
    // Compared without whitespace and with one quote style, so reformatting can't break it.
    const norm = (text = '') => text.replace(/\s+/g, '').replace(/'/g, '"');
    const start = css.indexOf('.js\n');
    const selector = norm(css.slice(start, css.indexOf('{', start)));
    expect(selector).toContain(norm(`:is(${jsList('AUTO')})`));
    expect(selector).toContain(norm(`:not(${jsList('SKIP')})`));
  });
});
