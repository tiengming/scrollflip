import type { Translate } from '@src/core/i18n';
import type { SiteInfoResponse } from '@src/core/messaging';
import { MAX_SITE_RULES, type PartialDeep, type Settings } from '@src/core/settings/schema';
import {
  getSiteMode,
  type SiteMode,
  SiteRuleLimitError,
  setSiteMode,
} from '@src/core/settings/sites';
import type { SettingsStore } from '@src/core/settings/store';
import { INTENSITY_IDS, THEME_IDS } from '@src/core/theme/themes';
import { Segmented, Toggle } from '@src/ui/controls';
import { useSettings } from '@src/ui/useSettings';
import type { JSX } from 'preact';
import { useLayoutEffect, useState } from 'preact/hooks';

export interface PopupAppProps {
  store: SettingsStore;
  siteInfo: SiteInfoResponse | null;
  translate: Translate;
  openOptions(): void;
}

export function PopupApp({ store, siteInfo, translate, openOptions }: PopupAppProps): JSX.Element {
  const settings = useSettings(store);
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = settings.theme;
    root.dataset.intensity = settings.intensity;
    if (settings.colorScheme === 'auto') delete root.dataset.scheme;
    else root.dataset.scheme = settings.colorScheme;
    return () => {
      delete root.dataset.theme;
      delete root.dataset.intensity;
      delete root.dataset.scheme;
    };
  }, [settings.theme, settings.intensity, settings.colorScheme]);

  const update = (patch: PartialDeep<Settings>): void => {
    void store.update(patch).catch(() => undefined);
  };

  const changeSiteMode = (mode: SiteMode): void => {
    if (!siteInfo) return;
    try {
      update({ siteRules: setSiteMode(settings, siteInfo.host, mode).siteRules });
      setError(null);
    } catch (caught) {
      if (caught instanceof SiteRuleLimitError) {
        setError(translate('site_limit', [String(MAX_SITE_RULES)]));
      } else {
        throw caught;
      }
    }
  };

  return (
    <div class="sf-popup">
      <header class="sf-popup__header">
        <h1 class="sf-popup__title">{translate('popup_title')}</h1>
        <Toggle
          checked={settings.enabled}
          label={translate('popup_enabled')}
          onChange={(enabled) => update({ enabled })}
        />
      </header>

      <section class="sf-popup__section">
        {siteInfo ? (
          <>
            <span class="sf-popup__host">{siteInfo.host}</span>
            <Segmented
              name={translate('section_sites')}
              value={getSiteMode(settings, siteInfo.host)}
              onChange={changeSiteMode}
              options={[
                { value: 'default', label: translate('site_mode_default') },
                { value: 'off', label: translate('site_mode_off') },
                { value: 'always', label: translate('site_mode_always') },
              ]}
            />
            {error && <p class="sf-popup__error">{error}</p>}
          </>
        ) : (
          <p class="sf-popup__hint">{translate('site_unavailable')}</p>
        )}
      </section>

      <section class="sf-popup__section">
        <div class="sf-popup__themes" role="radiogroup" aria-label={translate('theme_label')}>
          {THEME_IDS.map((theme) => (
            // biome-ignore lint/a11y/useSemanticElements: ARIA radiogroup pattern with roving focus
            <button
              key={theme}
              type="button"
              role="radio"
              aria-checked={settings.theme === theme}
              aria-label={translate(`theme_${theme}`)}
              data-theme={theme}
              class="sf-swatch"
              onClick={() => update({ theme })}
            >
              <span class="sf-swatch__dot" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

      <section class="sf-popup__section">
        <Segmented
          name={translate('intensity_label')}
          value={settings.intensity}
          onChange={(intensity) => update({ intensity })}
          options={INTENSITY_IDS.map((intensity) => ({
            value: intensity,
            label: translate(`intensity_${intensity}`),
          }))}
        />
      </section>

      <button type="button" class="sf-button sf-popup__settings" onClick={openOptions}>
        {translate('open_settings')}
      </button>
    </div>
  );
}
