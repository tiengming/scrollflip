import type { ScrollResult } from '@src/core/scroll/animator';
import type { ScrollSnapshot } from '@src/core/scroll/engine';
import { DEFAULT_SETTINGS, type Settings } from '@src/core/settings/schema';
import { type EnginePort, FabController, type SettingsPort } from '@src/fab/controller';
import type { FabViewState } from '@src/fab/types';
import { beforeEach, describe, expect, it } from 'vitest';

class FakeEngine implements EnginePort {
  readonly listeners = new Set<(snapshot: ScrollSnapshot) => void>();
  readonly calls: string[] = [];
  lastScrollAt = 0;
  animating = false;
  private readonly pending: Array<(result: ScrollResult) => void> = [];

  subscribe(listener: (snapshot: ScrollSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(patch: Partial<ScrollSnapshot> = {}): void {
    const base: ScrollSnapshot = {
      zone: 'top',
      progress: 0,
      animating: false,
      direction: 'idle',
      target: null,
      maxScroll: 0,
      lastScrollAt: this.lastScrollAt,
    };
    for (const listener of [...this.listeners]) listener({ ...base, ...patch });
  }

  scrollToTop(preset = 'smooth'): Promise<ScrollResult> {
    this.calls.push(`scrollToTop:${preset}`);
    this.animating = true;
    return this.defer();
  }

  scrollToBottom(preset = 'smooth'): Promise<ScrollResult> {
    this.calls.push(`scrollToBottom:${preset}`);
    this.animating = true;
    return this.defer();
  }

  cancel(): void {
    this.calls.push('cancel');
    this.animating = false;
    this.pending.shift()?.('cancelled');
  }

  finish(result: ScrollResult = 'done'): void {
    this.animating = false;
    this.pending.shift()?.(result);
  }

  private defer(): Promise<ScrollResult> {
    return new Promise((resolve) => this.pending.push(resolve));
  }
}

class FakeSettings implements SettingsPort {
  value: Settings = DEFAULT_SETTINGS;
  private readonly listeners = new Set<(settings: Settings) => void>();

  get(): Settings {
    return this.value;
  }

  subscribe(listener: (settings: Settings) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  set(patch: Partial<Settings>): void {
    this.value = { ...this.value, ...patch };
    for (const listener of [...this.listeners]) listener(this.value);
  }
}

describe('FabController', () => {
  let engine: FakeEngine;
  let settings: FakeSettings;
  let states: FabViewState[];
  let now: number;
  let tick: (() => void) | null;
  let reducedMotion: boolean;
  let controller: FabController;

  const last = () => states.at(-1) as FabViewState;
  const tickTo = (ms: number) => {
    now = ms;
    tick?.();
  };

  beforeEach(() => {
    engine = new FakeEngine();
    settings = new FakeSettings();
    states = [];
    now = 0;
    tick = null;
    reducedMotion = false;
    controller = new FabController({
      engine,
      settings,
      translate: (key, subs) =>
        subs ? `${key}:${Array.isArray(subs) ? subs.join(',') : subs}` : key,
      onChange: (state) => states.push(state),
      now: () => now,
      setInterval: (callback) => {
        tick = callback;
        return 1;
      },
      clearInterval: () => {
        tick = null;
      },
      prefersReducedMotion: () => reducedMotion,
    });
    controller.start();
  });

  it('maps the zone to the icon', () => {
    engine.emit({ zone: 'top' });
    expect(last().icon).toBe('down');
    engine.emit({ zone: 'middle' });
    expect(last().icon).toBe('up');
    engine.emit({ zone: 'bottom' });
    expect(last().icon).toBe('up');
  });

  it('activates the primary action for the current zone', async () => {
    engine.emit({ zone: 'top' });
    controller.activate();
    expect(engine.calls).toContain('scrollToBottom:smooth');

    engine.finish();
    await Promise.resolve();
    engine.emit({ zone: 'middle' });
    controller.activate();
    expect(engine.calls).toContain('scrollToTop:smooth');
  });

  it('locks the target icon while animating and pulses on arrival', async () => {
    engine.emit({ zone: 'middle' });
    controller.secondary();

    expect(last().icon).toBe('down');
    expect(last().animating).toBe(true);

    engine.finish('done');
    await Promise.resolve();

    expect(last().pulseKey).toBe(1);
    expect(last().icon).toBe('up');
    expect(last().animating).toBe(false);
  });

  it('cancels instead of starting a second animation', () => {
    engine.emit({ zone: 'middle' });
    controller.activate();
    controller.activate();
    expect(engine.calls).toContain('cancel');
  });

  it('uses the secondary action for the other end', async () => {
    engine.emit({ zone: 'middle' });
    controller.secondary();
    expect(engine.calls.at(-1)).toBe('scrollToBottom:smooth');
    engine.finish();
    await Promise.resolve();

    engine.emit({ zone: 'bottom' });
    controller.secondary();
    expect(engine.calls.at(-1)).toBe('scrollToTop:smooth');
  });

  it('hides at rest in minimal mode and respects hover', () => {
    settings.set({ autoHide: { mode: 'minimal', hideAtTop: false } });
    engine.emit({ zone: 'middle', direction: 'idle', maxScroll: 1000 });
    engine.lastScrollAt = 0;
    tickTo(200);
    expect(last().visible).toBe(false);

    controller.setHovered(true);
    expect(last().visible).toBe(true);
    controller.setHovered(false);
    expect(last().visible).toBe(false);
  });

  it('hides while scrolling down for a while, shows again when idle', () => {
    settings.set({ autoHide: { mode: 'auto', hideAtTop: false } });
    engine.emit({ zone: 'middle', direction: 'down', maxScroll: 1000 });
    engine.lastScrollAt = 0;

    tickTo(450);
    expect(last().visible).toBe(false);

    tickTo(500);
    expect(last().visible).toBe(true);
  });

  it('honours the top grace period', () => {
    settings.set({ autoHide: { mode: 'auto', hideAtTop: true } });
    engine.emit({ zone: 'top', maxScroll: 1000 });
    tickTo(4000);
    expect(last().visible).toBe(false);
  });

  it('switches to instant scrolling when reduced motion is respected', () => {
    reducedMotion = true;
    engine.emit({ zone: 'middle' });
    controller.activate();
    expect(engine.calls.at(-1)).toBe('scrollToTop:instant');
  });

  it('hides the button and ring when the page has nothing to scroll', () => {
    engine.emit({ zone: 'top', maxScroll: 0 });
    expect(last().visible).toBe(false);
    expect(last().ringVisible).toBe(false);

    engine.emit({ zone: 'middle', maxScroll: 1000 });
    expect(last().visible).toBe(true);
    expect(last().ringVisible).toBe(true);
  });

  it('builds the label and tooltip from the translator', () => {
    engine.emit({ zone: 'middle', progress: 0.42 });
    expect(last().actionLabel).toBe('action_scroll_to_top');
    expect(last().tooltipText).toBe('tooltip_progress:action_scroll_to_top,42%');
  });
});
