import { EASINGS } from '@src/core/scroll/easing';
import { describe, expect, it } from 'vitest';

describe('EASINGS', () => {
  it('has exact known values', () => {
    expect(EASINGS.easeOutCubic(0.5)).toBe(0.875);
    expect(EASINGS.linear(0.25)).toBe(0.25);
    expect(EASINGS.easeInOutQuint(0.5)).toBe(0.5);
  });

  it('starts at 0 and ends at 1', () => {
    for (const easing of Object.values(EASINGS)) {
      expect(easing(0)).toBe(0);
      expect(easing(1)).toBe(1);
    }
  });

  it('is monotonic', () => {
    for (const easing of Object.values(EASINGS)) {
      let previous = 0;
      for (let i = 0; i <= 20; i++) {
        const value = easing(i / 20);
        expect(value).toBeGreaterThanOrEqual(previous);
        previous = value;
      }
    }
  });
});
