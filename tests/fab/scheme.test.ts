import { resolveColorScheme } from '@src/fab/scheme';
import { beforeEach, describe, expect, it, vi } from 'vitest';

function mockMatchMedia(matches: boolean): void {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        matches,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }) as unknown as MediaQueryList,
  );
}

describe('resolveColorScheme', () => {
  beforeEach(() => {
    document.documentElement.style.colorScheme = '';
    vi.restoreAllMocks();
  });

  it('follows the page declaration first', () => {
    document.documentElement.style.colorScheme = 'dark';
    expect(resolveColorScheme('auto', document, window)).toBe('dark');
    document.documentElement.style.colorScheme = 'light';
    expect(resolveColorScheme('auto', document, window)).toBe('light');
  });

  it('falls back to the system when the page declares both or nothing', () => {
    document.documentElement.style.colorScheme = 'normal';
    mockMatchMedia(true);
    expect(resolveColorScheme('auto', document, window)).toBe('dark');

    document.documentElement.style.colorScheme = 'light dark';
    expect(resolveColorScheme('auto', document, window)).toBe('dark');
  });

  it('honours an explicit preference', () => {
    document.documentElement.style.colorScheme = 'dark';
    expect(resolveColorScheme('light', document, window)).toBe('light');
  });
});
