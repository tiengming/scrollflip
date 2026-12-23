import type { ColorSchemePref } from '@src/core/theme/themes';

export function resolveColorScheme(
  pref: ColorSchemePref,
  doc: Document,
  win: Window,
): 'light' | 'dark' {
  if (pref !== 'auto') return pref;

  const declared = (
    doc.defaultView?.getComputedStyle(doc.documentElement).colorScheme ||
    doc.documentElement.style.colorScheme ||
    ''
  ).toLowerCase();

  const hasDark = declared.includes('dark');
  const hasLight = declared.includes('light');
  if (hasDark && !hasLight) return 'dark';
  if (hasLight && !hasDark) return 'light';

  return win.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
