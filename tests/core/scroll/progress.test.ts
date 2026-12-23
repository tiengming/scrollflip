import { progressOf, quantizeProgress } from '@src/core/scroll/progress';
import { describe, expect, it } from 'vitest';

describe('progressOf', () => {
  it('is zero without scrollable space', () => {
    expect(progressOf(0, 0)).toBe(0);
    expect(progressOf(100, 0)).toBe(0);
  });

  it('clamps between 0 and 1', () => {
    expect(progressOf(-50, 1000)).toBe(0);
    expect(progressOf(0, 1000)).toBe(0);
    expect(progressOf(500, 1000)).toBe(0.5);
    expect(progressOf(2000, 1000)).toBe(1);
  });
});

describe('quantizeProgress', () => {
  it('rounds to the nearest step', () => {
    expect(quantizeProgress(0.424)).toBeCloseTo(0.425, 10);
    expect(quantizeProgress(0.424, 0.05)).toBeCloseTo(0.4, 10);
    expect(quantizeProgress(1)).toBe(1);
    expect(quantizeProgress(0)).toBe(0);
  });
});
