import { SCROLL_PRESETS } from '@src/core/scroll/presets';
import { describe, expect, it } from 'vitest';

describe('SCROLL_PRESETS', () => {
  it('exposes the documented durations', () => {
    expect(SCROLL_PRESETS.instant.duration(5000)).toBe(0);
    expect(SCROLL_PRESETS.snappy.duration(5000)).toBe(280);
    expect(SCROLL_PRESETS.smooth.duration(0)).toBe(320);
    expect(SCROLL_PRESETS.smooth.duration(99999)).toBe(900);
    expect(SCROLL_PRESETS.glide.duration(0)).toBe(600);
    expect(SCROLL_PRESETS.glide.duration(99999)).toBe(1400);
  });

  it('scales with distance and never decreases', () => {
    for (const preset of Object.values(SCROLL_PRESETS)) {
      expect(preset.duration(1000)).toBeLessThanOrEqual(preset.duration(2000));
    }
    expect(SCROLL_PRESETS.smooth.duration(500)).toBeGreaterThan(SCROLL_PRESETS.smooth.duration(0));
  });

  it('maps each preset to its easing', () => {
    expect(SCROLL_PRESETS.instant.easing).toBe('linear');
    expect(SCROLL_PRESETS.snappy.easing).toBe('easeOutCubic');
    expect(SCROLL_PRESETS.smooth.easing).toBe('easeOutCubic');
    expect(SCROLL_PRESETS.glide.easing).toBe('easeInOutQuint');
  });
});
