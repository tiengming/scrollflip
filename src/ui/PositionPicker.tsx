import type { Translate } from '@src/core/i18n';
import type { Position } from '@src/core/settings/schema';
import type { Corner } from '@src/core/theme/themes';
import type { JSX } from 'preact';
import { Slider } from './controls';

const CORNER_ORDER: readonly Corner[] = ['tl', 'tr', 'bl', 'br'];

export interface PositionPickerProps {
  value: Position;
  onChange(patch: Partial<Position>): void;
  translate: Translate;
}

export function PositionPicker({ value, onChange, translate }: PositionPickerProps): JSX.Element {
  return (
    <div class="sf-position">
      <div class="sf-position__corners" role="radiogroup" aria-label={translate('position_label')}>
        {CORNER_ORDER.map((corner) => (
          // biome-ignore lint/a11y/useSemanticElements: ARIA radiogroup pattern with roving focus
          <button
            key={corner}
            type="button"
            role="radio"
            aria-checked={value.corner === corner}
            class="sf-position__corner"
            data-active={value.corner === corner}
            onClick={() => onChange({ corner })}
          >
            <span class="sf-position__glyph" data-corner={corner} aria-hidden="true">
              <span class="sf-position__dot" />
            </span>
            {translate(`corner_${corner}`)}
          </button>
        ))}
      </div>
      <div class="sf-position__sliders">
        <Slider
          label={translate('offset_x')}
          value={value.offsetX}
          min={8}
          max={64}
          onChange={(offsetX) => onChange({ offsetX })}
          formatValue={(offset) => `${offset} px`}
        />
        <Slider
          label={translate('offset_y')}
          value={value.offsetY}
          min={8}
          max={64}
          onChange={(offsetY) => onChange({ offsetY })}
          formatValue={(offset) => `${offset} px`}
        />
      </div>
    </div>
  );
}
