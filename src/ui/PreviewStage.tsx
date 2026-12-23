import { formatPercent, type Translate } from '@src/core/i18n';
import { ScrollEngine } from '@src/core/scroll/engine';
import type { Settings } from '@src/core/settings/schema';
import { FabController } from '@src/fab/controller';
import { FabSurface } from '@src/fab/FabSurface';
import { resolveColorScheme } from '@src/fab/scheme';
import type { FabViewState } from '@src/fab/types';
import type { JSX } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';

export interface PreviewStageProps {
  settings: Settings;
  translate: Translate;
  locale: string;
}

function initialView(settings: Settings, translate: Translate, locale: string): FabViewState {
  const actionLabel = translate('action_scroll_to_bottom');
  return {
    icon: 'down',
    progress: 0,
    visible: true,
    animating: false,
    zone: 'top',
    actionLabel,
    tooltipText: settings.showProgressRing
      ? translate('tooltip_progress', [actionLabel, formatPercent(0, locale)])
      : actionLabel,
    ringVisible: settings.showProgressRing,
    pulseKey: 0,
  };
}

export function PreviewStage({ settings, translate, locale }: PreviewStageProps): JSX.Element {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<FabController | null>(null);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const translateRef = useRef(translate);
  translateRef.current = translate;
  const localeRef = useRef(locale);
  localeRef.current = locale;

  const settingsListeners = useRef(new Set<(settings: Settings) => void>());
  const settingsPort = useMemo(
    () => ({
      get: () => settingsRef.current,
      subscribe: (listener: (settings: Settings) => void) => {
        settingsListeners.current.add(listener);
        return () => settingsListeners.current.delete(listener);
      },
    }),
    [],
  );

  const [view, setView] = useState<FabViewState>(() => initialView(settings, translate, locale));

  useEffect(() => {
    for (const listener of [...settingsListeners.current]) listener(settingsRef.current);
  }, [settings]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const engine = new ScrollEngine({ doc: document, win: window, preferredTarget: scroller });
    const controller = new FabController({
      engine,
      settings: settingsPort,
      translate: (key, substitutions) => translateRef.current(key, substitutions),
      locale: localeRef.current,
      prefersReducedMotion: () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      onChange: setView,
    });
    controllerRef.current = controller;

    controller.start();
    engine.start();

    return () => {
      controllerRef.current = null;
      controller.stop();
      engine.stop();
    };
  }, [settingsPort]);

  const scheme = resolveColorScheme(settings.colorScheme, document, window);

  return (
    <aside class="sf-preview" aria-label={translate('preview_title')}>
      <header class="sf-preview__header">
        <h2>{translate('preview_title')}</h2>
        <p>{translate('preview_hint')}</p>
      </header>
      <div class="sf-preview__stage">
        <div class="sf-preview__article" ref={scrollerRef} data-testid="preview-scroller">
          {Array.from({ length: 8 }, (_, group) => (
            <div class="sf-preview__group" key={group} aria-hidden="true">
              <span class="sf-preview__skeleton sf-preview__skeleton--title" />
              <span class="sf-preview__skeleton" />
              <span class="sf-preview__skeleton sf-preview__skeleton--medium" />
              <span class="sf-preview__skeleton" />
              <span class="sf-preview__skeleton sf-preview__skeleton--short" />
            </div>
          ))}
        </div>
        <FabSurface
          settings={settings}
          scheme={scheme}
          view={view}
          positioning="absolute"
          onActivate={() => controllerRef.current?.activate()}
          onSecondary={() => controllerRef.current?.secondary()}
          onHoverChange={(hovered) => controllerRef.current?.setHovered(hovered)}
          onFocusChange={(focused) => controllerRef.current?.setFocused(focused)}
        />
      </div>
    </aside>
  );
}
