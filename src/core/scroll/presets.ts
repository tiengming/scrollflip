import type { ScrollAnimation } from '@src/core/settings/schema';
import type { EasingName } from './easing';

export interface ScrollPreset {
  easing: EasingName;
  duration(distancePx: number): number;
}

function clamp(min: number, max: number, value: number): number {
  return Math.min(max, Math.max(min, value));
}

export const SCROLL_PRESETS: Record<ScrollAnimation, ScrollPreset> = {
  instant: { easing: 'linear', duration: () => 0 },
  snappy: { easing: 'easeOutCubic', duration: () => 280 },
  smooth: {
    easing: 'easeOutCubic',
    duration: (distance) => clamp(320, 900, 260 + 0.18 * Math.abs(distance)),
  },
  glide: {
    easing: 'easeInOutQuint',
    duration: (distance) => clamp(600, 1400, 450 + 0.35 * Math.abs(distance)),
  },
};
