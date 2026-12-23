import type { Translate } from '@src/core/i18n';
import { DEFAULT_SETTINGS, type PartialDeep, type Settings } from '@src/core/settings/schema';
import type { JSX } from 'preact';
import { Field, Section, Segmented, Toggle } from './controls';
import { PositionPicker } from './PositionPicker';
import { ShortcutRecorder } from './ShortcutRecorder';

export interface BehaviorSectionProps {
  settings: Settings;
  update(patch: PartialDeep<Settings>): void;
  translate: Translate;
}

export function BehaviorSection({
  settings,
  update,
  translate,
}: BehaviorSectionProps): JSX.Element {
  return (
    <Section title={translate('section_behavior')}>
      <Field label={translate('auto_hide_label')}>
        <Segmented
          name={translate('auto_hide_label')}
          value={settings.autoHide.mode}
          onChange={(mode) => update({ autoHide: { mode } })}
          options={[
            { value: 'always', label: translate('auto_hide_always') },
            { value: 'auto', label: translate('auto_hide_auto') },
            { value: 'minimal', label: translate('auto_hide_minimal') },
          ]}
        />
        <Toggle
          checked={settings.autoHide.hideAtTop}
          label={translate('auto_hide_at_top')}
          onChange={(hideAtTop) => update({ autoHide: { hideAtTop } })}
        />
      </Field>

      <Field label={translate('scroll_animation_label')}>
        <Segmented
          name={translate('scroll_animation_label')}
          value={settings.scrollAnimation}
          onChange={(scrollAnimation) => update({ scrollAnimation })}
          options={[
            { value: 'instant', label: translate('scroll_instant') },
            { value: 'snappy', label: translate('scroll_snappy') },
            { value: 'smooth', label: translate('scroll_smooth') },
            { value: 'glide', label: translate('scroll_glide') },
          ]}
        />
      </Field>

      <Field label={translate('position_label')}>
        <PositionPicker
          value={settings.position}
          onChange={(patch) => update({ position: patch })}
          translate={translate}
        />
      </Field>

      <Field label={translate('progress_ring_label')}>
        <Toggle
          checked={settings.showProgressRing}
          label={translate('progress_ring_label')}
          onChange={(showProgressRing) => update({ showProgressRing })}
        />
      </Field>

      <Field label={translate('tooltip_label')}>
        <Toggle
          checked={settings.showTooltip}
          label={translate('tooltip_label')}
          onChange={(showTooltip) => update({ showTooltip })}
        />
      </Field>

      <Field label={translate('reduced_motion_label')}>
        <Toggle
          checked={settings.respectReducedMotion}
          label={translate('reduced_motion_label')}
          onChange={(respectReducedMotion) => update({ respectReducedMotion })}
        />
      </Field>
    </Section>
  );
}

export function ShortcutsSection({
  settings,
  update,
  translate,
}: BehaviorSectionProps): JSX.Element {
  return (
    <Section title={translate('section_shortcuts')}>
      <Field label={translate('shortcuts_enabled')}>
        <Toggle
          checked={settings.shortcuts.enabled}
          label={translate('shortcuts_enabled')}
          onChange={(enabled) => update({ shortcuts: { enabled } })}
        />
      </Field>

      <Field label={translate('shortcut_to_top')}>
        <ShortcutRecorder
          label={translate('shortcut_to_top')}
          value={settings.shortcuts.toTop}
          defaultValue={DEFAULT_SETTINGS.shortcuts.toTop}
          onChange={(toTop) => update({ shortcuts: { toTop } })}
          onClear={() => update({ shortcuts: { toTop: '' } })}
          translate={translate}
        />
      </Field>

      <Field label={translate('shortcut_to_bottom')}>
        <ShortcutRecorder
          label={translate('shortcut_to_bottom')}
          value={settings.shortcuts.toBottom}
          defaultValue={DEFAULT_SETTINGS.shortcuts.toBottom}
          onChange={(toBottom) => update({ shortcuts: { toBottom } })}
          onClear={() => update({ shortcuts: { toBottom: '' } })}
          translate={translate}
        />
      </Field>
    </Section>
  );
}
