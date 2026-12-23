import {
  COLOR_SCHEMES,
  CORNERS,
  type ColorSchemePref,
  type Corner,
  FAB_SIZES,
  type FabSize,
  INTENSITY_IDS,
  type Intensity,
  THEME_IDS,
  type ThemeId,
} from '@src/core/theme/themes';
import { normalizeHostname } from './host';

export type AutoHideMode = 'always' | 'auto' | 'minimal';
export type ScrollAnimation = 'instant' | 'snappy' | 'smooth' | 'glide';

export interface Position {
  corner: Corner;
  offsetX: number;
  offsetY: number;
}

export interface AutoHide {
  mode: AutoHideMode;
  hideAtTop: boolean;
}

export interface Shortcuts {
  enabled: boolean;
  toTop: string;
  toBottom: string;
}

export interface SiteRules {
  excluded: string[];
  alwaysShow: string[];
}

export interface Settings {
  version: 1;
  enabled: boolean;
  theme: ThemeId;
  colorScheme: ColorSchemePref;
  intensity: Intensity;
  size: FabSize;
  position: Position;
  autoHide: AutoHide;
  scrollAnimation: ScrollAnimation;
  showProgressRing: boolean;
  showTooltip: boolean;
  shortcuts: Shortcuts;
  siteRules: SiteRules;
  respectReducedMotion: boolean;
}

export type PartialDeep<T> = {
  [K in keyof T]?: T[K] extends object ? PartialDeep<T[K]> : T[K];
};

export const SETTINGS_VERSION = 1;
export const MAX_SITE_RULES = 150;
export const AUTO_HIDE_MODES = ['always', 'auto', 'minimal'] as const;
export const SCROLL_ANIMATIONS = ['instant', 'snappy', 'smooth', 'glide'] as const;

export const DEFAULT_SETTINGS: Settings = {
  version: SETTINGS_VERSION,
  enabled: true,
  theme: 'aurora',
  colorScheme: 'auto',
  intensity: 'flow',
  size: 'md',
  position: { corner: 'br', offsetX: 24, offsetY: 24 },
  autoHide: { mode: 'auto', hideAtTop: false },
  scrollAnimation: 'smooth',
  showProgressRing: true,
  showTooltip: true,
  shortcuts: { enabled: true, toTop: 'Alt+ArrowUp', toBottom: 'Alt+ArrowDown' },
  siteRules: { excluded: [], alwaysShow: [] },
  respectReducedMotion: true,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function oneOf<T extends string>(values: readonly T[], fallback: T, raw: unknown): T {
  return typeof raw === 'string' && (values as readonly string[]).includes(raw)
    ? (raw as T)
    : fallback;
}

function bool(raw: unknown, fallback: boolean): boolean {
  return typeof raw === 'boolean' ? raw : fallback;
}

function offset(raw: unknown, fallback: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  return Math.min(64, Math.max(8, Math.round(raw)));
}

function shortcut(raw: unknown, fallback: string): string {
  return typeof raw === 'string' ? raw.trim().slice(0, 40) : fallback;
}

function hostList(raw: unknown, limit: number): string[] {
  if (!Array.isArray(raw) || limit <= 0) return [];
  const hosts = new Set<string>();
  for (const item of raw) {
    const host = normalizeHostname(item);
    if (host) hosts.add(host);
    if (hosts.size >= limit) break;
  }
  return [...hosts];
}

export function parseSettings(raw: unknown): Settings {
  const input = isRecord(raw) ? raw : {};
  const position = isRecord(input.position) ? input.position : {};
  const autoHide = isRecord(input.autoHide) ? input.autoHide : {};
  const shortcuts = isRecord(input.shortcuts) ? input.shortcuts : {};
  const siteRules = isRecord(input.siteRules) ? input.siteRules : {};
  const defaults = DEFAULT_SETTINGS;
  const excluded = hostList(siteRules.excluded, MAX_SITE_RULES);
  const alwaysShow = hostList(siteRules.alwaysShow, MAX_SITE_RULES - excluded.length);

  return {
    version: SETTINGS_VERSION,
    enabled: bool(input.enabled, defaults.enabled),
    theme: oneOf(THEME_IDS, defaults.theme, input.theme),
    colorScheme: oneOf(COLOR_SCHEMES, defaults.colorScheme, input.colorScheme),
    intensity: oneOf(INTENSITY_IDS, defaults.intensity, input.intensity),
    size: oneOf(FAB_SIZES, defaults.size, input.size),
    position: {
      corner: oneOf(CORNERS, defaults.position.corner, position.corner),
      offsetX: offset(position.offsetX, defaults.position.offsetX),
      offsetY: offset(position.offsetY, defaults.position.offsetY),
    },
    autoHide: {
      mode: oneOf(AUTO_HIDE_MODES, defaults.autoHide.mode, autoHide.mode),
      hideAtTop: bool(autoHide.hideAtTop, defaults.autoHide.hideAtTop),
    },
    scrollAnimation: oneOf(SCROLL_ANIMATIONS, defaults.scrollAnimation, input.scrollAnimation),
    showProgressRing: bool(input.showProgressRing, defaults.showProgressRing),
    showTooltip: bool(input.showTooltip, defaults.showTooltip),
    shortcuts: {
      enabled: bool(shortcuts.enabled, defaults.shortcuts.enabled),
      toTop: shortcut(shortcuts.toTop, defaults.shortcuts.toTop),
      toBottom: shortcut(shortcuts.toBottom, defaults.shortcuts.toBottom),
    },
    siteRules: { excluded, alwaysShow },
    respectReducedMotion: bool(input.respectReducedMotion, defaults.respectReducedMotion),
  };
}

export function migrateSettings(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  switch (raw.version) {
    case SETTINGS_VERSION:
      return raw;
    default:
      // v1 是初版；将来在此按版本链逐级迁移。
      return raw;
  }
}
