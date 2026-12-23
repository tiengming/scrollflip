import { hostMatchesRule, normalizeHostname } from './host';
import { MAX_SITE_RULES, type Settings } from './schema';

export { hostMatchesRule, normalizeHostname };

export type SiteMode = 'default' | 'off' | 'always';

export class SiteRuleLimitError extends Error {
  constructor() {
    super(`At most ${MAX_SITE_RULES} site rules are allowed`);
    this.name = 'SiteRuleLimitError';
  }
}

export function getSiteMode(settings: Settings, host: string): SiteMode {
  const normalized = normalizeHostname(host);
  if (!normalized) return 'default';
  if (settings.siteRules.excluded.some((rule) => hostMatchesRule(normalized, rule))) return 'off';
  if (settings.siteRules.alwaysShow.some((rule) => hostMatchesRule(normalized, rule)))
    return 'always';
  return 'default';
}

export function setSiteMode(settings: Settings, host: string, mode: SiteMode): Settings {
  const normalized = normalizeHostname(host);
  if (!normalized) return settings;

  const excluded = settings.siteRules.excluded.filter((rule) => rule !== normalized);
  const alwaysShow = settings.siteRules.alwaysShow.filter((rule) => rule !== normalized);

  if (mode !== 'default') {
    if (excluded.length + alwaysShow.length >= MAX_SITE_RULES) throw new SiteRuleLimitError();
    const target = mode === 'off' ? excluded : alwaysShow;
    target.push(normalized);
    target.sort();
  }

  return { ...settings, siteRules: { excluded, alwaysShow } };
}
