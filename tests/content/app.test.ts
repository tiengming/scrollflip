import {
  type ContentControllerPort,
  type ContentEnginePort,
  type ContentHostPort,
  createContentApp,
  isTopFrame,
} from '@src/content/app';
import type { ScrollResult } from '@src/core/scroll/animator';
import type { ScrollSnapshot } from '@src/core/scroll/engine';
import { DEFAULT_SETTINGS, parseSettings, type Settings } from '@src/core/settings/schema';
import type { SettingsStore } from '@src/core/settings/store';
import type { FabControllerDeps } from '@src/fab/controller';
import type { FabViewState } from '@src/fab/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

class FakeStore implements SettingsStore {
  private value: Settings;
  private readonly listeners = new Set<(settings: Settings) => void>();

  constructor(initial: Settings = DEFAULT_SETTINGS) {
    this.value = initial;
  }

  get(): Settings {
    return this.value;
  }

  subscribe(listener: (settings: Settings) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  async update(patch: Partial<Settings>): Promise<Settings> {
    this.value = parseSettings({ ...this.value, ...patch });
    for (const listener of [...this.listeners]) listener(this.value);
    return this.value;
  }

  whenReady(): Promise<Settings> {
    return Promise.resolve(this.value);
  }

  setLocal(next: Settings): void {
    this.value = next;
  }
}

class FakeEngine implements ContentEnginePort {
  started = false;
  stopped = false;
  animating = false;
  lastScrollAt = 0;
  private readonly listeners = new Set<(snapshot: ScrollSnapshot) => void>();

  start(): void {
    this.started = true;
  }

  stop(): void {
    this.stopped = true;
  }

  subscribe(listener: (snapshot: ScrollSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(patch: Partial<ScrollSnapshot> = {}): void {
    const snapshot: ScrollSnapshot = {
      zone: 'top',
      progress: 0,
      animating: false,
      direction: 'idle',
      target: null,
      maxScroll: 0,
      lastScrollAt: 0,
      ...patch,
    };
    for (const listener of [...this.listeners]) listener(snapshot);
  }

  scrollToTop(): Promise<ScrollResult> {
    return Promise.resolve('done');
  }

  scrollToBottom(): Promise<ScrollResult> {
    return Promise.resolve('done');
  }

  cancel(): void {}
}

class FakeHost implements ContentHostPort {
  destroyed = false;
  readonly settings: Settings[] = [];
  readonly views: FabViewState[] = [];

  setSettings(settings: Settings): void {
    this.settings.push(settings);
  }

  setView(view: FabViewState): void {
    this.views.push(view);
  }

  destroy(): void {
    this.destroyed = true;
  }
}

class FakeController implements ContentControllerPort {
  started = false;
  stopped = false;
  readonly calls: string[] = [];

  start(): void {
    this.started = true;
  }

  stop(): void {
    this.stopped = true;
  }

  activate(): void {
    this.calls.push('activate');
  }

  secondary(): void {
    this.calls.push('secondary');
  }

  goToTop(): void {
    this.calls.push('top');
  }

  goToBottom(): void {
    this.calls.push('bottom');
  }

  setHovered(hovered: boolean): void {
    this.calls.push(`hover:${hovered}`);
  }

  setFocused(focused: boolean): void {
    this.calls.push(`focus:${focused}`);
  }
}

function fakeWindow(hostname: string): Window {
  const win = new EventTarget() as unknown as Window & { location: { hostname: string } };
  Object.defineProperty(win, 'location', {
    value: { hostname },
    writable: true,
    configurable: true,
  });
  Object.defineProperty(win, 'top', { value: win, configurable: true });
  Object.defineProperty(win, 'matchMedia', {
    value: () => ({ matches: false }),
    configurable: true,
  });
  return win;
}

describe('createContentApp', () => {
  let store: FakeStore;
  let win: Window;
  let engines: FakeEngine[];
  let hosts: FakeHost[];
  let controllers: FakeController[];
  let controllerDeps: FabControllerDeps[];
  let makeHost: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    store = new FakeStore();
    win = fakeWindow('start.test');
    engines = [];
    hosts = [];
    controllers = [];
    controllerDeps = [];
    makeHost = vi.fn(() => {
      const host = new FakeHost();
      hosts.push(host);
      return host;
    });
  });

  function createApp() {
    return createContentApp({
      doc: document,
      win,
      store,
      translate: (key) => `t:${key}`,
      makeEngine: () => {
        const engine = new FakeEngine();
        engines.push(engine);
        return engine;
      },
      makeHost: makeHost as unknown as (doc: Document, settings: Settings) => ContentHostPort,
      makeController: (deps) => {
        controllerDeps.push(deps);
        const controller = new FakeController();
        controllers.push(controller);
        return controller;
      },
    });
  }

  it('mounts, unmounts on site rules and remounts after SPA navigation', async () => {
    const app = createApp();
    await app.start();
    expect(makeHost).toHaveBeenCalledTimes(1);

    store.setLocal({
      ...DEFAULT_SETTINGS,
      siteRules: { excluded: ['start.test'], alwaysShow: [] },
    });
    app.handleSettingsChange(store.get());
    expect(hosts[0]?.destroyed).toBe(true);
    expect(controllers[0]?.stopped).toBe(true);
    expect(engines[0]?.stopped).toBe(true);

    (win.location as unknown as { hostname: string }).hostname = 'allowed.test';
    win.dispatchEvent(new Event('popstate'));
    expect(makeHost).toHaveBeenCalledTimes(2);
  });

  it('does not mount when disabled', async () => {
    store.setLocal({ ...DEFAULT_SETTINGS, enabled: false });
    const app = createApp();
    await app.start();
    expect(makeHost).not.toHaveBeenCalled();
  });

  it('reports the current site info', async () => {
    const app = createApp();
    await app.start();
    expect(app.getSiteInfo()).toEqual({ host: 'start.test', mode: 'default' });

    store.setLocal({
      ...DEFAULT_SETTINGS,
      siteRules: { excluded: ['start.test'], alwaysShow: [] },
    });
    app.handleSettingsChange(store.get());
    expect(app.getSiteInfo()).toEqual({ host: 'start.test', mode: 'off' });
  });

  it('forces always-show mode for the controller without persisting it', async () => {
    const app = createApp();
    await app.start();

    store.setLocal({
      ...DEFAULT_SETTINGS,
      siteRules: { excluded: [], alwaysShow: ['start.test'] },
    });
    app.handleSettingsChange(store.get());

    expect(controllerDeps[0]?.settings.get().autoHide.mode).toBe('always');
    expect(store.get().autoHide.mode).toBe('auto');
  });

  it('wires keyboard shortcuts and skips editable targets', async () => {
    const app = createApp();
    await app.start();
    const controller = controllers[0] as FakeController;

    win.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', altKey: true }));
    expect(controller.calls).toContain('top');
    win.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true }));
    expect(controller.calls).toContain('bottom');

    const before = controller.calls.length;
    const input = document.createElement('input');
    document.body.append(input);
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', altKey: true, bubbles: true }),
    );
    expect(controller.calls.length).toBe(before);
  });

  it('re-evaluates when an engine snapshot reveals a host change', async () => {
    store.setLocal({
      ...DEFAULT_SETTINGS,
      siteRules: { excluded: ['other.test'], alwaysShow: [] },
    });
    const app = createApp();
    await app.start();

    (win.location as unknown as { hostname: string }).hostname = 'other.test';
    engines[0]?.emit();
    expect(hosts[0]?.destroyed).toBe(true);
  });

  it('passes the reduced-motion preference to the controller', async () => {
    Object.defineProperty(win, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
      }),
    });

    const app = createApp();
    await app.start();
    expect(controllerDeps[0]?.prefersReducedMotion?.()).toBe(true);
  });
});

describe('isTopFrame', () => {
  it('detects the top frame', () => {
    const topWin = {} as { top: unknown };
    topWin.top = topWin;
    expect(isTopFrame(topWin)).toBe(true);
    expect(isTopFrame({ top: {} })).toBe(false);
  });
});
