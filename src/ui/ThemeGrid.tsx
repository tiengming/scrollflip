import type { Translate } from '@src/core/i18n';
import { THEME_IDS, type ThemeId } from '@src/core/theme/themes';
import { ThemeIcon } from '@src/fab/icons';
import type { JSX } from 'preact';

export interface ThemeGridProps {
  value: ThemeId;
  onChange(theme: ThemeId): void;
  translate: Translate;
}

export function ThemeGrid({ value, onChange, translate }: ThemeGridProps): JSX.Element {
  return (
    <div class="sf-theme-grid" role="radiogroup" aria-label={translate('theme_label')}>
      {THEME_IDS.map((theme) => (
        // biome-ignore lint/a11y/useSemanticElements: ARIA radiogroup pattern with roving focus
        <button
          key={theme}
          type="button"
          role="radio"
          aria-checked={value === theme}
          class="sf-theme-card"
          data-theme={theme}
          onClick={() => onChange(theme)}
        >
          <span class="sf-theme-card__icons" aria-hidden="true">
            <span class="sf-theme-card__icon">
              <ThemeIcon theme={theme} direction="up" />
            </span>
            <span class="sf-theme-card__icon sf-theme-card__icon--down">
              <ThemeIcon theme={theme} direction="down" />
            </span>
          </span>
          <span class="sf-theme-card__name">{translate(`theme_${theme}`)}</span>
        </button>
      ))}
    </div>
  );
}
