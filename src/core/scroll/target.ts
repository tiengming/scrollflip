export interface Viewport {
  width: number;
  height: number;
}

const SCROLL_OVERFLOW = new Set(['auto', 'scroll', 'overlay']);

export function maxScrollOf(element: Element): number {
  return Math.max(0, element.scrollHeight - element.clientHeight);
}

export function isScrollable(element: Element, minScrollable = 1): boolean {
  return maxScrollOf(element) >= minScrollable;
}

export function documentScroller(doc: Document): Element | null {
  const element = doc.scrollingElement ?? doc.documentElement;
  return element && maxScrollOf(element) > 0 ? element : null;
}

export function visibleAreaOf(element: Element, viewport: Viewport): number {
  const rect = element.getBoundingClientRect();
  const width = Math.max(0, Math.min(rect.right, viewport.width) - Math.max(rect.left, 0));
  const height = Math.max(0, Math.min(rect.bottom, viewport.height) - Math.max(rect.top, 0));
  return width * height;
}

export function findDominantScroller(
  doc: Document,
  viewport: Viewport,
  opts: { minVisibleRatio?: number; minScrollable?: number; maxScan?: number } = {},
): Element | null {
  const minVisibleRatio = opts.minVisibleRatio ?? 0.4;
  const minScrollable = opts.minScrollable ?? 200;
  const maxScan = opts.maxScan ?? 4000;
  const viewportArea = viewport.width * viewport.height;
  if (viewportArea <= 0) return null;

  const elements = doc.querySelectorAll('*');
  const limit = Math.min(elements.length, maxScan);
  let best: Element | null = null;
  let bestArea = 0;

  for (let index = 0; index < limit; index++) {
    const element = elements[index];
    if (!element || !isScrollable(element, minScrollable)) continue;

    const style = doc.defaultView?.getComputedStyle(element);
    if (!style) continue;
    if (!SCROLL_OVERFLOW.has(style.overflowY) && !SCROLL_OVERFLOW.has(style.overflow)) continue;

    const area = visibleAreaOf(element, viewport);
    if (area < viewportArea * minVisibleRatio) continue;
    if (area > bestArea) {
      best = element;
      bestArea = area;
    }
  }

  return best;
}

export function resolveInitialScroller(doc: Document, viewport: Viewport): Element | null {
  return documentScroller(doc) ?? findDominantScroller(doc, viewport);
}
