import type { IconDirection, ScrollZone } from '@src/core/scroll/zone';

export interface FabViewState {
  icon: IconDirection;
  progress: number;
  visible: boolean;
  animating: boolean;
  zone: ScrollZone;
  actionLabel: string;
  tooltipText: string;
  ringVisible: boolean;
  pulseKey: number;
}
