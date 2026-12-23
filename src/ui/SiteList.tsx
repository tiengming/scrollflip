import type { Translate } from '@src/core/i18n';
import { MAX_SITE_RULES, type PartialDeep, type Settings } from '@src/core/settings/schema';
import { normalizeHostname, SiteRuleLimitError, setSiteMode } from '@src/core/settings/sites';
import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { Section } from './controls';

type SiteListKind = 'excluded' | 'alwaysShow';
type SiteError = 'invalid' | 'duplicate' | 'limit' | null;

export interface SiteListProps {
  title: string;
  hosts: readonly string[];
  limit: number;
  onAdd(host: string): void;
  onRemove(host: string): void;
  translate: Translate;
}

export function SiteList({
  title,
  hosts,
  limit,
  onAdd,
  onRemove,
  translate,
}: SiteListProps): JSX.Element {
  const [input, setInput] = useState('');
  const [error, setError] = useState<SiteError>(null);

  const submit = (event: Event): void => {
    event.preventDefault();
    const host = normalizeHostname(input);
    if (!host) {
      setError('invalid');
      return;
    }
    if (hosts.includes(host)) {
      setError('duplicate');
      return;
    }
    if (hosts.length >= limit) {
      setError('limit');
      return;
    }
    setError(null);
    setInput('');
    onAdd(host);
  };

  const errorMessage =
    error === 'invalid'
      ? translate('site_invalid')
      : error === 'duplicate'
        ? translate('site_duplicate')
        : error === 'limit'
          ? translate('site_limit', [String(limit)])
          : null;

  return (
    <div class="sf-site-list">
      <h3 class="sf-site-list__title">{title}</h3>
      <form class="sf-site-list__form" onSubmit={submit}>
        <input
          class="sf-site-list__input"
          aria-label={title}
          placeholder={translate('site_add_placeholder')}
          value={input}
          onInput={(event) => {
            setInput(event.currentTarget.value);
            if (error) setError(null);
          }}
        />
        <button type="submit" class="sf-button">
          {translate('site_add')}
        </button>
      </form>
      {errorMessage && (
        <p class="sf-site-list__error" role="alert">
          {errorMessage}
        </p>
      )}
      <ul class="sf-site-list__items">
        {hosts.map((host) => (
          <li key={host} class="sf-site-list__item">
            <span class="sf-site-list__host">{host}</span>
            <button
              type="button"
              class="sf-site-list__remove"
              aria-label={translate('site_remove', [host])}
              onClick={() => onRemove(host)}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface SitesSectionProps {
  settings: Settings;
  update(patch: PartialDeep<Settings>): void;
  translate: Translate;
}

export function SitesSection({ settings, update, translate }: SitesSectionProps): JSX.Element {
  const add =
    (kind: SiteListKind) =>
    (host: string): void => {
      try {
        const next = setSiteMode(settings, host, kind === 'excluded' ? 'off' : 'always');
        update({ siteRules: next.siteRules });
      } catch (error) {
        if (!(error instanceof SiteRuleLimitError)) throw error;
      }
    };

  const remove =
    (kind: SiteListKind) =>
    (host: string): void => {
      update({
        siteRules: {
          ...settings.siteRules,
          [kind]: settings.siteRules[kind].filter((entry) => entry !== host),
        },
      });
    };

  return (
    <Section title={translate('section_sites')}>
      <SiteList
        title={translate('sites_excluded_title')}
        hosts={settings.siteRules.excluded}
        limit={MAX_SITE_RULES}
        onAdd={add('excluded')}
        onRemove={remove('excluded')}
        translate={translate}
      />
      <SiteList
        title={translate('sites_always_title')}
        hosts={settings.siteRules.alwaysShow}
        limit={MAX_SITE_RULES}
        onAdd={add('alwaysShow')}
        onRemove={remove('alwaysShow')}
        translate={translate}
      />
    </Section>
  );
}
