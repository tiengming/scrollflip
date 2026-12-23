import type { Settings } from '@src/core/settings/schema';
import type { JSX } from 'preact';
import { useMemo } from 'preact/hooks';
import { ThemeIcon } from './icons';
import type { FabViewState } from './types';
import { useLongPress } from './useLongPress';

export interface FabSurfaceProps {
  settings: Settings;
  scheme: 'light' | 'dark';
  view: FabViewState;
  positioning?: 'fixed' | 'absolute';
  onActivate(): void;
  onSecondary(): void;
  onHoverChange(hovered: boolean): void;
  onFocusChange(focused: boolean): void;
}

let gradientSeq = 0;

const RING_PATH_LENGTH = 100;

export function FabSurface({
  settings,
  scheme,
  view,
  positioning = 'fixed',
  onActivate,
  onSecondary,
  onHoverChange,
  onFocusChange,
}: FabSurfaceProps): JSX.Element {
  const gradientId = useMemo(() => `sf-ring-gradient-${++gradientSeq}`, []);
  const dashOffset = Math.round((1 - view.progress) * RING_PATH_LENGTH * 10) / 10;
  const press = useLongPress({
    onActivate: () => {
      if (view.visible) onActivate();
    },
    onSecondary: () => {
      if (view.visible) onSecondary();
    },
  });

  const style = `--sf-user-offset-x: ${settings.position.offsetX}px; --sf-user-offset-y: ${settings.position.offsetY}px;`;

  return (
    <div
      class="sf-surface"
      data-theme={settings.theme}
      data-intensity={settings.intensity}
      data-size={settings.size}
      data-corner={settings.position.corner}
      data-scheme={scheme}
      data-positioning={positioning}
      data-visible={view.visible ? 'true' : 'false'}
      data-icon={view.icon}
      data-motion={settings.respectReducedMotion ? 'auto' : 'full'}
      aria-hidden={view.visible ? undefined : 'true'}
      style={style}
    >
      <button
        type="button"
        class="sf-fab"
        aria-label={view.actionLabel}
        aria-description={view.ringVisible ? view.tooltipText : undefined}
        tabIndex={view.visible ? 0 : -1}
        {...press}
        onPointerEnter={() => onHoverChange(true)}
        onPointerLeave={(event) => {
          onHoverChange(false);
          press.onPointerLeave(event);
        }}
        onFocus={() => onFocusChange(true)}
        onBlur={() => onFocusChange(false)}
      >
        <span class="sf-halo" aria-hidden="true" />
        {view.ringVisible && (
          <svg class="sf-ring" viewBox="0 0 48 48" aria-hidden="true">
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" class="sf-ring__stop-start" />
                <stop offset="1" class="sf-ring__stop-end" />
              </linearGradient>
            </defs>
            <circle class="sf-ring__track" cx="24" cy="24" r="22" pathLength={RING_PATH_LENGTH} />
            <circle
              class="sf-ring__progress"
              cx="24"
              cy="24"
              r="22"
              pathLength={RING_PATH_LENGTH}
              stroke={`url(#${gradientId})`}
              style={`--sf-progress: ${view.progress}; --sf-dash-offset: ${dashOffset}`}
            />
          </svg>
        )}
        <span class="sf-icon" aria-hidden="true">
          <span class="sf-icon__up">
            <ThemeIcon theme={settings.theme} direction="up" />
          </span>
          <span class="sf-icon__down">
            <ThemeIcon theme={settings.theme} direction="down" />
          </span>
        </span>
        {view.pulseKey > 0 && <span key={view.pulseKey} class="sf-pulse" aria-hidden="true" />}
      </button>
      {settings.showTooltip && view.visible && (
        <span class="sf-tooltip" aria-hidden="true">
          {view.tooltipText}
        </span>
      )}
    </div>
  );
}
