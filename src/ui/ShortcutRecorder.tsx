import type { Translate } from '@src/core/i18n';
import { shortcutFromEvent } from '@src/core/shortcuts';
import type { JSX } from 'preact';
import { useState } from 'preact/hooks';

export interface ShortcutRecorderProps {
  label: string;
  value: string;
  defaultValue: string;
  onChange(value: string): void;
  onClear(): void;
  translate: Translate;
}

export function ShortcutRecorder({
  label,
  value,
  defaultValue,
  onChange,
  onClear,
  translate,
}: ShortcutRecorderProps): JSX.Element {
  const [invalid, setInvalid] = useState(false);

  return (
    <div class="sf-shortcut">
      <input
        class="sf-shortcut__input"
        type="text"
        readOnly
        aria-label={label}
        aria-invalid={invalid}
        data-invalid={invalid}
        value={value}
        placeholder="—"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            setInvalid(false);
            onClear();
            return;
          }

          const combo = shortcutFromEvent(event);
          if (!combo) {
            if (event.key.length === 1) setInvalid(true);
            return;
          }

          event.preventDefault();
          setInvalid(false);
          onChange(combo);
        }}
        onBlur={() => setInvalid(false)}
      />
      <button
        type="button"
        class="sf-shortcut__reset"
        aria-label={translate('shortcut_reset')}
        onClick={() => onChange(defaultValue)}
      >
        ↺
      </button>
      {invalid && <p class="sf-shortcut__hint">{translate('shortcut_invalid')}</p>}
    </div>
  );
}
