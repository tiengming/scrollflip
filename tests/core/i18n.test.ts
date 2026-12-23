import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createTranslator, formatPercent } from '@src/core/i18n';
import { INTENSITY_IDS, THEME_IDS } from '@src/core/theme/themes';
import { describe, expect, it } from 'vitest';

interface MessageEntry {
  message: string;
  placeholders?: Record<string, { content: string }>;
}

function messages(locale: string): Record<string, MessageEntry> {
  return JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/_locales', locale, 'messages.json'), 'utf8'),
  );
}

function sourceFiles(directory: string): string[] {
  return readdirSync(resolve(process.cwd(), directory), { recursive: true })
    .map((entry) => join(directory, String(entry)))
    .filter((entry) => /\.tsx?$/.test(entry));
}

describe('createTranslator', () => {
  it('passes substitutions and falls back to the key', () => {
    const t = createTranslator((key, subs) => (key === 'tooltip' ? `${subs?.[0]}` : null));
    expect(t('tooltip', ['42%'])).toBe('42%');
    expect(t('missing_key')).toBe('missing_key');
  });

  it('treats an empty message as missing', () => {
    const t = createTranslator(() => '');
    expect(t('empty')).toBe('empty');
  });
});

describe('formatPercent', () => {
  it('formats a ratio as a whole percent', () => {
    expect(formatPercent(0.424, 'en')).toBe('42%');
    expect(formatPercent(0.424, 'zh-CN')).toBe('42%');
    expect(formatPercent(0, 'en')).toBe('0%');
    expect(formatPercent(1, 'en')).toBe('100%');
  });
});

describe('locales', () => {
  it('have the same keys and placeholders', () => {
    const en = messages('en');
    const zh = messages('zh_CN');
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const key of Object.keys(en)) {
      expect(Object.keys(zh[key]?.placeholders ?? {}).sort(), key).toEqual(
        Object.keys(en[key]?.placeholders ?? {}).sort(),
      );
    }
  });

  it('cover theme and intensity keys', () => {
    for (const locale of ['en', 'zh_CN']) {
      const entries = messages(locale);
      for (const theme of THEME_IDS)
        expect(entries[`theme_${theme}`], `${locale}: ${theme}`).toBeDefined();
      for (const intensity of INTENSITY_IDS) {
        expect(entries[`intensity_${intensity}`], `${locale}: ${intensity}`).toBeDefined();
      }
    }
  });

  it('cover every literal t(...) key used in source', () => {
    const keys = new Set<string>();
    for (const directory of ['src', 'entrypoints']) {
      for (const file of sourceFiles(directory)) {
        const source = readFileSync(resolve(process.cwd(), file), 'utf8');
        for (const match of source.matchAll(/\b(?:t|translate)\(\s*'([^']+)'/g)) {
          keys.add(match[1] as string);
        }
      }
    }
    expect(keys.size).toBeGreaterThan(0);
    for (const locale of ['en', 'zh_CN']) {
      const entries = messages(locale);
      for (const key of keys) expect(entries[key], `${locale}: ${key}`).toBeDefined();
    }
  });
});
