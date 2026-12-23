import { type FrameClock, ScrollAnimator } from '@src/core/scroll/animator';
import { describe, expect, it } from 'vitest';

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

  frame(ms: number): void {
    this.time += ms;
    const callbacks = [...this.pending.values()];
    this.pending.clear();
    for (const callback of callbacks) callback(this.time);
  }
}

function setup(start = 0) {
  const target = {
    value: start,
    getScrollTop() {
      return this.value;
    },
    setScrollTop(value: number) {
      this.value = value;
    },
  };
  const clock = new FakeClock();
  const animator = new ScrollAnimator(target, clock);
  return { target, clock, animator };
}

describe('ScrollAnimator', () => {
  it('animates linearly to the target', async () => {
    const { target, clock, animator } = setup();
    const done = animator.animateTo(1000, { durationMs: 100, easing: 'linear' });
    expect(animator.running).toBe(true);

    clock.frame(50);
    expect(target.value).toBe(500);

    clock.frame(50);
    await expect(done).resolves.toBe('done');
    expect(target.value).toBe(1000);
    expect(animator.running).toBe(false);
  });

  it('applies the easing curve', async () => {
    const { target, clock, animator } = setup();
    const done = animator.animateTo(1000, { durationMs: 100, easing: 'easeOutCubic' });

    clock.frame(50);
    expect(target.value).toBeCloseTo(875, 6);

    clock.frame(50);
    await expect(done).resolves.toBe('done');
  });

  it('cancels the running animation and stops writing', async () => {
    const { target, clock, animator } = setup();
    const done = animator.animateTo(1000, { durationMs: 100, easing: 'linear' });

    clock.frame(30);
    const frozen = target.value;
    animator.cancel();

    await expect(done).resolves.toBe('cancelled');
    clock.frame(100);
    expect(target.value).toBe(frozen);
    expect(animator.running).toBe(false);
  });

  it('cancels the previous animation when a new one starts', async () => {
    const { clock, animator } = setup();
    const first = animator.animateTo(1000, { durationMs: 100, easing: 'linear' });
    clock.frame(20);
    const second = animator.animateTo(0, { durationMs: 100, easing: 'linear' });

    await expect(first).resolves.toBe('cancelled');
    clock.frame(100);
    await expect(second).resolves.toBe('done');
  });

  it('jumps immediately for a zero duration', async () => {
    const { target, animator } = setup();
    const done = animator.animateTo(700, { durationMs: 0, easing: 'linear' });
    await expect(done).resolves.toBe('done');
    expect(target.value).toBe(700);
    expect(animator.running).toBe(false);
  });
});
