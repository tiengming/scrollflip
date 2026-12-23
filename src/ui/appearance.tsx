import type { Translate } from '@src/core/i18n';
import type { PartialDeep, Settings } from '@src/core/settings/schema';
import type { JSX } from 'preact';
import { Field, Section, Segmented } from './controls';
import { IntensityPicker } from './IntensityPicker';
import { ThemeGrid } from './ThemeGrid';

export interface AppearanceSectionProps {
  settings: Settings;
  update(patch: PartialDeep<Settings>): void;
  translate: Translate;
}

export function AppearanceSection({
  settings,
  update,
  translate,
}: AppearanceSectionProps): JSX.Element {
  return (
    <Section title={translate('section_appearance')}>
      <Field label={translate('theme_label')}>
        <ThemeGrid
          value={settings.theme}
          onChange={(theme) => update({ theme })}
          translate={translate}
        />
      </Field>

      <Field label={translate('color_scheme_label')}>
        <Segmented
          name={translate('color_scheme_label')}
          value={settings.colorScheme}
          onChange={(colorScheme) => update({ colorScheme })}
          options={[
            { value: 'auto', label: translate('scheme_auto') },
            { value: 'light', label: translate('scheme_light') },
            { value: 'dark', label: translate('scheme_dark') },
          ]}
        />
      </Field>

      <Field label={translate('intensity_label')}>
        <IntensityPicker
          value={settings.intensity}
          theme={settings.theme}
          onChange={(intensity) => update({ intensity })}
          translate={translate}
        />
      </Field>

      <Field label={translate('size_label')}>
        <Segmented
          name={translate('size_label')}
          value={settings.size}
          onChange={(size) => update({ size })}
          options={[
            { value: 'sm', label: translate('size_small') },
            { value: 'md', label: translate('size_medium') },
            { value: 'lg', label: translate('size_large') },
          ]}
        />
      </Field>
    </Section>
  );
}
