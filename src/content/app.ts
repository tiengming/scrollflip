import { createTranslator, type Translate } from '@src/core/i18n';
import type { SiteInfoResponse } from '@src/core/messaging';
import { ScrollEngine } from '@src/core/scroll/engine';
import type { Settings } from '@src/core/settings/schema';
import { getSiteMode } from '@src/core/settings/sites';
import type { SettingsStore } from '@src/core/settings/store';
import { matchesShortcut, parseShortcut } from '@src/core/shortcuts';
import {
  type EnginePort,
  FabController,
  type FabControllerDeps,
  type SettingsPort,
} from '@src/fab/controller';
import { createFabHost, type FabHandlers } from '@src/fab/ShadowHost';
import { resolveColorScheme } from '@src/fab/scheme';
import type { FabViewState } from '@src/fab/types';

export interface ContentEnginePort extends EnginePort {
  start(): void;
  stop(): void;
}

export interface ContentHostPort {
  setSettings(settings: Settings, scheme: 'light' | 'dark'): void;
  setView(view: FabViewState): void;
  destroy(): void;
}

export interface ContentControllerPort {
  start(): void;
  stop(): void;
  activate(): void;
  secondary(): void;
  goToTop(): void;
  goToBottom(): void;
  setHovered(hovered: boolean): void;
  setFocused(focused: boolean): void;
}

export interface ContentAppDeps {
  doc: Document;
  win: Window;
  store: SettingsStore;
  translate?: Translate;
  locale?: string;
  resolveScheme?: (settings: Settings) => 'light' | 'dark';
  makeEngine?: (args: { doc: Document; win: Window }) => ContentEnginePort;
  makeHost?: (doc: Document, settings: Settings, handlers: FabHandlers) => ContentHostPort;
  makeController?: (deps: FabControllerDeps) => ContentControllerPort;
}

export interface ContentApp {
  start(): Promise<void>;
  stop(): void;
  getSiteInfo(): SiteInfoResponse;
  handleSettingsChange(settings: Settings): void;
}

export function isTopFrame(win: { readonly top: unknown }): boolean {
  return win.top === win;
}

export function createContentApp(deps: ContentAppDeps): ContentApp {
  const { doc, win, store } = deps;
  const translate = deps.translate ?? createTranslator(() => null);
  const locale = deps.locale ?? doc.documentElement.lang ?? 'en';
  const resolveScheme =
    deps.resolveScheme ?? ((settings) => resolveColorScheme(settings.colorScheme, doc, win));
  const makeEngine =
    deps.makeEngine ?? (({ doc: d, win: w }) => new ScrollEngine({ doc: d, win: w }));
  const makeHost =
    deps.makeHost ?? ((d, settings, handlers) => createFabHost(d, settings, handlers));
  const makeController =
    deps.makeController ?? ((controllerDeps) => new FabController(controllerDeps));

  let settings: Settings = store.get();
  let currentHost = win.location.hostname;
  let mounted = false;
  let stopped = false;
  let engine: ContentEnginePort | null = null;
  let host: ContentHostPort | null = null;
  let controller: ContentControllerPort | null = null;
  let unsubscribeEngine: (() => void) | null = null;
  let unsubscribeStore: (() => void) | null = null;
  const settingsListeners = new Set<(settings: Settings) => void>();

  const effectiveSettings = (): Settings =>
    getSiteMode(settings, currentHost) === 'always'
      ? { ...settings, autoHide: { ...settings.autoHide, mode: 'always' } }
      : settings;

  const settingsPort: SettingsPort = {
    get: () => effectiveSettings(),
    subscribe(listener) {
      settingsListeners.add(listener);
      return () => settingsListeners.delete(listener);
    },
  };

  const update = (): void => {
    const next = effectiveSettings();
    host?.setSettings(next, resolveScheme(next));
    for (const listener of [...settingsListeners]) listener(next);
  };

  const mount = (): void => {
    if (mounted || stopped) return;
    mounted = true;

    engine = makeEngine({ doc, win });
    controller = makeController({
      engine,
      settings: settingsPort,
      translate,
      locale,
      prefersReducedMotion: () => win.matchMedia('(prefers-reduced-motion: reduce)').matches,
      onChange: (view) => host?.setView(view),
    });
    host = makeHost(doc, effectiveSettings(), {
      onActivate: () => controller?.activate(),
      onSecondary: () => controller?.secondary(),
      onHoverChange: (hovered) => controller?.setHovered(hovered),
      onFocusChange: (focused) => controller?.setFocused(focused),
    });
    host.setSettings(effectiveSettings(), resolveScheme(effectiveSettings()));

    controller.start();
    engine.start();
    unsubscribeEngine = engine.subscribe(() => {
      const hostname = win.location.hostname;
      if (hostname === currentHost) return;
      currentHost = hostname;
      evaluate();
    });
  };

  const unmount = (): void => {
    if (!mounted) return;
    mounted = false;
    unsubscribeEngine?.();
    unsubscribeEngine = null;
    controller?.stop();
    controller = null;
    engine?.stop();
    engine = null;
    host?.destroy();
    host = null;
  };

  const evaluate = (): void => {
    const shouldMount = settings.enabled && getSiteMode(settings, currentHost) !== 'off';
    if (shouldMount && !mounted) mount();
    else if (!shouldMount && mounted) unmount();
    else if (mounted) update();
  };

  const handleSettingsChange = (next: Settings): void => {
    settings = next;
    evaluate();
  };

  const onPopState = (): void => {
    const hostname = win.location.hostname;
    if (hostname === currentHost) return;
    currentHost = hostname;
    evaluate();
  };

  const onKeyDown = (event: Event): void => {
    if (!mounted || !settings.shortcuts.enabled) return;
    const keyboard = event as KeyboardEvent;
    const target = keyboard.target;
    if (target instanceof Element) {
      if (target.matches('input, textarea, select')) return;
      if ((target as HTMLElement).isContentEditable) return;
    }

    const toTop = parseShortcut(settings.shortcuts.toTop);
    if (toTop && matchesShortcut(keyboard, toTop)) {
      event.preventDefault();
      controller?.goToTop();
      return;
    }

    const toBottom = parseShortcut(settings.shortcuts.toBottom);
    if (toBottom && matchesShortcut(keyboard, toBottom)) {
      event.preventDefault();
      controller?.goToBottom();
    }
  };

  return {
    async start() {
      await store.whenReady();
      if (stopped) return;
      settings = store.get();
      currentHost = win.location.hostname;
      unsubscribeStore = store.subscribe(handleSettingsChange);
      win.addEventListener('popstate', onPopState);
      win.addEventListener('keydown', onKeyDown);
      evaluate();
    },
    stop() {
      stopped = true;
      unsubscribeStore?.();
      unsubscribeStore = null;
      win.removeEventListener('popstate', onPopState);
      win.removeEventListener('keydown', onKeyDown);
      unmount();
      settingsListeners.clear();
    },
    getSiteInfo: () => ({ host: currentHost, mode: getSiteMode(settings, currentHost) }),
    handleSettingsChange,
  };
}
