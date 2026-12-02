export interface ThemeDef {
  background: { kind: 'texture'; desktop: string; mobile: string; filter?: string } | { kind: 'solid'; class: string };

  onDark: boolean;
  /* Overrides for cards (ui/Tile) only; sections keep the theme's own look. */
  tile?: {
    /* Cream text on the card instead of dark ink. */
    onDark?: boolean;
    /* Colour filter on the texture, e.g. */
    filter?: string;
    /* A color wash over the texture (any CSS color), to calm a busy or glossy image. */
    veil?: string;
  };
}

export interface CtaColors {
  borderColor: string;
  textColor: string;
  fillColor: string;
  hoverTextColor: string;
  bgColor?: string;
}

export const THEMES = {
  'veined-marble': {
    onDark: false,
    background: {
      kind: 'texture',
      desktop: '/images/textures/veined-marble-desktop.webp',
      mobile: '/images/textures/veined-marble-mobile.webp',
    },
  },
  'stone-solid': {
    onDark: false,
    background: { kind: 'solid', class: 'bg-stone' },
  },
  /* Flat brand colors with cream text (4.6:1 or better), for variety beside the textures. */
  'walnut-solid': {
    onDark: true,
    background: { kind: 'solid', class: 'bg-walnut' },
  },
  'pine-solid': {
    onDark: true,
    background: { kind: 'solid', class: 'bg-pine' },
  },
  'stone-plaster': {
    /* Measured: cream text on the bare plaster is only ~2:1, dark ink is 4.6:1 or better. */
    onDark: false,
    background: {
      kind: 'texture',
      desktop: '/images/textures/stone-plaster-desktop.webp',
      mobile: '/images/textures/stone-plaster-mobile.webp',
    },
  },
  /* Sage version of stone-plaster: same layout, its own texture. */
  'sage-plaster': {
    onDark: false /* dark ink: 5.4:1 or better on the bare texture (cream would be ~2.4:1) */,
    background: {
      kind: 'texture',
      /* Shown as photographed: no brightness filter and no scrim. */
      desktop: '/images/textures/sage-plaster-desktop.webp',
      mobile: '/images/textures/sage-plaster-mobile.webp',
    },
    /* White text pops better on the sage cards; darkened just enough for 4.5:1 (measured). */
    tile: { onDark: true, filter: 'brightness(0.42)' } /* demo: light sage needs a deeper darken for cream text */,
  },
  'sage-clay': {
    onDark: false,
    background: {
      kind: 'texture',
      desktop: '/images/textures/sage-clay-desktop.webp',
      mobile: '/images/textures/sage-clay-mobile.webp',
    },
    /* Same as sage plaster; a bit darker because the clay has bright ridges. */
    tile: { onDark: true, filter: 'brightness(0.42)' } /* demo: light sage needs a deeper darken for cream text */,
  },
  /* Cream and clear gel with a honey tint: hydration, glow, recovery. */
  'gel-swirl': {
    onDark: false,
    background: {
      kind: 'texture',
      desktop: '/images/textures/gel-swirl-desktop.webp',
      mobile: '/images/textures/gel-swirl-mobile.webp',
    },
    /* Cards only: a light cream wash calms the gloss behind the label. */
    tile: { veil: 'color-mix(in srgb, var(--bg) 40%, transparent)' },
  },
  'cream-swirl': {
    onDark: false,
    background: {
      kind: 'texture',
      desktop: '/images/textures/cream-swirl-desktop.webp',
      mobile: '/images/textures/cream-swirl-mobile.webp',
    },
    /* Cards only: a light cream wash calms the gloss behind the label. */
    tile: { veil: 'color-mix(in srgb, var(--bg) 40%, transparent)' },
  },
  'stone-satin': {
    onDark: false,
    background: {
      kind: 'texture',
      desktop: '/images/textures/stone-satin-desktop.webp',
      mobile: '/images/textures/stone-satin-mobile.webp',
    },
    /* A soft cream wash flattens the satin's glossy highlights behind the text. */
    tile: { veil: 'color-mix(in srgb, var(--bg) 28%, transparent)' },
  },
  'cream-marble': {
    onDark: false,
    background: {
      kind: 'texture',
      desktop: '/images/textures/cream-marble-desktop.webp',
      mobile: '/images/textures/cream-marble-mobile.webp',
    },
    /* Cards only: a light cream wash calms the gloss behind the label. */
    tile: { veil: 'color-mix(in srgb, var(--bg) 40%, transparent)' },
  },
  /* Light shades: dark ink measured 4.7:1 or better on the bare texture, no filter or scrim. */
  'champagne-satin': {
    onDark: false,
    background: {
      kind: 'texture',
      desktop: '/images/textures/champagne-satin-desktop.webp',
      mobile: '/images/textures/champagne-satin-mobile.webp',
    },
  },
  'sage-satin': {
    onDark: false,
    background: {
      kind: 'texture',
      desktop: '/images/textures/sage-satin-desktop.webp',
      mobile: '/images/textures/sage-satin-mobile.webp',
    },
  },
  'sand-plaster': {
    onDark: false,
    background: {
      kind: 'texture',
      desktop: '/images/textures/sand-plaster-desktop.webp',
      mobile: '/images/textures/sand-plaster-mobile.webp',
    },
  },
  'taupe-plaster': {
    onDark: false,
    background: {
      kind: 'texture',
      desktop: '/images/textures/taupe-plaster-desktop.webp',
      mobile: '/images/textures/taupe-plaster-mobile.webp',
    },
  },
  /* Deep shades: cream text on cards, with the texture darkened just enough for 4.8:1 (measured on the mean). */
  'walnut-plaster': {
    onDark: true,
    background: {
      kind: 'texture',
      desktop: '/images/textures/walnut-plaster-desktop.webp',
      mobile: '/images/textures/walnut-plaster-mobile.webp',
    },
    tile: { onDark: true, filter: 'brightness(0.92)' },
  },
  'pine-satin': {
    onDark: true,
    background: {
      kind: 'texture',
      desktop: '/images/textures/pine-satin-desktop.webp',
      mobile: '/images/textures/pine-satin-mobile.webp',
    },
    tile: { onDark: true, filter: 'brightness(0.88)' },
  },
  /* Evergreen ridges in fog (the retired home hero photo). Bright fog at the top, so cards
     darken it and lay a pine wash over it for cream text; sections get a deeper filter. */
  'forest-mist': {
    onDark: true,
    background: {
      kind: 'texture',
      desktop: '/images/textures/forest-mist-desktop.webp',
      mobile: '/images/textures/forest-mist-mobile.webp',
      filter: 'brightness(0.5)',
    },
    tile: { onDark: true, filter: 'brightness(0.72)', veil: 'color-mix(in srgb, var(--bg-inverse) 45%, transparent)' },
  },
  /* The same walnut plaster, dimmed further on cards. */
  'walnut-plaster-dim': {
    onDark: true,
    background: {
      kind: 'texture',
      desktop: '/images/textures/walnut-plaster-dim-desktop.webp',
      mobile: '/images/textures/walnut-plaster-dim-mobile.webp',
    },
    tile: { onDark: true, filter: 'brightness(0.82)' },
  },
  'walnut-satin': {
    onDark: true,
    background: {
      kind: 'texture',
      desktop: '/images/textures/walnut-satin-desktop.webp',
      mobile: '/images/textures/walnut-satin-mobile.webp',
    },
    /* Satin highlights dropped cream labels to 3.1:1 on cards; same dimming the other deep textures use. */
    tile: { onDark: true, filter: 'brightness(0.86)' },
  },
} as const satisfies Record<string, ThemeDef>;

export type ThemeName = keyof typeof THEMES;

/* Every theme name, for the content schema's enums (one list, not three copies). */
export const THEME_NAMES = Object.keys(THEMES) as [ThemeName, ...ThemeName[]];

/* Flat themes (every concern has one) and texture themes (a concern may have one). */
export const SOLID_THEME_NAMES = THEME_NAMES.filter((n) => THEMES[n].background.kind === 'solid') as [
  ThemeName,
  ...ThemeName[],
];
export const TEXTURE_THEME_NAMES = THEME_NAMES.filter((n) => THEMES[n].background.kind === 'texture') as [
  ThemeName,
  ...ThemeName[],
];

export function textureBackgroundStyle(theme: ThemeDef, filterOverride?: string): string | undefined {
  if (theme.background.kind !== 'texture') return undefined;
  const { desktop, mobile } = theme.background;
  const filter = filterOverride ?? theme.background.filter;
  return `--texture-desktop: url('${desktop}'); --texture-mobile: url('${mobile}'); --texture-filter: ${filter ?? 'none'};`;
}

/* How a card (ui/Tile) shows a theme: its tile overrides win over the theme's own look. */
export function tileSurface(def: ThemeDef): { onDark: boolean; filter?: string; veil?: string } {
  const filter = def.tile?.filter ?? (def.background.kind === 'texture' ? def.background.filter : undefined);
  return { onDark: def.tile?.onDark ?? def.onDark, filter, veil: def.tile?.veil };
}

/* The primary CTA everywhere: solid at rest, sweeping to the primary hover color with an inverse label. */
export const PRIMARY_CTA: CtaColors = {
  borderColor: 'var(--button-primary-bg)',
  textColor: 'var(--text-inverse)',
  fillColor: 'var(--button-primary-hover)',
  hoverTextColor: 'var(--text-inverse)',
  bgColor: 'var(--button-primary-bg)',
};
