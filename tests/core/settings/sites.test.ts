import { DEFAULT_SETTINGS, MAX_SITE_RULES, type Settings } from '@src/core/settings/schema';
import {
  getSiteMode,
  hostMatchesRule,
  normalizeHostname,
  SiteRuleLimitError,
  setSiteMode,
} from '@src/core/settings/sites';
import { describe, expect, it } from 'vitest';

describe('hostname helpers', () => {
  it('normalizes URLs and hostnames', () => {
    expect(normalizeHostname('https://WWW.Example.com/a/b?q=1')).toBe('www.example.com');
    expect(normalizeHostname('example.com:8080')).toBe('example.com');
    expect(normalizeHostname('not a host')).toBeNull();
    expect(normalizeHostname(42)).toBeNull();
    // IDN 域名与浏览器实际返回的 punycode 保持一致
    expect(normalizeHostname('例え.jp')).toBe('xn--r8jz45g.jp');
    expect(normalizeHostname('https://例え.jp/路径')).toBe('xn--r8jz45g.jp');
  });

  it('matches a host against a rule and its subdomains', () => {
    expect(hostMatchesRule('a.example.com', 'example.com')).toBe(true);
    expect(hostMatchesRule('example.com', 'example.com')).toBe(true);
    expect(hostMatchesRule('example.com.evil.com', 'example.com')).toBe(false);
    expect(hostMatchesRule('EXAMPLE.com', 'example.com')).toBe(true);
    expect(hostMatchesRule('a.example.com', '*.example.com')).toBe(true);
  });
});

describe('site modes', () => {
  it('adds, switches and removes a rule', () => {
    const off = setSiteMode(DEFAULT_SETTINGS, 'a.com', 'off');
    expect(getSiteMode(off, 'a.com')).toBe('off');

    const always = setSiteMode(off, 'a.com', 'always');
    expect(getSiteMode(always, 'a.com')).toBe('always');
    expect(always.siteRules.excluded).toEqual([]);

    expect(setSiteMode(always, 'a.com', 'default').siteRules).toEqual({
      excluded: [],
      alwaysShow: [],
    });
  });

  it('treats subdomains as covered by a parent rule', () => {
    const settings = setSiteMode(DEFAULT_SETTINGS, 'example.com', 'off');
    expect(getSiteMode(settings, 'docs.example.com')).toBe('off');
  });

  it('lets off win when the host is in both lists', () => {
    const settings: Settings = {
      ...DEFAULT_SETTINGS,
      siteRules: { excluded: ['a.com'], alwaysShow: ['a.com'] },
    };
    expect(getSiteMode(settings, 'a.com')).toBe('off');
  });

  it('throws when the rule limit is reached', () => {
    const full: Settings = {
      ...DEFAULT_SETTINGS,
      siteRules: {
        excluded: Array.from({ length: MAX_SITE_RULES }, (_, i) => `s${i}.test`),
        alwaysShow: [],
      },
    };
    expect(() => setSiteMode(full, 'one-more.test', 'off')).toThrow(SiteRuleLimitError);
    // 已经在列表里的站点重新设置不受上限影响。
    expect(() => setSiteMode(full, 's0.test', 'off')).not.toThrow();
  });

  it('counts the limit across both lists', () => {
    const full: Settings = {
      ...DEFAULT_SETTINGS,
      siteRules: {
        excluded: Array.from({ length: 75 }, (_, i) => `a${i}.test`),
        alwaysShow: Array.from({ length: 75 }, (_, i) => `b${i}.test`),
      },
    };
    expect(() => setSiteMode(full, 'one-more.test', 'always')).toThrow(SiteRuleLimitError);
  });
});
