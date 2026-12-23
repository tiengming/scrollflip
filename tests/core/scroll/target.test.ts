import {
  documentScroller,
  findDominantScroller,
  isScrollable,
  maxScrollOf,
  resolveInitialScroller,
  visibleAreaOf,
} from '@src/core/scroll/target';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const viewport = { width: 1200, height: 800 };

function setMetrics(
  element: Element,
  metrics: {
    scrollHeight: number;
    clientHeight: number;
    rect?: { top: number; left: number; width: number; height: number };
  },
): void {
  Object.defineProperty(element, 'scrollHeight', {
    configurable: true,
    value: metrics.scrollHeight,
  });
  Object.defineProperty(element, 'clientHeight', {
    configurable: true,
    value: metrics.clientHeight,
  });
  if (metrics.rect) {
    const { top, left, width, height } = metrics.rect;
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
      top,
      left,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
      toJSON: () => ({}),
    } as DOMRect);
  }
}

describe('scroll target helpers', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    setMetrics(document.documentElement, { scrollHeight: 800, clientHeight: 800 });
  });

  it('computes max scroll and scrollability', () => {
    const scroller = document.createElement('div');
    setMetrics(scroller, { scrollHeight: 2000, clientHeight: 800 });
    expect(maxScrollOf(scroller)).toBe(1200);
    expect(isScrollable(scroller, 200)).toBe(true);

    const tiny = document.createElement('div');
    setMetrics(tiny, { scrollHeight: 1000, clientHeight: 920 });
    expect(isScrollable(tiny, 200)).toBe(false);
  });

  it('detects the document scroller only when it can scroll', () => {
    expect(documentScroller(document)).toBeNull();
    setMetrics(document.documentElement, { scrollHeight: 5000, clientHeight: 800 });
    expect(documentScroller(document)).toBe(document.documentElement);
  });

  it('computes the visible area intersection', () => {
    const element = document.createElement('div');
    setMetrics(element, {
      scrollHeight: 0,
      clientHeight: 0,
      rect: { top: 0, left: 0, width: 600, height: 400 },
    });
    expect(visibleAreaOf(element, viewport)).toBe(240_000);

    setMetrics(element, {
      scrollHeight: 0,
      clientHeight: 0,
      rect: { top: -100, left: -100, width: 600, height: 400 },
    });
    expect(visibleAreaOf(element, viewport)).toBe(150_000);

    setMetrics(element, {
      scrollHeight: 0,
      clientHeight: 0,
      rect: { top: 900, left: 0, width: 600, height: 400 },
    });
    expect(visibleAreaOf(element, viewport)).toBe(0);
  });

  it('finds the dominant visible scroller', () => {
    const panel = document.createElement('div');
    panel.style.overflowY = 'auto';
    setMetrics(panel, {
      scrollHeight: 3000,
      clientHeight: 800,
      rect: { top: 0, left: 0, width: 720, height: 800 },
    });
    document.body.append(panel);

    const tiny = document.createElement('div');
    tiny.style.overflowY = 'auto';
    setMetrics(tiny, {
      scrollHeight: 500,
      clientHeight: 420,
      rect: { top: 0, left: 0, width: 100, height: 100 },
    });
    document.body.append(tiny);

    expect(findDominantScroller(document, viewport)).toBe(panel);
    expect(findDominantScroller(document, viewport, { minVisibleRatio: 0.9 })).toBeNull();
    expect(findDominantScroller(document, viewport, { maxScan: 0 })).toBeNull();
  });

  it('skips invisible scrollers', () => {
    const hidden = document.createElement('div');
    hidden.style.overflowY = 'auto';
    setMetrics(hidden, {
      scrollHeight: 3000,
      clientHeight: 800,
      rect: { top: 0, left: 0, width: 0, height: 0 },
    });
    document.body.append(hidden);
    expect(findDominantScroller(document, viewport)).toBeNull();
  });

  it('resolves the document first, then the dominant panel', () => {
    const panel = document.createElement('div');
    panel.style.overflowY = 'auto';
    setMetrics(panel, {
      scrollHeight: 3000,
      clientHeight: 800,
      rect: { top: 0, left: 0, width: 720, height: 800 },
    });
    document.body.append(panel);

    expect(resolveInitialScroller(document, viewport)).toBe(panel);

    setMetrics(document.documentElement, { scrollHeight: 5000, clientHeight: 800 });
    expect(resolveInitialScroller(document, viewport)).toBe(document.documentElement);
  });
});
