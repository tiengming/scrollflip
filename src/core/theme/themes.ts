export const THEME_IDS = ['aurora', 'ink', 'ember', 'mint', 'neon', 'paper'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export const INTENSITY_IDS = ['calm', 'flow', 'vivid'] as const;
export type Intensity = (typeof INTENSITY_IDS)[number];

export const FAB_SIZES = ['sm', 'md', 'lg'] as const;
export type FabSize = (typeof FAB_SIZES)[number];

export const CORNERS = ['br', 'bl', 'tr', 'tl'] as const;
export type Corner = (typeof CORNERS)[number];

export const COLOR_SCHEMES = ['auto', 'light', 'dark'] as const;
export type ColorSchemePref = (typeof COLOR_SCHEMES)[number];

export const THEME_COLOR_TOKENS = [
  '--sf-surface',
  '--sf-surface-hover',
  '--sf-surface-pressed',
  '--sf-icon',
  '--sf-icon-muted',
  '--sf-ring-track',
  '--sf-ring-progress',
  '--sf-ring-progress-end',
  '--sf-glow',
  '--sf-edge-highlight',
  '--sf-shadow-color',
  '--sf-focus',
  '--sf-tooltip-surface',
  '--sf-tooltip-text',
] as const;

export type ThemeColorToken = (typeof THEME_COLOR_TOKENS)[number];
