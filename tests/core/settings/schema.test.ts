import {
  DEFAULT_SETTINGS,
  MAX_SITE_RULES,
  migrateSettings,
  parseSettings,
} from '@src/core/settings/schema';
import { describe, expect, it } from 'vitest';

describe('parseSettings', () => {
  it('returns the defaults for missing input', () => {
    expect(parseSettings(undefined)).toEqual(DEFAULT_SETTINGS);
  });

  it('deep merges partial objects', () => {
    expect(parseSettings({ position: { corner: 'tl' } }).position).toEqual({
      corner: 'tl',
      offsetX: 24,
      offsetY: 24,
    });
  });

  it('falls back per field for invalid values', () => {
    expect(parseSettings({ theme: 'nope' }).theme).toBe('aurora');
    expect(parseSettings({ enabled: 'yes' }).enabled).toBe(true);
    expect(parseSettings({ intensity: 42 }).intensity).toBe('flow');
  });

  it('clamps offsets to 8..64', () => {
    expect(parseSettings({ position: { offsetX: 999 } }).position.offsetX).toBe(64);
    expect(parseSettings({ position: { offsetX: 1 } }).position.offsetX).toBe(8);
    expect(parseSettings({ position: { offsetY: 12.6 } }).position.offsetY).toBe(13);
    expect(parseSettings({ position: { offsetY: Number.NaN } }).position.offsetY).toBe(24);
  });

  it('keeps an explicitly cleared shortcut empty', () => {
    expect(parseSettings({ shortcuts: { toTop: '' } }).shortcuts.toTop).toBe('');
  });

  it('caps site rules across both lists', () => {
    const parsed = parseSettings({
      siteRules: {
        excluded: Array.from({ length: 100 }, (_, i) => `a${i}.test`),
        alwaysShow: Array.from({ length: 100 }, (_, i) => `b${i}.test`),
      },
    });
    expect(parsed.siteRules.excluded).toHaveLength(100);
    expect(parsed.siteRules.alwaysShow).toHaveLength(50);
    expect(parsed.siteRules.excluded.length + parsed.siteRules.alwaysShow.length).toBe(
      MAX_SITE_RULES,
    );
  });

  it('normalizes, dedupes and caps site rules', () => {
    expect(
      parseSettings({ siteRules: { excluded: ['HTTPS://A.example.com/x', 'a.example.com', 42] } })
        .siteRules.excluded,
    ).toEqual(['a.example.com']);

    expect(
      parseSettings({
        siteRules: { excluded: Array.from({ length: 200 }, (_, i) => `s${i}.test`) },
      }).siteRules.excluded,
    ).toHaveLength(MAX_SITE_RULES);
  });
});

describe('migrateSettings', () => {
  it('returns v1 input untouched', () => {
    const raw = { version: 1, theme: 'ink' };
    expect(migrateSettings(raw)).toEqual(raw);
  });

  it('returns unknown versions untouched for now', () => {
    const raw = { version: 0, theme: 'ink' };
    expect(migrateSettings(raw)).toEqual(raw);
    expect(migrateSettings(undefined)).toBeUndefined();
  });
});
