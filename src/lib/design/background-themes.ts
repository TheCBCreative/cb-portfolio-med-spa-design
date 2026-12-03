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
  /* In color order, as the style guide shows them: whites and creams, greys, greens, browns.
     Whites and creams: dark ink on the bare texture. */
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
  'stone-clay': {
    onDark: false,
    background: {
      kind: 'texture',
      desktop: '/images/textures/stone-clay-desktop.webp',
      mobile: '/images/textures/stone-clay-mobile.webp',
    },
  },
  'stone-solid': {
    onDark: false,
    background: { kind: 'solid', class: 'bg-stone' },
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
  'sage-satin': {
    onDark: false,
    background: {
      kind: 'texture',
      desktop: '/images/textures/sage-satin-desktop.webp',
      mobile: '/images/textures/sage-satin-mobile.webp',
    },
  },
  /* Greys: a pale grey-green as photographed; on cards they are darkened to take cream text. */
  'slate-plaster': {
    onDark: false /* dark ink: 5.4:1 or better on the bare texture (cream would be ~2.4:1) */,
    background: {
      kind: 'texture',
      /* Shown as photographed: no brightness filter and no scrim. */
      desktop: '/images/textures/slate-plaster-desktop.webp',
      mobile: '/images/textures/slate-plaster-mobile.webp',
    },
    /* White text pops better on the slate cards; darkened just enough for 4.5:1 (measured). */
    tile: {
      onDark: true,
      filter: 'brightness(0.42)',
    } /* demo: the pale plaster needs a deeper darken for cream text */,
  },
  'slate-clay': {
    onDark: false,
    background: {
      kind: 'texture',
      desktop: '/images/textures/slate-clay-desktop.webp',
      mobile: '/images/textures/slate-clay-mobile.webp',
    },
    /* Same as slate plaster; a bit darker because the clay has bright ridges. */
    tile: {
      onDark: true,
      filter: 'brightness(0.42)',
    } /* demo: the pale plaster needs a deeper darken for cream text */,
  },
  /* Greens. Pine plaster and pine clay are recoloured from the slate ones (scripts/recolor-textures.mjs),
     as is stone clay above. Forest mist is a photo used as a texture. */
  'pine-satin': {
    onDark: true,
    background: {
      kind: 'texture',
      desktop: '/images/textures/pine-satin-desktop.webp',
      mobile: '/images/textures/pine-satin-mobile.webp',
    },
    tile: { onDark: true, filter: 'brightness(0.88)' },
  },
  'pine-plaster': {
    onDark: true,
    background: {
      kind: 'texture',
      desktop: '/images/textures/pine-plaster-desktop.webp',
      mobile: '/images/textures/pine-plaster-mobile.webp',
    },
  },
  'pine-clay': {
    onDark: true,
    background: {
      kind: 'texture',
      desktop: '/images/textures/pine-clay-desktop.webp',
      mobile: '/images/textures/pine-clay-mobile.webp',
    },
  },
  'forest-mist': {
    onDark: true,
    background: {
      kind: 'texture',
      desktop: '/images/textures/forest-mist-desktop.webp',
      mobile: '/images/textures/forest-mist-mobile.webp',
      filter: 'brightness(0.5)',
    },
    tile: { onDark: true, filter: 'brightness(0.72)', veil: 'color-mix(in srgb, var(--scrim) 45%, transparent)' },
  },
  /* Browns. */
  'walnut-plaster': {
    onDark: true,
    background: {
      kind: 'texture',
      desktop: '/images/textures/walnut-plaster-desktop.webp',
      mobile: '/images/textures/walnut-plaster-mobile.webp',
    },
    tile: { onDark: true, filter: 'brightness(0.92)' },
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
  borderColor: 'var(--accent)',
  textColor: 'var(--text-inverse)',
  fillColor: 'var(--button-primary-hover)',
  hoverTextColor: 'var(--text-inverse)',
  bgColor: 'var(--accent)',
};
