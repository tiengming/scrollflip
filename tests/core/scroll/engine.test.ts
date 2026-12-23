import type { FrameClock } from '@src/core/scroll/animator';
import { ScrollEngine, type ScrollSnapshot } from '@src/core/scroll/engine';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

class FakeClock implements FrameClock {
  time = 0;
  private nextId = 1;
  private readonly pending = new Map<number, (time: number) => void>();

  now(): number {
    return this.time;
  }

  request(callback: (time: number) => void): number {
    const id = this.nextId++;
    this.pending.set(id, callback);
    return id;
  }

  cancel(id: number): void {
    this.pending.delete(id);
  }

  frame(advance = 16): void {
    this.time += advance;
    const callbacks = [...this.pending.values()];
    this.pending.clear();
    for (const callback of callbacks) callback(this.time);
  }
}

interface MetricsState {
  scrollHeight: number;
  clientHeight: number;
  clientWidth: number;
  scrollTop: number;
}

function installMetrics(
  element: Element,
  init: { scrollHeight: number; clientHeight: number; clientWidth?: number; scrollTop?: number },
): MetricsState {
  const state: MetricsState = {
    scrollHeight: init.scrollHeight,
    clientHeight: init.clientHeight,
    clientWidth: init.clientWidth ?? 1200,
    scrollTop: init.scrollTop ?? 0,
  };
  Object.defineProperty(element, 'scrollHeight', {
    configurable: true,
    get: () => state.scrollHeight,
  });
  Object.defineProperty(element, 'clientHeight', {
    configurable: true,
    get: () => state.clientHeight,
  });
  Object.defineProperty(element, 'clientWidth', {
    configurable: true,
    get: () => state.clientWidth,
  });
  Object.defineProperty(element, 'scrollTop', {
    configurable: true,
    get: () => state.scrollTop,
    set: (value: number) => {
      state.scrollTop = Math.max(0, Math.min(value, state.scrollHeight - state.clientHeight));
    },
  });
  return state;
}

function mockRect(element: Element, width: number, height: number): void {
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
    top: 0,
    left: 0,
    width,
    height,
    right: width,
    bottom: height,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect);
}

function dispatchScroll(target: EventTarget): void {
  target.dispatchEvent(new Event('scroll'));
}

describe('ScrollEngine', () => {
  let clock: FakeClock;
  let snapshots: ScrollSnapshot[];
  let engine: ScrollEngine;
  let docMetrics: MetricsState;

  const last = () => snapshots.at(-1) as ScrollSnapshot;

  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = '';
    docMetrics = installMetrics(document.documentElement, {
      scrollHeight: 5000,
      clientHeight: 800,
    });
    clock = new FakeClock();
    snapshots = [];
    engine = new ScrollEngine({
      doc: document,
      win: window,
      clock,
      schedule: (callback, ms) => setTimeout(callback, ms) as unknown as number,
      cancelSchedule: (id) => clearTimeout(id),
    });
    engine.subscribe((snapshot) => snapshots.push(snapshot));
    engine.start();
  });

  afterEach(() => {
    engine.stop();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('emits an initial snapshot and tracks progress', () => {
    expect(last()).toMatchObject({
      zone: 'top',
      progress: 0,
      target: document.documentElement,
    });

    docMetrics.scrollTop = 2100;
    dispatchScroll(document);
    clock.frame();

    expect(last().progress).toBe(0.5);
  });

  it('re-detects metrics on the first scroll after content becomes scrollable', () => {
    docMetrics.scrollHeight = 800;
    docMetrics.scrollTop = 0;
    engine.refresh();
    expect(last().maxScroll).toBe(0);

    docMetrics.scrollHeight = 5000;
    docMetrics.scrollTop = 2100;
    dispatchScroll(document);
    clock.frame();

    expect(last().maxScroll).toBe(4200);
    expect(last().progress).toBe(0.5);
  });

  it('re-resolves a missing target when the resize observer sees content', () => {
    let notify: () => void = () => {};
    class FakeResizeObserver {
      constructor(callback: () => void) {
        notify = callback;
      }
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    }
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);

    docMetrics.scrollHeight = 800;
    docMetrics.scrollTop = 0;
    const localClock = new FakeClock();
    const local = new ScrollEngine({
      doc: document,
      win: window,
      clock: localClock,
      schedule: (callback, ms) => setTimeout(callback, ms) as unknown as number,
      cancelSchedule: (id) => clearTimeout(id),
    });
    local.start();
    expect(local.target).toBeNull();

    docMetrics.scrollHeight = 5000;
    notify();
    localClock.frame();
    expect(local.target).toBe(document.documentElement);
    local.stop();
  });

  it('tracks zone changes', () => {
    docMetrics.scrollTop = 4200;
    dispatchScroll(document);
    clock.frame();
    expect(last().zone).toBe('bottom');
  });

  it('continues to the bottom when lazy content grows, with a cap', async () => {
    docMetrics.scrollTop = 0;
    dispatchScroll(document);
    clock.frame();

    const done = engine.scrollToBottom('instant');
    docMetrics.scrollHeight = 6000;
    await vi.advanceTimersByTimeAsync(150);
    expect(docMetrics.scrollTop).toBe(5200);

    for (let i = 0; i < 4; i++) {
      docMetrics.scrollHeight += 1000;
      await vi.advanceTimersByTimeAsync(150);
    }

    await expect(done).resolves.toBe('done');
    expect(docMetrics.scrollTop).toBe(7200);
  });

  it('cancels the animation on user input and stops writing', async () => {
    docMetrics.scrollTop = 4200;
    dispatchScroll(document);
    clock.frame();

    const done = engine.scrollToTop('glide');
    clock.frame(50);
    window.dispatchEvent(new Event('wheel'));
    await expect(done).resolves.toBe('cancelled');

    const frozen = docMetrics.scrollTop;
    clock.frame(100);
    expect(docMetrics.scrollTop).toBe(frozen);
  });

  it('does not cancel on pointerdown; the FAB click decides', async () => {
    docMetrics.scrollTop = 4200;
    dispatchScroll(document);
    clock.frame();

    const done = engine.scrollToTop('glide');
    clock.frame(50);
    window.dispatchEvent(new Event('pointerdown'));
    clock.frame(50);
    expect(engine.animating).toBe(true);

    window.dispatchEvent(new Event('wheel'));
    await expect(done).resolves.toBe('cancelled');
  });

  it('mounts against a dominant panel when the document cannot scroll', () => {
    docMetrics.scrollHeight = 800;
    docMetrics.scrollTop = 0;

    const panel = document.createElement('div');
    panel.style.overflowY = 'auto';
    installMetrics(panel, { scrollHeight: 3000, clientHeight: 800 });
    mockRect(panel, 720, 800);
    document.body.append(panel);

    engine.refresh();
    expect(engine.target).toBe(panel);

    const other = document.createElement('div');
    other.style.overflowY = 'auto';
    installMetrics(other, { scrollHeight: 4000, clientHeight: 800 });
    mockRect(other, 1200, 800);
    document.body.append(other);

    other.scrollTop = 100;
    dispatchScroll(other);
    clock.frame();
    expect(engine.target).toBe(other);
  });

  it('keeps a preferred target and ignores other scrolls', () => {
    const preview = document.createElement('div');
    installMetrics(preview, { scrollHeight: 2000, clientHeight: 400 });
    mockRect(preview, 600, 400);
    document.body.append(preview);

    const preferredEngine = new ScrollEngine({
      doc: document,
      win: window,
      clock,
      preferredTarget: preview,
      schedule: (callback, ms) => setTimeout(callback, ms) as unknown as number,
      cancelSchedule: (id) => clearTimeout(id),
    });
    preferredEngine.start();

    docMetrics.scrollTop = 1000;
    dispatchScroll(document);
    clock.frame();

    expect(preferredEngine.target).toBe(preview);
    preferredEngine.stop();
  });

  it('stops emitting after stop', () => {
    const count = snapshots.length;
    engine.stop();
    dispatchScroll(document);
    clock.frame();
    expect(snapshots.length).toBe(count);
  });
});
