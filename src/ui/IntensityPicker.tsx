import type { Translate } from '@src/core/i18n';
import { INTENSITY_IDS, type Intensity, type ThemeId } from '@src/core/theme/themes';
import { ThemeIcon } from '@src/fab/icons';
import type { JSX } from 'preact';

export interface IntensityPickerProps {
  value: Intensity;
  theme: ThemeId;
  onChange(intensity: Intensity): void;
  translate: Translate;
}

export function IntensityPicker({
  value,
  theme,
  onChange,
  translate,
}: IntensityPickerProps): JSX.Element {
  return (
    <div class="sf-intensity-grid" role="radiogroup" aria-label={translate('intensity_label')}>
      {INTENSITY_IDS.map((intensity) => (
        // biome-ignore lint/a11y/useSemanticElements: ARIA radiogroup pattern with roving focus
        <button
          key={intensity}
          type="button"
          role="radio"
          aria-checked={value === intensity}
          class="sf-intensity-card"
          data-intensity={intensity}
          onClick={() => onChange(intensity)}
        >
          <span class="sf-intensity-card__demo" aria-hidden="true">
            <span class="sf-intensity-card__arrow sf-intensity-card__arrow--up">
              <ThemeIcon theme={theme} direction="up" />
            </span>
            <span class="sf-intensity-card__arrow sf-intensity-card__arrow--down">
              <ThemeIcon theme={theme} direction="down" />
            </span>
          </span>
          <span class="sf-intensity-card__name">{translate(`intensity_${intensity}`)}</span>
        </button>
      ))}
    </div>
  );
}
