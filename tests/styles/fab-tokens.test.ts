import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(process.cwd(), 'src/styles/tokens/components.css'), 'utf8');

function value(token: string): string {
  return new RegExp(`${token}:\\s*([^;]+);`).exec(css)?.[1]?.trim() ?? '';
}

describe('FAB geometry tokens', () => {
  it('use px so the button does not scale with the page root font size', () => {
    for (const token of [
      '--sf-fab-size',
      '--sf-fab-icon-size',
      '--sf-fab-ring-width',
      '--sf-fab-ring-gap',
      '--sf-fab-offset-x',
      '--sf-fab-offset-y',
      '--sf-tooltip-gap',
      '--sf-tooltip-padding',
      '--sf-focus-ring-width',
      '--sf-focus-ring-offset',
    ]) {
      expect(value(token), token).toMatch(/px/);
      expect(value(token), token).not.toMatch(/rem/);
    }
  });

  it('keeps the small size at least 44px wide', () => {
    const sm = /\[data-size=["']sm["']\]\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(sm).toContain('--sf-fab-size: 44px');
  });
});
