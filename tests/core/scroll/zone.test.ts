import { iconForZone, nextZone } from '@src/core/scroll/zone';
import { describe, expect, it } from 'vitest';

describe('nextZone', () => {
  it('enters the top zone near the beginning', () => {
    expect(nextZone(null, 0, 4200)).toBe('top');
    expect(nextZone(null, 8, 4200)).toBe('top');
    expect(nextZone(null, 9, 4200)).toBe('middle');
  });

  it('uses hysteresis to leave the top zone', () => {
    expect(nextZone('top', 20, 4200)).toBe('top');
    expect(nextZone('top', 24, 4200)).toBe('top');
    expect(nextZone('top', 25, 4200)).toBe('middle');
  });

  it('uses hysteresis at the bottom', () => {
    expect(nextZone('middle', 4193, 4200)).toBe('bottom');
    expect(nextZone('bottom', 4180, 4200)).toBe('bottom');
    expect(nextZone('bottom', 4175, 4200)).toBe('middle');
  });

  it('treats a non-scrollable page as top', () => {
    expect(nextZone(null, 0, 0)).toBe('top');
    expect(nextZone('middle', 100, 0)).toBe('top');
  });
});

describe('iconForZone', () => {
  it('points down at the top and up everywhere else', () => {
    expect(iconForZone('top')).toBe('down');
    expect(iconForZone('middle')).toBe('up');
    expect(iconForZone('bottom')).toBe('up');
  });
});
