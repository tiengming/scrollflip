import { shouldShow } from '@src/core/fab/autoHide';
import { formatPercent, type Translate } from '@src/core/i18n';
import type { ScrollResult } from '@src/core/scroll/animator';
import type { ScrollSnapshot } from '@src/core/scroll/engine';
import { type IconDirection, iconForZone } from '@src/core/scroll/zone';
import type { ScrollAnimation, Settings } from '@src/core/settings/schema';
import type { FabViewState } from './types';

export interface EnginePort {
  subscribe(listener: (snapshot: ScrollSnapshot) => void): () => void;
  scrollToTop(preset?: ScrollAnimation): Promise<ScrollResult>;
  scrollToBottom(preset?: ScrollAnimation): Promise<ScrollResult>;
  cancel(): void;
  readonly animating: boolean;
  readonly lastScrollAt: number;
}

export interface SettingsPort {
  get(): Settings;
  subscribe(listener: (settings: Settings) => void): () => void;
}

export interface FabControllerDeps {
  engine: EnginePort;
  settings: SettingsPort;
  translate: Translate;
  onChange(state: FabViewState): void;
  locale?: string;
  now?: () => number;
  tickMs?: number;
  setInterval?: (callback: () => void, ms: number) => number;
  clearInterval?: (id: number) => void;
  prefersReducedMotion?: () => boolean;
}

const INITIAL_SNAPSHOT: ScrollSnapshot = {
  zone: 'top',
  progress: 0,
  animating: false,
  direction: 'idle',
  target: null,
  maxScroll: 0,
  lastScrollAt: 0,
};

export class FabController {
  private readonly engine: EnginePort;
  private readonly settingsPort: SettingsPort;
  private readonly translate: Translate;
  private readonly onChange: (state: FabViewState) => void;
  private readonly locale: string;
  private readonly now: () => number;
  private readonly tickMs: number;
  private readonly setIntervalFn: (callback: () => void, ms: number) => number;
  private readonly clearIntervalFn: (id: number) => void;
  private readonly prefersReducedMotion: () => boolean;

  private settings: Settings;
  private started = false;
  private snapshot: ScrollSnapshot = INITIAL_SNAPSHOT;
  private hovered = false;
  private focused = false;
  private pendingIcon: IconDirection | null = null;
  private pulseKey = 0;
  private actionSeq = 0;
  private lastDirection: ScrollSnapshot['direction'] = 'idle';
  private lastZone: ScrollSnapshot['zone'] = 'top';
  private directionSince = 0;
  private zoneSince = 0;
  private lastEmitted: FabViewState | null = null;
  private intervalId: number | null = null;
  private unsubscribeEngine: (() => void) | null = null;
  private unsubscribeSettings: (() => void) | null = null;

  constructor(deps: FabControllerDeps) {
    this.engine = deps.engine;
    this.settingsPort = deps.settings;
    this.translate = deps.translate;
    this.onChange = deps.onChange;
    this.locale = deps.locale ?? 'en';
    this.now = deps.now ?? (() => performance.now());
    this.tickMs = deps.tickMs ?? 200;
    this.setIntervalFn = deps.setInterval ?? ((callback, ms) => window.setInterval(callback, ms));
    this.clearIntervalFn = deps.clearInterval ?? ((id) => window.clearInterval(id));
    this.prefersReducedMotion = deps.prefersReducedMotion ?? (() => false);
    this.settings = deps.settings.get();
  }

  start(): void {
    if (this.started) return;
    this.started = true;
    this.directionSince = this.now();
    this.zoneSince = this.now();
    this.unsubscribeEngine = this.engine.subscribe((snapshot) => this.onSnapshot(snapshot));
    this.unsubscribeSettings = this.settingsPort.subscribe((settings) => {
      this.settings = settings;
      this.syncTicker();
      this.recompute();
    });
    this.syncTicker();
    this.recompute();
  }

  stop(): void {
    if (!this.started) return;
    this.started = false;
    this.unsubscribeEngine?.();
    this.unsubscribeSettings?.();
    this.unsubscribeEngine = null;
    this.unsubscribeSettings = null;
    if (this.intervalId !== null) {
      this.clearIntervalFn(this.intervalId);
      this.intervalId = null;
    }
  }

  activate(): void {
    if (this.engine.animating) {
      this.engine.cancel();
      return;
    }
    this.runAction(this.pendingIcon ?? iconForZone(this.snapshot.zone));
  }

  secondary(): void {
    if (this.engine.animating) {
      this.engine.cancel();
      return;
    }
    this.runAction(this.snapshot.zone === 'bottom' ? 'up' : 'down');
  }

  goToTop(): void {
    this.startExplicit('up');
  }

  goToBottom(): void {
    this.startExplicit('down');
  }

  private startExplicit(icon: IconDirection): void {
    if (this.engine.animating) this.engine.cancel();
    this.runAction(icon);
  }

  setHovered(hovered: boolean): void {
    this.hovered = hovered;
    this.recompute();
  }

  setFocused(focused: boolean): void {
    this.focused = focused;
    this.recompute();
  }

  private runAction(icon: IconDirection): void {
    const seq = ++this.actionSeq;
    this.pendingIcon = icon;

    const preset = this.effectivePreset();
    const promise =
      icon === 'down' ? this.engine.scrollToBottom(preset) : this.engine.scrollToTop(preset);
    this.recompute();

    void promise.then((result) => {
      if (seq !== this.actionSeq) return;
      if (result === 'done') this.pulseKey++;
      this.pendingIcon = null;
      this.recompute();
    });
  }

  private effectivePreset(): ScrollAnimation {
    if (this.settings.respectReducedMotion && this.prefersReducedMotion()) return 'instant';
    return this.settings.scrollAnimation;
  }

  private onSnapshot(snapshot: ScrollSnapshot): void {
    this.snapshot = snapshot;
    const time = this.now();
    if (snapshot.direction !== this.lastDirection) {
      this.lastDirection = snapshot.direction;
      this.directionSince = time;
    }
    if (snapshot.zone !== this.lastZone) {
      this.lastZone = snapshot.zone;
      this.zoneSince = time;
    }
    this.recompute();
  }

  private tick(): void {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    this.recompute();
  }

  private syncTicker(): void {
    const wanted = this.started && this.settings.autoHide.mode !== 'always';
    if (wanted && this.intervalId === null) {
      this.intervalId = this.setIntervalFn(() => this.tick(), this.tickMs);
    } else if (!wanted && this.intervalId !== null) {
      this.clearIntervalFn(this.intervalId);
      this.intervalId = null;
    }
  }

  private recompute(): void {
    const time = this.now();
    const snapshot = this.snapshot;
    const settings = this.settings;
    const animating = snapshot.animating || this.engine.animating;

    const hasScrollSpace = snapshot.maxScroll > 0;
    const visible =
      hasScrollSpace &&
      shouldShow({
        mode: settings.autoHide.mode,
        hideAtTop: settings.autoHide.hideAtTop,
        zone: snapshot.zone,
        direction: snapshot.direction,
        msSinceScroll: Math.max(0, time - this.engine.lastScrollAt),
        msSinceDirectionChange: Math.max(0, time - this.directionSince),
        msAtTop:
          snapshot.zone === 'top' ? Math.max(0, time - this.zoneSince) : Number.POSITIVE_INFINITY,
        msAtBottom:
          snapshot.zone === 'bottom'
            ? Math.max(0, time - this.zoneSince)
            : Number.POSITIVE_INFINITY,
        hovered: this.hovered,
        focused: this.focused,
        animating,
      });

    const icon = this.pendingIcon ?? iconForZone(snapshot.zone);
    const actionLabel = this.translate(
      icon === 'down' ? 'action_scroll_to_bottom' : 'action_scroll_to_top',
    );
    const tooltipText = settings.showProgressRing
      ? this.translate('tooltip_progress', [
          actionLabel,
          formatPercent(snapshot.progress, this.locale),
        ])
      : actionLabel;

    const state: FabViewState = {
      icon,
      progress: snapshot.progress,
      visible,
      animating,
      zone: snapshot.zone,
      actionLabel,
      tooltipText,
      ringVisible: settings.showProgressRing && hasScrollSpace,
      pulseKey: this.pulseKey,
    };

    if (this.lastEmitted && sameView(this.lastEmitted, state)) return;
    this.lastEmitted = state;
    this.onChange(state);
  }
}

function sameView(a: FabViewState, b: FabViewState): boolean {
  return (
    a.icon === b.icon &&
    a.progress === b.progress &&
    a.visible === b.visible &&
    a.animating === b.animating &&
    a.zone === b.zone &&
    a.actionLabel === b.actionLabel &&
    a.tooltipText === b.tooltipText &&
    a.ringVisible === b.ringVisible &&
    a.pulseKey === b.pulseKey
  );
}
