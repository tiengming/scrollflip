import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findTokenViolations } from '../../scripts/check-tokens';

function fixture(name: string): string {
  return readFileSync(resolve(process.cwd(), 'tests/fixtures/tokens', name), 'utf8');
}

describe('findTokenViolations', () => {
  it('accepts token-only component CSS', () => {
    expect(findTokenViolations(fixture('clean.css'), 'src/styles/fab.css')).toEqual([]);
  });

  it('flags raw color, px and duration literals', () => {
    const violations = findTokenViolations(fixture('violation.css'), 'src/styles/fab.css');
    expect(violations).toHaveLength(3);
    expect(violations.map((violation) => violation.message)).toEqual([
      'raw color literal; use a --sf-* token',
      'raw px value; use a --sf-* token',
      'raw time value; use a --sf-* token',
    ]);
  });

  it('allows raw values in token definition files', () => {
    expect(
      findTokenViolations(
        '#ff0000; margin: 12px; transition: 300ms;',
        'src/styles/themes/aurora.css',
      ),
    ).toEqual([]);
  });
});
