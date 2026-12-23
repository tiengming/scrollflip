import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { THEME_COLOR_TOKENS, THEME_IDS, type ThemeId } from '@src/core/theme/themes';
import { describe, expect, it } from 'vitest';

function themeSource(id: ThemeId): string {
  return readFileSync(resolve(process.cwd(), 'src/styles/themes', `${id}.css`), 'utf8');
}

function tokenNames(css: string): Set<string> {
  return new Set([...css.matchAll(/(--sf-[\w-]+)\s*:/g)].map((match) => match[1] as string));
}

describe('theme token completeness', () => {
  it.each(THEME_IDS)('%s defines every semantic color token', (id) => {
    const names = tokenNames(themeSource(id));
    for (const token of THEME_COLOR_TOKENS) {
      expect([...names], `${id} is missing ${token}`).toContain(token);
    }
  });

  it('gives every theme a distinct progress color', () => {
    const values = THEME_IDS.map(
      (id) => /--sf-ring-progress:\s*([^;]+);/.exec(themeSource(id))?.[1]?.trim() ?? '',
    );
    expect(values.every(Boolean)).toBe(true);
    expect(new Set(values).size).toBe(THEME_IDS.length);
  });
});
