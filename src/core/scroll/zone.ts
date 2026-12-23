export type ScrollZone = 'top' | 'middle' | 'bottom';
export type IconDirection = 'up' | 'down';

export interface ZoneThresholds {
  topEnter: number;
  topExit: number;
  bottomEnter: number;
  bottomExit: number;
}

export const DEFAULT_ZONE_THRESHOLDS: ZoneThresholds = {
  topEnter: 8,
  topExit: 24,
  bottomEnter: 8,
  bottomExit: 24,
};

export function nextZone(
  prev: ScrollZone | null,
  scrollTop: number,
  maxScroll: number,
  thresholds: Partial<ZoneThresholds> = {},
): ScrollZone {
  if (maxScroll <= 0) return 'top';

  const t = { ...DEFAULT_ZONE_THRESHOLDS, ...thresholds };

  const inTop = prev === 'top' ? scrollTop <= t.topExit : scrollTop <= t.topEnter;
  if (inTop) return 'top';

  const distanceToBottom = maxScroll - scrollTop;
  const inBottom =
    prev === 'bottom' ? distanceToBottom <= t.bottomExit : distanceToBottom <= t.bottomEnter;

  return inBottom ? 'bottom' : 'middle';
}

export function iconForZone(zone: ScrollZone): IconDirection {
  return zone === 'top' ? 'down' : 'up';
}
