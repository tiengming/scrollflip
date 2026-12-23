import type { ScrollAnimation } from '@src/core/settings/schema';
import {
  type AnimatorTarget,
  type FrameClock,
  ScrollAnimator,
  type ScrollResult,
} from './animator';
import { SCROLL_PRESETS } from './presets';
import { progressOf, quantizeProgress } from './progress';
import { maxScrollOf, resolveInitialScroller, type Viewport } from './target';
import { nextZone, type ScrollZone } from './zone';

export type ScrollDirection = 'up' | 'down' | 'idle';

export interface ScrollSnapshot {
  zone: ScrollZone;
  progress: number;
  animating: boolean;
  direction: ScrollDirection;
  target: Element | null;
  maxScroll: number;
  lastScrollAt: number;
}

export interface ScrollEngineDeps {
  doc: Document;
  win: Window;
  clock?: FrameClock;
  now?: () => number;
  preferredTarget?: Element | null;
  schedule?: (callback: () => void, ms: number) => number;
  cancelSchedule?: (id: number) => void;
}

const METRICS_TTL_MS = 250;
const IDLE_SCROLLEND_MS = 200;
const CONTINUATION_DELAY_MS = 150;
const MAX_CONTINUATIONS = 3;
const MAX_CONTINUATION_MS = 2000;
const INTERRUPT_EVENTS = ['wheel', 'touchstart', 'keydown'] as const;

export class ScrollEngine {
  private readonly doc: Document;
  private readonly win: Window;
  private readonly clock: FrameClock;
  private readonly now: () => number;
  private readonly preferredTarget: Element | null;
  private readonly schedule: (callback: () => void, ms: number) => number;
  private readonly cancelSchedule: (id: number) => void;
  private readonly listeners = new Set<(snapshot: ScrollSnapshot) => void>();
  private readonly animator: ScrollAnimator;
  private readonly animatorTarget: AnimatorTarget = {
    getScrollTop: () => this.readScrollTop(),
    setScrollTop: (value) => this.writeScrollTop(value),
  };

  private started = false;
  private targetElement: Element | null = null;
  private lastScrolled: Element | null = null;
  private maxScroll = 0;
  private lastMetricsAt = 0;
  private scrollTop = 0;
  private zone: ScrollZone = 'top';
  private progress = 0;
  private direction: ScrollDirection = 'idle';
  private pendingDirection: 'up' | 'down' | null = null;
  private lastScrollAtValue = 0;
  private rafId: number | null = null;
  private idleTimer: number | null = null;
  private animationRunning = false;
  private animationGeneration = 0;
  private continuationSeq = 0;
  private continuation: { id: number; resolve: () => void } | null = null;
  private lastSnapshot: ScrollSnapshot | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private interruptsAttached = false;

  constructor(deps: ScrollEngineDeps) {
    this.doc = deps.doc;
    this.win = deps.win;
    this.clock = deps.clock ?? {
      now: () => this.win.performance.now(),
      request: (callback) => this.win.requestAnimationFrame(callback),
      cancel: (id) => this.win.cancelAnimationFrame(id),
    };
    this.now = deps.now ?? (() => this.clock.now());
    this.preferredTarget = deps.preferredTarget ?? null;
    this.schedule = deps.schedule ?? ((callback, ms) => this.win.setTimeout(callback, ms));
    this.cancelSchedule = deps.cancelSchedule ?? ((id) => this.win.clearTimeout(id));
    this.animator = new ScrollAnimator(this.animatorTarget, this.clock);
  }

  get animating(): boolean {
    return this.animationRunning;
  }

  get target(): Element | null {
    return this.targetElement;
  }

  get lastScrollAt(): number {
    return this.lastScrollAtValue;
  }

  subscribe(listener: (snapshot: ScrollSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  start(): void {
    if (this.started) return;
    this.started = true;
    this.win.addEventListener('scroll', this.onScroll, { capture: true, passive: true });
    this.win.addEventListener('resize', this.onResize, { passive: true });
    this.win.addEventListener('scrollend', this.onScrollEnd);
    this.doc.addEventListener('visibilitychange', this.onVisibilityChange);
    this.observe(this.doc.documentElement);
    this.observe(this.doc.body);
    this.resolveTarget();
    this.emit();
  }

  stop(): void {
    if (!this.started) return;
    this.started = false;
    this.win.removeEventListener('scroll', this.onScroll, { capture: true });
    this.win.removeEventListener('resize', this.onResize);
    this.win.removeEventListener('scrollend', this.onScrollEnd);
    this.doc.removeEventListener('visibilitychange', this.onVisibilityChange);

    if (this.rafId !== null) {
      this.clock.cancel(this.rafId);
      this.rafId = null;
    }
    if (this.idleTimer !== null) {
      this.cancelSchedule(this.idleTimer);
      this.idleTimer = null;
    }
    this.animationGeneration++;
    this.continuationSeq++;
    this.cancelContinuation();
    this.animator.cancel();
    this.animationRunning = false;
    this.pendingDirection = null;
    this.detachInterrupts();
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
  }

  refresh(): void {
    if (!this.started) return;
    this.resolveTarget();
    this.recomputeMetrics();
    this.emit();
  }

  scrollToTop(preset: ScrollAnimation = 'smooth'): Promise<ScrollResult> {
    this.continuationSeq++;
    this.cancelContinuation();
    return this.animateTo(0, 'up', preset);
  }

  async scrollToBottom(preset: ScrollAnimation = 'smooth'): Promise<ScrollResult> {
    this.continuationSeq++;
    const seq = this.continuationSeq;
    this.cancelContinuation();
    const startedAt = this.now();

    for (let attempt = 0; ; attempt++) {
      this.recomputeMetrics();
      const before = this.maxScroll;
      const result = await this.animateTo(before, 'down', preset);
      if (result !== 'done') return result;
      if (seq !== this.continuationSeq) return 'done';
      if (attempt >= MAX_CONTINUATIONS || this.now() - startedAt >= MAX_CONTINUATION_MS) {
        return 'done';
      }

      await this.waitForContinuation(CONTINUATION_DELAY_MS);
      if (seq !== this.continuationSeq) return 'done';

      this.recomputeMetrics();
      if (this.maxScroll <= before + 1) return 'done';
    }
  }

  cancel(): void {
    this.animationGeneration++;
    this.continuationSeq++;
    this.cancelContinuation();
    this.animator.cancel();
    this.animationRunning = false;
    this.pendingDirection = null;
    this.detachInterrupts();
    this.emit();
  }

  private async animateTo(
    to: number,
    direction: 'up' | 'down',
    preset: ScrollAnimation,
  ): Promise<ScrollResult> {
    this.recomputeMetrics();
    const from = this.readScrollTop();
    const destination = Math.max(0, Math.min(to, this.maxScroll));
    const distance = Math.abs(destination - from);
    const { easing, duration } = SCROLL_PRESETS[preset];
    const generation = ++this.animationGeneration;

    this.pendingDirection = direction;
    this.animationRunning = true;
    this.attachInterrupts();
    this.emit();

    const result = await this.animator.animateTo(destination, {
      durationMs: duration(distance),
      easing,
    });

    if (generation !== this.animationGeneration) return 'cancelled';

    this.animationRunning = false;
    this.pendingDirection = null;
    this.detachInterrupts();
    this.recomputeMetrics();
    this.emit();
    return result;
  }

  private resolveTarget(): void {
    const preferred = this.preferredTarget?.isConnected ? this.preferredTarget : null;
    const lastScrolled =
      this.lastScrolled?.isConnected && maxScrollOf(this.lastScrolled) > 0
        ? this.lastScrolled
        : null;
    const next = preferred ?? lastScrolled ?? resolveInitialScroller(this.doc, this.viewport());
    this.setTarget(next);
  }

  private setTarget(element: Element | null): void {
    const changed = element !== this.targetElement;
    this.targetElement = element;
    this.maxScroll = element ? maxScrollOf(element) : 0;
    this.lastMetricsAt = this.now();

    if (!changed) return;
    this.scrollTop = this.readScrollTop();
    this.zone = nextZone(null, this.scrollTop, this.maxScroll);
    this.progress = quantizeProgress(progressOf(this.scrollTop, this.maxScroll));
    if (element) this.observe(element);
  }

  private viewport(): Viewport {
    return {
      width: this.doc.documentElement.clientWidth,
      height: this.doc.documentElement.clientHeight,
    };
  }

  private observe(element: Element | null): void {
    if (!element || typeof ResizeObserver === 'undefined') return;
    if (!this.resizeObserver) {
      this.resizeObserver = new ResizeObserver(() => {
        if (!this.started) return;
        this.recomputeMetrics();
        if (this.targetElement === null || !this.targetElement.isConnected) this.resolveTarget();
        this.requestFrame();
      });
    }
    this.resizeObserver.observe(element);
  }

  private recomputeMetrics(): void {
    this.lastMetricsAt = this.now();
    this.maxScroll = this.targetElement ? maxScrollOf(this.targetElement) : 0;
    this.updateFromScroll();
  }

  private updateFromScroll(): void {
    const top = this.readScrollTop();
    const delta = top - this.scrollTop;
    if (Math.abs(delta) > 0.5) this.direction = delta > 0 ? 'down' : 'up';
    this.scrollTop = top;
    this.zone = nextZone(this.zone, top, this.maxScroll);
    this.progress = quantizeProgress(progressOf(top, this.maxScroll));
  }

  private readScrollTop(): number {
    return this.targetElement?.scrollTop ?? 0;
  }

  private writeScrollTop(value: number): void {
    if (!this.targetElement) return;
    this.targetElement.scrollTop = Math.max(0, Math.min(value, this.maxScroll));
    this.updateFromScroll();
    this.emit();
  }

  private requestFrame(): void {
    if (this.rafId !== null) return;
    this.rafId = this.clock.request(() => this.onFrame());
  }

  private emit(): void {
    if (!this.started) return;
    const snapshot: ScrollSnapshot = {
      zone: this.zone,
      progress: this.progress,
      animating: this.animationRunning,
      direction: this.pendingDirection ?? this.direction,
      target: this.targetElement,
      maxScroll: this.maxScroll,
      lastScrollAt: this.lastScrollAtValue,
    };
    if (this.lastSnapshot && sameSnapshot(this.lastSnapshot, snapshot)) return;
    this.lastSnapshot = snapshot;
    for (const listener of this.listeners) listener(snapshot);
  }

  private scrolledElement(target: EventTarget | null): Element | null {
    if (target instanceof Element) return target;
    if (target === this.doc || target === this.win) {
      return this.doc.scrollingElement ?? this.doc.documentElement;
    }
    return null;
  }

  private scheduleIdleScrollEnd(): void {
    if ('onscrollend' in this.win) return;
    if (this.idleTimer !== null) this.cancelSchedule(this.idleTimer);
    this.idleTimer = this.schedule(() => {
      this.idleTimer = null;
      this.onScrollEnd();
    }, IDLE_SCROLLEND_MS);
  }

  private attachInterrupts(): void {
    if (this.interruptsAttached) return;
    this.interruptsAttached = true;
    for (const type of INTERRUPT_EVENTS) {
      this.win.addEventListener(type, this.interrupt, { capture: true, passive: true });
    }
  }

  private detachInterrupts(): void {
    if (!this.interruptsAttached) return;
    this.interruptsAttached = false;
    for (const type of INTERRUPT_EVENTS) {
      this.win.removeEventListener(type, this.interrupt, { capture: true });
    }
  }

  private waitForContinuation(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const id = this.schedule(() => {
        this.continuation = null;
        resolve();
      }, ms);
      this.continuation = { id, resolve };
    });
  }

  private cancelContinuation(): void {
    const current = this.continuation;
    if (!current) return;
    this.cancelSchedule(current.id);
    this.continuation = null;
    current.resolve();
  }

  private readonly onScroll = (event: Event): void => {
    if (!this.started) return;
    const scrolled = this.scrolledElement(event.target);
    if (
      !this.preferredTarget?.isConnected &&
      scrolled &&
      scrolled !== this.targetElement &&
      maxScrollOf(scrolled) > 0
    ) {
      this.lastScrolled = scrolled;
      this.setTarget(scrolled);
    }
    this.lastScrollAtValue = this.now();
    this.scheduleIdleScrollEnd();
    this.requestFrame();
  };

  private readonly onFrame = (): void => {
    this.rafId = null;
    if (!this.started) return;
    if (this.maxScroll === 0 || this.now() - this.lastMetricsAt > METRICS_TTL_MS) {
      this.recomputeMetrics();
    }
    this.updateFromScroll();
    this.emit();
  };

  private readonly onResize = (): void => {
    if (!this.started) return;
    this.recomputeMetrics();
    if (!this.targetElement?.isConnected) this.resolveTarget();
    this.requestFrame();
  };

  private readonly onScrollEnd = (): void => {
    if (!this.started) return;
    this.recomputeMetrics();
    this.emit();
  };

  private readonly onVisibilityChange = (): void => {
    if (this.doc.visibilityState === 'hidden') this.cancel();
  };

  private readonly interrupt = (): void => {
    this.cancel();
  };
}

function sameSnapshot(a: ScrollSnapshot, b: ScrollSnapshot): boolean {
  return (
    a.zone === b.zone &&
    a.progress === b.progress &&
    a.animating === b.animating &&
    a.direction === b.direction &&
    a.target === b.target &&
    a.maxScroll === b.maxScroll
  );
}
