import type { Translate } from '@src/core/i18n';
import type { PartialDeep, Settings } from '@src/core/settings/schema';
import type { SettingsStore } from '@src/core/settings/store';
import { ThemeIcon } from '@src/fab/icons';
import { AboutSection } from '@src/ui/about';
import { AppearanceSection } from '@src/ui/appearance';
import { BehaviorSection, ShortcutsSection } from '@src/ui/behavior';
import { PreviewStage } from '@src/ui/PreviewStage';
import { SitesSection } from '@src/ui/SiteList';
import { useSettings } from '@src/ui/useSettings';
import type { JSX } from 'preact';
import { useLayoutEffect, useState } from 'preact/hooks';

type SectionId = 'appearance' | 'behavior' | 'shortcuts' | 'sites' | 'about';

const SECTIONS: ReadonlyArray<{ id: SectionId; labelKey: string }> = [
  { id: 'appearance', labelKey: 'section_appearance' },
  { id: 'behavior', labelKey: 'section_behavior' },
  { id: 'shortcuts', labelKey: 'section_shortcuts' },
  { id: 'sites', labelKey: 'section_sites' },
  { id: 'about', labelKey: 'section_about' },
];

export interface AppProps {
  store: SettingsStore;
  translate?: Translate;
  locale?: string;
  version?: string;
}

export function App({
  store,
  translate = (key) => key,
  locale = 'en',
  version,
}: AppProps): JSX.Element {
  const settings = useSettings(store);
  const [section, setSection] = useState<SectionId>('appearance');

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = settings.theme;
    root.dataset.intensity = settings.intensity;
    if (settings.colorScheme === 'auto') delete root.dataset.scheme;
    else root.dataset.scheme = settings.colorScheme;
  }, [settings.theme, settings.intensity, settings.colorScheme]);

  const update = (patch: PartialDeep<Settings>): void => {
    void store.update(patch).catch((error: unknown) => {
      console.error('ScrollFlip: failed to save settings', error);
    });
  };

  const onTabKeyDown = (event: KeyboardEvent): void => {
    const index = SECTIONS.findIndex((entry) => entry.id === section);
    let next: number | null = null;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      next = (index + 1) % SECTIONS.length;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      next = (index - 1 + SECTIONS.length) % SECTIONS.length;
    }
    if (next === null) return;
    event.preventDefault();
    const entry = SECTIONS[next];
    if (entry) setSection(entry.id);
  };

  return (
    <div class="sf-options">
      <header class="sf-options__header">
        <h1 class="sf-options__title">
          <span class="sf-options__mark" aria-hidden="true">
            <ThemeIcon theme={settings.theme} direction="up" />
          </span>
          ScrollFlip
        </h1>
      </header>

      <div class="sf-options__layout">
        <div
          class="sf-options__nav"
          role="tablist"
          aria-orientation="vertical"
          aria-label={translate('options_title')}
        >
          {SECTIONS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              id={`tab-${entry.id}`}
              aria-selected={section === entry.id}
              aria-controls={`panel-${entry.id}`}
              tabIndex={section === entry.id ? 0 : -1}
              class="sf-options__tab"
              data-active={section === entry.id}
              onClick={() => setSection(entry.id)}
              onKeyDown={onTabKeyDown}
            >
              {translate(entry.labelKey)}
            </button>
          ))}
        </div>

        <main class="sf-options__panel">
          <div role="tabpanel" id={`panel-${section}`} aria-labelledby={`tab-${section}`}>
            {section === 'appearance' && (
              <AppearanceSection settings={settings} update={update} translate={translate} />
            )}
            {section === 'behavior' && (
              <BehaviorSection settings={settings} update={update} translate={translate} />
            )}
            {section === 'shortcuts' && (
              <ShortcutsSection settings={settings} update={update} translate={translate} />
            )}
            {section === 'sites' && (
              <SitesSection settings={settings} update={update} translate={translate} />
            )}
            {section === 'about' && (
              <AboutSection
                settings={settings}
                replace={(next) => update(next)}
                version={version}
                translate={translate}
              />
            )}
          </div>
        </main>

        <PreviewStage settings={settings} translate={translate} locale={locale} />
      </div>
    </div>
  );
}
