import type { ComponentChildren, JSX } from 'preact';
import { useRef } from 'preact/hooks';

export interface FieldProps {
  label: string;
  hint?: string;
  children: ComponentChildren;
}

export function Field({ label, hint, children }: FieldProps): JSX.Element {
  return (
    <fieldset class="sf-field">
      <legend class="sf-field__legend">{label}</legend>
      {hint && <p class="sf-field__hint">{hint}</p>}
      <div class="sf-field__control">{children}</div>
    </fieldset>
  );
}

export interface ToggleProps {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onChange(checked: boolean): void;
}

export function Toggle({ checked, label, disabled, onChange }: ToggleProps): JSX.Element {
  return (
    <button
      type="button"
      role="switch"
      class="sf-toggle"
      aria-checked={checked}
      aria-label={label}
      data-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span class="sf-toggle__thumb" />
    </button>
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedProps<T extends string> {
  name: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange(value: T): void;
}

export function Segmented<T extends string>({
  name,
  value,
  options,
  onChange,
}: SegmentedProps<T>): JSX.Element {
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  const move = (delta: number): void => {
    const index = options.findIndex((option) => option.value === value);
    if (index < 0) return;
    const next = (index + delta + options.length) % options.length;
    const option = options[next];
    if (!option) return;
    onChange(option.value);
    buttons.current[next]?.focus();
  };

  return (
    <div class="sf-segmented" role="radiogroup" aria-label={name}>
      {options.map((option, index) => (
        // biome-ignore lint/a11y/useSemanticElements: ARIA radiogroup pattern with roving focus
        <button
          key={option.value}
          ref={(element) => {
            buttons.current[index] = element;
          }}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          tabIndex={option.value === value ? 0 : -1}
          class="sf-segmented__option"
          data-active={option.value === value}
          onClick={() => onChange(option.value)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
              event.preventDefault();
              move(1);
            } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
              event.preventDefault();
              move(-1);
            }
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  formatValue?(value: number): string;
  onChange(value: number): void;
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  formatValue,
  onChange,
}: SliderProps): JSX.Element {
  const clamp = (next: number): number => Math.min(max, Math.max(min, next));
  const emit = (event: Event): void => {
    const input = event.currentTarget as HTMLInputElement;
    const next = clamp(Number(input.value));
    if (next !== value) onChange(next);
  };

  return (
    <div class="sf-slider">
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onInput={emit}
        onChange={emit}
      />
      <output>{formatValue ? formatValue(value) : value}</output>
    </div>
  );
}

export interface SectionProps {
  title: string;
  description?: string;
  children: ComponentChildren;
}

export function Section({ title, description, children }: SectionProps): JSX.Element {
  return (
    <section class="sf-section">
      <header class="sf-section__header">
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </header>
      <div class="sf-section__body">{children}</div>
    </section>
  );
}
