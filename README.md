# Cascade Aesthetics

A concept website for a fictional boutique med spa, designed, written and built as a portfolio piece.
**Cascade Aesthetics is not a real business.** Every name, photo, price, address and phone number is
a placeholder, and booking, maps and reviews are turned off.

Built with [Astro](https://astro.build) as a fully static site: no server, no database and no
client-side framework. Every page is generated at build time from typed content files.

**See it:** [live demo](https://med-spa.caitburke.dev/) ·
[style guide](https://med-spa.caitburke.dev/styleguide/), every token, type style and
background theme, with its contrast measured at build time.

![The home page hero: "Rooted in you. Refreshed by nature." over a photo of the studio's reception](docs/screenshots/home.webp)

| An open concern, with its treatments                                                                                | The style guide, generated from the source                                                                            |
| ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| ![The "Lip Shape, Volume & Definition" concern view with three treatment cards](docs/screenshots/concern-view.webp) | ![Background themes on the style guide page, each with its measured contrast ratio](docs/screenshots/styleguide.webp) |

## What it shows

- **Organized by concern, not by menu.** Visitors arrive with a problem ("fine lines", "thinning
  hair"), not a product name. Each service holds concerns, each concern leads to the treatments that
  address it, and search matches the words people actually type, so "botox" finds the wrinkle
  relaxer treatments.
- **A token-based design system.** Colors come in two layers: a seven-color palette (three brand colors,
  four warm neutrals) and roles that say what each color is for (`--bg-alt`, `--accent`,
  `--button-primary-hover`). Components only use roles, so a re-theme changes one file. Type is a
  10-step shared scale whose display and title sizes are fluid from phone to desktop.
- **A style guide that can't drift.** [`/styleguide/`](src/pages/styleguide.astro) is generated from
  the token file and the background-theme registry at build time, with WCAG contrast measured for
  every text-and-surface pair and every textured background.
- **Content modeled as data.** All copy lives in `src/content/` as JSON and Markdown, validated by Zod
  schemas in `src/schemas/`. Adding a service, concern or treatment is a content change, not a code
  change: pages, navigation, search and structured data are generated from it.
- **Accessibility as a gate, not a pass.** Every template is audited with axe in CI. Text over
  photos, which axe can't judge, is measured from rendered pixels in the end-to-end tests.
- **Calm, consistent motion.** One small set of motion tokens drives every animation. Pages open in
  the same order (title, supporting text, photography), and content already on screen appears however
  a visitor arrives: fresh, by link, with the back button, from a deep link or after a reload.
  Everything decorative switches off under `prefers-reduced-motion`.
- **Fast by default.** Every photo is served as AVIF or WebP at the size the screen needs.

## How it fits together

Read it left to right. There are three things to edit; the build checks them and turns them into
plain files a host can serve.

```mermaid
flowchart LR
  subgraph edit["1 · What you edit"]
    direction TB
    content["Content<br/>copy, services, concerns<br/>(src/content)"]
    tokens["Design tokens<br/>color, type, spacing, motion<br/>(src/styles)"]
    photos["Photos<br/>(src/assets/images)"]
  end
  subgraph check["2 · Checked and shaped"]
    direction TB
    schemas["Schemas reject bad content<br/>(src/schemas)"]
    lib["Shared logic: service index,<br/>search, themes (src/lib)"]
  end
  subgraph out["3 · What the build makes"]
    direction TB
    pages["Every page, from components<br/>(src/components, src/pages)"]
    guide["Style guide, with<br/>measured contrast (/styleguide/)"]
    images["Photos as AVIF + WebP,<br/>at each size"]
  end
  content --> schemas --> lib --> pages
  tokens --> pages
  tokens --> guide
  photos --> images
```

**1 · What you edit.** Everything that changes from one business to the next lives in three places,
none of them code:

- **Content** (`src/content/`): every word on the site, plus the structure of the services
  (which concerns each service treats, and which treatments answer each concern). It's JSON and
  Markdown, so it reads like a document, not a program.
- **Design tokens** (`src/styles/design-system.css`): every color, type size, space, radius and
  animation timing, each with one name. Components never use a raw value; they ask for
  `--accent` or `--space-md`.
- **Photos** (`src/assets/images/`): the original, full-size files.

**2 · Checked and shaped.** Before anything is built, the content is checked and organized:

- **Schemas** (`src/schemas/`) describe what valid content looks like: a treatment must have a
  title and description, a concern tile must point at a real service. A typo or a missing field
  stops the build with a clear message instead of shipping a broken page.
- **Shared logic** (`src/lib/`) turns the checked content into what pages need: the services index,
  the search (which also matches everyday words, so "botox" finds wrinkle relaxers), and the
  background themes with their contrast rules. Pages share this logic instead of each repeating it.

**3 · What the build makes.** `npm run build` assembles everything into `dist/`: plain HTML, CSS and
images that any host can serve, with no server or database behind them.

- **Pages** come from components (`src/components/`, one folder each, holding its markup, styles and
  script) arranged by the routes in `src/pages/`.
- **The style guide** (`/styleguide/`) is built from the same tokens and theme registry the pages
  use, so it can't fall out of date, and it measures the contrast of every text and background pair
  as it's built.
- **Photos** are resized and converted to AVIF and WebP at each width, so a phone downloads a
  phone-sized file.

**Why it's built this way.** Content and tokens are the only two sources of truth, and the arrows
only go one way. A change made in one place reaches everywhere that uses it, and nothing downstream
can disagree with it. For example:

- _Adding a treatment_ means adding one entry to a service's content file. The schema checks it, and
  the build adds it to that service's page, its concern view, the search and the structured data
  search engines read. No component changes.
- _Changing the accent color_ means editing one token. Every button, link and eyebrow updates, the
  style guide re-measures its contrast against each background, and the accessibility audit fails if
  any text drops below WCAG AA.

## Key decisions

- **Static Astro over a React framework.** A marketing site with no logged-in state doesn't need
  client-side rendering. Pages ship as HTML with small, per-component scripts.
- **CSS animation over video.** The home hero cross-fades four photos with a slow camera move. It
  weighs far less than a video loop and is simple to swap or stop for reduced motion.
- **A registry for backgrounds.** Each solid or texture records whether it takes light or dark text
  and the filter or wash it needs to stay AA, so contrast decisions live in one place.
- **Measured contrast over eyeballed contrast.** Text over photos and textures is checked from real
  pixels, using the worst-case areas of the image.
- **Case lives in CSS.** Labels are stored in sentence case and uppercased by CSS, so the copy stays
  readable for screen readers and easy to edit.

## Performance

The site is static and ships very little JavaScript, so on phones the cost was almost all photos.
Four changes, each found by measuring first:

**1. Serve each photo at the size the screen needs.**

- **Problem:** every photo shipped as one large WebP, up to 2400px wide, so a phone downloaded the same
  file as a large desktop.
- **Fix:** every photo now goes through one component,
  [`ResponsiveImage`](src/components/ui/ResponsiveImage/ResponsiveImage.astro). It uses Astro's image
  pipeline to emit AVIF with a WebP fallback at five widths, plus a `sizes` value matched to how wide
  the photo actually renders, so the browser picks the smallest file that stays sharp.

**2. Load the slideshow's later photos when the page is idle.**

- **Problem:** the home page's phone score was unstable. The first Lighthouse run scored 42; nine
  repeat runs of the same build scored 76 to 78 eight times and 49 once. In the bad runs, decoding all four
  hero photos up front kept a phone's main thread busy for 1.6 to 4.6 seconds, though three of them
  don't appear for five seconds or more.
- **Fix:** the first photo loads at once. The others wait in a `<noscript>` and are inserted once the
  page has loaded and the browser is idle ([`HomeHero.ts`](src/components/home/HomeHero/HomeHero.ts)).
  Without JavaScript, the `<noscript>` copies show as normal.

**3. Give phones a portrait crop of each hero photo.**

- **Problem:** the hero photos are wide (about 2:1), but on a phone the hero is tall and narrow, so the
  phone downloaded the whole wide photo and showed only the middle quarter.
- **Fix:** [`scripts/phone-crops.mjs`](scripts/phone-crops.mjs) cuts a portrait crop of each slide,
  centred on a focus point set in the content, so the subject (a face, the IV stand, the reception
  desk) stays in frame. Below 640px the browser downloads that crop instead: 31 KB rather than 150 KB
  for the first slide.

**4. Preload the fonts the first screen uses.** The italic serif and the eyebrow font were only
discovered after the stylesheets had loaded, so they're now preloaded with the other two.

### Results

Image weight on the home page's first load, including the slideshow photos that load afterwards:

| Device              | Before   | After         |
| ------------------- | -------- | ------------- |
| Phone (390×844, 3×) | 1,497 KB | 336 KB (−78%) |
| Desktop (1440×900)  | 2,485 KB | 710 KB (−71%) |

Lighthouse 12 on the live site (med-spa.caitburke.dev), the middle of three runs, measured 9
December 2026. Phone runs use Lighthouse's default throttling, which simulates a mid-range phone on
a slow 4G connection. Scores move a few points between runs.

| Page         | Device  | Performance | Accessibility | Best practices | Layout shift |
| ------------ | ------- | ----------- | ------------- | -------------- | ------------ |
| Home         | Phone   | 97          | 100           | 100            | 0            |
| Home         | Desktop | 100         | 100           | 100            | 0            |
| Service page | Phone   | 99          | 100           | 100            | 0            |
| Service page | Desktop | 100         | 100           | 100            | 0            |

Before and after, like for like: built and served locally the same way, the home page's usual
phone score went from 77 to 93, and its largest paint from 5.7 s to 3.0 s. The local numbers are lower
than the live ones because the local server doesn't compress files.

The SEO score is left out on purpose: every page tells search engines not to index it, because this
is a demo, and Lighthouse marks that down.

One change was measured and dropped: inlining all CSS into each page saved two requests but made
the home page slower on phones, because every page then carried and parsed about 60 KB of CSS.

## Getting started

Requires Node 22.12 or later.

```bash
npm install
npm run dev
```

The dev server runs at http://localhost:4321. Photos are resized on first request in dev, so a page's
first load is slower there than in the built site.

## Scripts

| Command                      | What it does                                                       |
| ---------------------------- | ------------------------------------------------------------------ |
| `npm run dev`                | Local dev server with hot reload                                   |
| `npm run build`              | Static build to `dist/`                                            |
| `npm run preview`            | Serve the build locally                                            |
| `npm test`                   | Unit tests, then a fresh build and the end-to-end tests            |
| `npm run test:unit`          | Unit and content-integrity tests (Vitest)                          |
| `npm run test:e2e`           | Build, then end-to-end tests on desktop and phone (Playwright)     |
| `npm run a11y`               | Axe audit of one page per template (run after a build)             |
| `npm run lint`               | ESLint and Stylelint                                               |
| `npm run format`             | Prettier                                                           |
| `npm run check`              | Astro's type check, then a build                                   |
| `npm run images:phone-crops` | Re-cut the phone crops of the home hero photos                     |
| `npm run docs:screenshots`   | Retake the README screenshots from the build                       |
| `npm run images:recolor`     | Remake the recoloured textures (pine plaster, pine and stone clay) |

## Project structure

```text
src/
  components/   UI by area (home, services, about, blog, ...), plus shared ui/, sections/ and styleguide/.
                One folder per component: Name.astro, with Name.css and Name.ts when it needs them.
  content/      Copy as data: pages/, services/, shared-concern-modals/, team/, testimonials/
  schemas/      Zod schemas for every content collection
  layouts/      The page shell (meta tags, header, footer)
  lib/          Plain TypeScript, grouped by purpose:
    design/       tokens parser, background themes, contrast math, tile layout
    content/      posts, events, photos, navigation, SEO
    services/     the service index, search and service pages
    interaction/  tabs, scroll reveals, the page flip, FAQ answers into view
    text/         emphasis, slugs, reading time
  pages/        Routes; service and treatment pages are generated from content
  styles/       Design tokens, reset, global and animation styles
  assets/       Photos (images/), resized and re-encoded at build time
public/         Background textures and the small scripts served as-is
tests/
  unit/         Vitest: helpers, tile layout, contrast math, token parsing, content integrity
  e2e/          Playwright: behavior, motion, contrast and whole-site checks
scripts/        serve-dist.mjs, the static server used by the tests and the a11y gate
docs/           README screenshots
```

## Design system

- **Tokens** (`src/styles/design-system.css`): a seven-color palette, the 11 roles that point at it
  (overlays and shadows are a role on charcoal, not extra colors), a 10-step type scale, spacing,
  corners (two sizes, a pill, a circle and an arch), shadows and motion (durations, easings, stagger
  and travel distance). Stylelint rejects raw px/rem lengths in spacing properties and raw values in
  `border-radius` outside that file, so spacing and corners always come from a token. A section that starts under a fade from the one above (the home hero's foot, a
  service page's stone band) is marked `data-after-fade` and moves up by `--fade-tuck`: the fade
  already reads as space, so without it that section's eyebrow sat noticeably lower than after any
  other section.
- **Background themes** (`src/lib/design/background-themes.ts`): one registry of 13 solid and texture
  backgrounds, each with the text color and any filter or wash it needs to keep that text at AA.
- **Tile layout** (`src/lib/design/tile-looks.ts`): assigns looks to a grid of cards so that no two
  touching cards match, photo cards never sit side by side, and a pinned look wins when it can.
- **Style guide** (`/styleguide/`): renders all of the above from the source, with contrast
  calculated at build time. Texture contrast comes from the image's own pixels, after its filter and
  wash, using the darkest or brightest 10% as the worst case.

## How motion works here

Every page change and scroll reveal follows five rules. Each one exists because breaking it caused a
real, visible bug on phones while this site was built.

1. **One owner per element for each animated property.** An element that reveals on scroll never
   also runs its own hover or state effect on opacity or position; those go on a child (the home
   service cards reveal on the list item and lift on the link inside). Two effects on one element
   made cards blink on iPhones. _Enforced by an end-to-end test on every page._
2. **Nothing changes after the first paint unless the visitor did something.** Anything that only
   depends on "scripts are running" is keyed to the `js` class, which an inline script puts on
   `<html>` before the first frame. Scripts add classes only in response to the visitor (open,
   close, scroll into view). Tiles hidden by a script after load, and tabs shown late, made pages
   flash and jump. _Enforced by a test that fails on any layout shift after arriving._
3. **Every script handles both ways of arriving.** The site swaps pages in place (Astro's
   ClientRouter), which re-runs scripts, replaces `<html>`'s attributes and deletes `<noscript>`.
   Component scripts start through one helper, `onPage` (`src/lib/interaction/on-page.ts`), which
   runs on every arrival and removes the page's listeners when it's left. Code written only for
   full loads once left the hero without its later slides. _Tests arrive by link as well as by
   loading._
4. **One global reveal rule.** Every content block in the page and the footer fades and rises in
   once, outermost block only (a card is one piece), with the stagger and timing from the motion
   tokens. Heroes opt out with `data-reveal="off"` and keep their own entrance; a row that scrolls
   sideways reveals as one. An in-site navigation is a clean cut: photos and backgrounds appear at once and only text fades in, so
   content already on screen starts at once. _A test checks every block is covered and played._
5. **Reveals are animations, not transitions.** Each reveal is a one-off CSS animation whose resting
   style is simply visible. Safari drew a finished transition's starting values for a frame, so
   reveals blinked out and back.

**Exceptions, and why:**

- **The reveal rule's block list is written twice**, in `src/styles/animations.css` and
  `public/scripts/reveal.js`. The CSS has to hide blocks before any script has run, and a script
  can't feed a CSS selector, so both need it. A unit test fails if the two lists differ.
- **The reveal rule targets plain elements** (`h2`, `p`, `li`…) rather than prefixed classes. It's a
  site-wide rule like the base typography, so it lives in the global stylesheet; a class on every
  block would be the per-component opt-in that let sections slip through.
- **`reveal.js` is plain JavaScript in `public/`**, outside the typed `src/` code: it's a small
  classic script at the end of the page, so it runs as soon as the content exists instead of waiting
  for the bundled scripts (the CSS has already hidden what it will reveal). It's linted, but not
  type-checked.
- **The concern view keeps its own start-up** instead of `onPage`: the services overview re-scans
  for views mid-page (`host.ts`), so it has to restart on demand. It still cleans up when the page
  is left.
- **The page-turn (`src/lib/interaction/page-flip.ts`) uses its own timings and swap events.** It
  works at specific moments of a page change and runs on the Web Animations API, which takes
  milliseconds; its open and close are tuned as a pair.

## Testing

- **Unit and content integrity** (Vitest, `tests/unit/`): helpers such as headline emphasis and
  slugs; the tile layout rules; the contrast math and token parser; and checks that every image in
  the content exists and has alt text, and that every link between services, concerns and shared-concern modals
  resolves.
- **End to end** (Playwright, `tests/e2e/`), against the production build on desktop and phone:
  - The hero cross-fade never dips to the dark background. Instead of waiting out the loop, the test
    pauses it and steps through it with the Web Animations API.
  - Hero and info-strip text meets WCAG AA over every slide, measured from rendered pixels.
  - With reduced motion, nothing in the hero animates.
  - The menu works from the keyboard, dialogs fit at laptop sizes, and FAQ answers opened low on
    the screen scroll into view.
  - Every page in the sitemap is `noindex`, carries the demo notice, and links only to pages and
    images that exist.
- **Accessibility** (a11y-gate with axe): one page per template, failing on any serious or critical
  issue.

Locally, Playwright runs in the installed Google Chrome; in CI it installs its own Chromium.

## Continuous integration

`.github/workflows/ci.yml` runs on every push to `main` and every pull request: lint, formatting, type
check and unit tests in one job; build, end-to-end tests and the accessibility audit in another.

## Demo safeguards

Every page has a `noindex, nofollow` robots tag and a visible "Concept demo · not a real business"
badge, `robots.txt` disallows all crawlers, and every booking button opens a notice instead of a
booking system. The end-to-end tests check the first two on every page.

## Images

All photos are AI-generated for this demo.

- **Photos** live in `src/assets/images/`. Content and code refer to one as `"/images/<file>"` (for
  example `"/images/room-reception.webp"`), and `src/lib/content/photos.ts` maps that to the file. A
  missing photo fails the build and the unit tests.
- **Rendering**: every photo goes through `src/components/ui/ResponsiveImage/`, which emits AVIF (with
  a WebP fallback) at widths from 480 to 2400px, never wider than the source. It keeps width and
  height so the layout doesn't shift, and lazy-loads unless told otherwise.
- **Link previews**: `ogImage` values use the same `"/images/<file>"` form. The build crops each to a
  1200×630 JPG, the size and format every network shows (some don't show WebP previews), and an
  end-to-end test checks every page has one.
- **Hero phone crops**: each home hero slide has a portrait crop, `<name>-phone.webp`, centred on the
  slide's `focus` in `src/content/pages/home.json`. After adding a slide or changing a focus, run
  `npm run images:phone-crops`; the build fails if a crop is missing.
- **Textures** for section backgrounds stay in `public/images/textures/`, each with a desktop and a
  mobile file.
- **Team portraits**: to replace one, save the new file over the old one in `src/assets/images/` with
  the same name (`founder.webp`, or `portrait-1.webp` to `portrait-4.webp`). Portrait crops (3:4) fit
  best.

## Rights

© 2026 Cait Burke. All rights reserved. This code, design, copy and imagery are shared to view as a
portfolio piece and are not licensed for reuse.
