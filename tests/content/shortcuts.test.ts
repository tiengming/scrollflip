import { matchesShortcut, parseShortcut, shortcutFromEvent } from '@src/core/shortcuts';
import { describe, expect, it } from 'vitest';

describe('shortcutFromEvent', () => {
  it('serializes modifiers in a stable order', () => {
    expect(shortcutFromEvent({ key: 'ArrowUp', altKey: true })).toBe('Alt+ArrowUp');
    expect(shortcutFromEvent({ key: 'a', ctrlKey: true, shiftKey: true })).toBe('Ctrl+Shift+A');
    expect(
      shortcutFromEvent({
        key: 'k',
        metaKey: true,
        altKey: true,
        ctrlKey: true,
        shiftKey: true,
      }),
    ).toBe('Ctrl+Alt+Shift+Meta+K');
  });

  it('requires a modifier and ignores modifier keys', () => {
    expect(shortcutFromEvent({ key: 'a' })).toBeNull();
    expect(shortcutFromEvent({ key: 'Shift', shiftKey: true })).toBeNull();
  });
});

describe('parseShortcut', () => {
  it('parses known modifiers', () => {
    expect(parseShortcut('Alt+ArrowUp')).toEqual({
      key: 'ArrowUp',
      alt: true,
      ctrl: false,
      shift: false,
      meta: false,
    });
    expect(parseShortcut('Ctrl+Shift+A')).toMatchObject({ ctrl: true, shift: true, key: 'A' });
    expect(parseShortcut('Cmd+K')).toMatchObject({ meta: true, key: 'K' });
  });

  it('rejects invalid input', () => {
    expect(parseShortcut('ArrowUp')).toBeNull();
    expect(parseShortcut('Alt+')).toBeNull();
    expect(parseShortcut('Hyper+K')).toBeNull();
  });
});

describe('matchesShortcut', () => {
  const shortcut = parseShortcut('Alt+ArrowUp') as NonNullable<ReturnType<typeof parseShortcut>>;

  it('compares the key and every modifier exactly', () => {
    expect(matchesShortcut({ key: 'ArrowUp', altKey: true }, shortcut)).toBe(true);
    expect(matchesShortcut({ key: 'ArrowUp', altKey: false }, shortcut)).toBe(false);
    expect(matchesShortcut({ key: 'ArrowUp', altKey: true, ctrlKey: true }, shortcut)).toBe(false);
  });
});
