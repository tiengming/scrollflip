import type { ScrollZone } from '@src/core/scroll/zone';
import type { AutoHideMode } from '@src/core/settings/schema';

export const HIDE_AFTER_DOWN_MS = 450;
export const SHOW_AFTER_IDLE_MS = 500;
export const TOP_GRACE_MS = 4000;

export interface AutoHideContext {
  mode: AutoHideMode;
  hideAtTop: boolean;
  zone: ScrollZone;
  direction: 'up' | 'down' | 'idle';
  msSinceScroll: number;
  msSinceDirectionChange: number;
  msAtTop: number;
  msAtBottom: number;
  hovered: boolean;
  focused: boolean;
  animating: boolean;
}

export function shouldShow(context: AutoHideContext): boolean {
  if (context.hovered || context.focused || context.animating) return true;
  if (context.mode === 'always') return true;

  if (context.zone === 'bottom') {
    return context.mode === 'minimal' ? context.msAtBottom < TOP_GRACE_MS : true;
  }

  if (context.zone === 'top') {
    return context.hideAtTop ? context.msAtTop < TOP_GRACE_MS : true;
  }

  if (context.mode === 'minimal') {
    return context.direction === 'up' && context.msSinceScroll < SHOW_AFTER_IDLE_MS;
  }

  const scrollingDown = context.direction === 'down' && context.msSinceScroll < SHOW_AFTER_IDLE_MS;
  return !(scrollingDown && context.msSinceDirectionChange >= HIDE_AFTER_DOWN_MS);
}
