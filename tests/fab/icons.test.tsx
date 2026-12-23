import { THEME_IDS } from '@src/core/theme/themes';
import { ThemeIcon } from '@src/fab/icons';
import { render } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';

function markup(theme: (typeof THEME_IDS)[number], direction: 'up' | 'down'): string {
  const { container } = render(<ThemeIcon theme={theme} direction={direction} />);
  return container.innerHTML;
}

describe('ThemeIcon', () => {
  it('renders a hidden svg with geometry for every theme and direction', () => {
    for (const theme of THEME_IDS) {
      for (const direction of ['up', 'down'] as const) {
        const { container } = render(<ThemeIcon theme={theme} direction={direction} />);
        const svg = container.querySelector('svg');
        expect(svg, `${theme}/${direction}`).not.toBeNull();
        expect(svg).toHaveAttribute('aria-hidden', 'true');
        expect(svg).toHaveAttribute('focusable', 'false');
        expect(svg?.querySelectorAll('path,circle,line,rect').length).toBeGreaterThan(0);
      }
    }
  });

  it('draws distinct geometry per theme and direction', () => {
    expect(markup('aurora', 'up')).not.toBe(markup('ink', 'up'));
    expect(markup('aurora', 'up')).not.toBe(markup('aurora', 'down'));
    expect(new Set(THEME_IDS.map((theme) => markup(theme, 'up'))).size).toBe(THEME_IDS.length);
  });
});
