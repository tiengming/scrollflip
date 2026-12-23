import type { Translate } from '@src/core/i18n';
import { DEFAULT_SETTINGS, type Settings } from '@src/core/settings/schema';
import { ThemeIcon } from '@src/fab/icons';
import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { Section } from './controls';

const REPO_URL = 'https://github.com/tiengming/scrollflip';

export interface AboutSectionProps {
  settings: Settings;
  replace(settings: Settings): void;
  version?: string;
  translate: Translate;
}

export function AboutSection({
  settings,
  replace,
  version,
  translate,
}: AboutSectionProps): JSX.Element {
  const [confirming, setConfirming] = useState(false);

  return (
    <Section title={translate('section_about')}>
      <div class="sf-about__hero">
        <span class="sf-about__mark" aria-hidden="true">
          <ThemeIcon theme={settings.theme} direction="up" />
        </span>
        <div class="sf-about__identity">
          <p class="sf-about__name">ScrollFlip</p>
          <p class="sf-about__tagline">{translate('about_tagline')}</p>
        </div>
        {version && <span class="sf-about__version">{translate('about_version', [version])}</span>}
      </div>

      <div class="sf-about__block">
        <h3>{translate('about_privacy_title')}</h3>
        <p>{translate('about_privacy_body')}</p>
      </div>

      <div class="sf-about__block">
        <h3>{translate('about_craft_title')}</h3>
        <p>{translate('about_craft_body')}</p>
      </div>

      <a class="sf-button sf-about__link" href={REPO_URL} target="_blank" rel="noreferrer noopener">
        {translate('about_repo')}
      </a>

      <div class="sf-about__reset">
        {confirming ? (
          <>
            <p class="sf-about__confirm">{translate('reset_confirm')}</p>
            <div class="sf-about__actions">
              <button
                type="button"
                class="sf-button sf-button--danger"
                onClick={() => {
                  replace(DEFAULT_SETTINGS);
                  setConfirming(false);
                }}
              >
                {translate('reset_confirm_action')}
              </button>
              <button type="button" class="sf-button" onClick={() => setConfirming(false)}>
                {translate('cancel')}
              </button>
            </div>
          </>
        ) : (
          <button type="button" class="sf-button" onClick={() => setConfirming(true)}>
            {translate('reset_settings')}
          </button>
        )}
      </div>
    </Section>
  );
}
