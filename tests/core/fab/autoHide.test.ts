import {
  type AutoHideContext,
  HIDE_AFTER_DOWN_MS,
  SHOW_AFTER_IDLE_MS,
  shouldShow,
  TOP_GRACE_MS,
} from '@src/core/fab/autoHide';
import { describe, expect, it } from 'vitest';

const base = {
  mode: 'auto',
  hideAtTop: false,
  zone: 'middle',
  direction: 'down',
  msSinceScroll: 0,
  msSinceDirectionChange: 0,
  msAtTop: 9999,
  msAtBottom: 0,
  hovered: false,
  focused: false,
  animating: false,
} satisfies AutoHideContext;

const show = (patch: Partial<AutoHideContext>): boolean => shouldShow({ ...base, ...patch });

describe('shouldShow', () => {
  it('keeps the button while scrolling down starts', () => {
    expect(show({})).toBe(true);
  });

  it('hides after scrolling down for a while, shows on up or idle', () => {
    expect(show({ msSinceDirectionChange: HIDE_AFTER_DOWN_MS })).toBe(false);
    expect(show({ msSinceDirectionChange: HIDE_AFTER_DOWN_MS, direction: 'up' })).toBe(true);
    expect(
      show({ msSinceDirectionChange: HIDE_AFTER_DOWN_MS, msSinceScroll: SHOW_AFTER_IDLE_MS }),
    ).toBe(true);
  });

  it('stays visible at the bottom', () => {
    expect(show({ zone: 'bottom', msSinceDirectionChange: 999 })).toBe(true);
  });

  it('honours the top grace period when hideAtTop is on', () => {
    expect(show({ zone: 'top', hideAtTop: true, msAtTop: 100 })).toBe(true);
    expect(show({ zone: 'top', hideAtTop: true, msAtTop: TOP_GRACE_MS })).toBe(false);
    expect(show({ zone: 'top', hideAtTop: true, msAtTop: TOP_GRACE_MS + 1, hovered: true })).toBe(
      true,
    );
  });

  it('always shows in always mode', () => {
    expect(show({ mode: 'always', msSinceDirectionChange: 9999 })).toBe(true);
  });

  it('hides at rest in minimal mode but shows while scrolling up', () => {
    expect(show({ mode: 'minimal', direction: 'idle', msSinceScroll: 999 })).toBe(false);
    expect(show({ mode: 'minimal', direction: 'up', msSinceScroll: 100 })).toBe(true);
  });

  it('gives minimal mode a grace period at the ends', () => {
    expect(show({ mode: 'minimal', zone: 'bottom', msAtBottom: 100 })).toBe(true);
    expect(show({ mode: 'minimal', zone: 'bottom', msAtBottom: TOP_GRACE_MS })).toBe(false);
    expect(show({ mode: 'minimal', zone: 'top', hideAtTop: true, msAtTop: TOP_GRACE_MS })).toBe(
      false,
    );
  });

  it('is forced visible by hover, focus or an animation', () => {
    expect(show({ mode: 'minimal', direction: 'idle', hovered: true })).toBe(true);
    expect(show({ mode: 'minimal', direction: 'idle', focused: true })).toBe(true);
    expect(show({ mode: 'minimal', direction: 'idle', animating: true })).toBe(true);
  });
});
