export interface ShortcutEventLike {
  key: string;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
}

export interface Shortcut {
  key: string;
  alt: boolean;
  ctrl: boolean;
  shift: boolean;
  meta: boolean;
}

const MODIFIER_KEYS = new Set(['Alt', 'AltGraph', 'Control', 'Ctrl', 'Meta', 'OS', 'Shift']);
const MODIFIER_ALIASES = new Set(['alt', 'ctrl', 'control', 'shift', 'meta', 'cmd', 'command']);

function normalizeKey(key: string): string {
  if (key === ' ' || key === 'Spacebar') return 'Space';
  if (key === 'Esc') return 'Escape';
  return key.length === 1 ? key.toUpperCase() : key;
}

export function shortcutFromEvent(event: ShortcutEventLike): string | null {
  if (MODIFIER_KEYS.has(event.key)) return null;

  const parts: string[] = [];
  if (event.ctrlKey) parts.push('Ctrl');
  if (event.altKey) parts.push('Alt');
  if (event.shiftKey) parts.push('Shift');
  if (event.metaKey) parts.push('Meta');
  if (parts.length === 0) return null;

  return [...parts, normalizeKey(event.key)].join('+');
}

export function parseShortcut(input: string): Shortcut | null {
  const parts = input
    .split('+')
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length < 2) return null;

  const key = parts.at(-1) as string;
  if (MODIFIER_KEYS.has(key)) return null;

  const modifiers = parts.slice(0, -1).map((part) => part.toLowerCase());
  if (modifiers.some((modifier) => !MODIFIER_ALIASES.has(modifier))) return null;

  const has = (...names: string[]) => names.some((name) => modifiers.includes(name));
  return {
    key: normalizeKey(key),
    alt: has('alt'),
    ctrl: has('ctrl', 'control'),
    shift: has('shift'),
    meta: has('meta', 'cmd', 'command'),
  };
}

export function matchesShortcut(event: ShortcutEventLike, shortcut: Shortcut): boolean {
  if (MODIFIER_KEYS.has(event.key)) return false;
  return (
    normalizeKey(event.key) === normalizeKey(shortcut.key) &&
    Boolean(event.altKey) === shortcut.alt &&
    Boolean(event.ctrlKey) === shortcut.ctrl &&
    Boolean(event.shiftKey) === shortcut.shift &&
    Boolean(event.metaKey) === shortcut.meta
  );
}
