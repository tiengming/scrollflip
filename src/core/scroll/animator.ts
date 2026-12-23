import { EASINGS, type EasingName } from './easing';

export type ScrollResult = 'done' | 'cancelled';

export interface FrameClock {
  now(): number;
  request(callback: (time: number) => void): number;
  cancel(id: number): void;
}

export interface AnimatorTarget {
  getScrollTop(): number;
  setScrollTop(value: number): void;
}

export interface AnimateOptions {
  durationMs: number;
  easing: EasingName;
}

interface Run {
  from: number;
  to: number;
  start: number;
  duration: number;
  easing: EasingName;
  frame: number | null;
  resolve: (result: ScrollResult) => void;
}

export class ScrollAnimator {
  private readonly target: AnimatorTarget;
  private readonly clock: FrameClock;
  private run: Run | null = null;

  constructor(target: AnimatorTarget, clock: FrameClock) {
    this.target = target;
    this.clock = clock;
  }

  get running(): boolean {
    return this.run !== null;
  }

  animateTo(targetY: number, options: AnimateOptions): Promise<ScrollResult> {
    this.cancel();

    return new Promise<ScrollResult>((resolve) => {
      const from = this.target.getScrollTop();
      const duration = Math.max(0, options.durationMs);

      if (duration === 0 || Math.abs(targetY - from) < 0.5) {
        this.target.setScrollTop(targetY);
        resolve('done');
        return;
      }

      const run: Run = {
        from,
        to: targetY,
        start: this.clock.now(),
        duration,
        easing: options.easing,
        frame: null,
        resolve,
      };
      this.run = run;
      run.frame = this.clock.request((time) => this.step(run, time));
    });
  }

  cancel(): void {
    const run = this.run;
    if (!run) return;
    this.run = null;
    if (run.frame !== null) this.clock.cancel(run.frame);
    run.resolve('cancelled');
  }

  private step(run: Run, time: number): void {
    if (this.run !== run) return;

    const t = Math.min(1, Math.max(0, (time - run.start) / run.duration));
    if (t >= 1) {
      this.target.setScrollTop(run.to);
      this.run = null;
      run.resolve('done');
      return;
    }

    const eased = EASINGS[run.easing](t);
    this.target.setScrollTop(run.from + (run.to - run.from) * eased);
    run.frame = this.clock.request((next) => this.step(run, next));
  }
}
