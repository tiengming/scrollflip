import { DEFAULT_SETTINGS, type Settings } from '@src/core/settings/schema';
import { FabSurface } from '@src/fab/FabSurface';
import type { FabViewState } from '@src/fab/types';
import { fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';

function baseView(patch: Partial<FabViewState> = {}): FabViewState {
  return {
    icon: 'up',
    progress: 0,
    visible: true,
    animating: false,
    zone: 'middle',
    actionLabel: '回到顶部',
    tooltipText: '回到顶部 · 42%',
    ringVisible: true,
    pulseKey: 0,
    ...patch,
  };
}

function setup(viewPatch: Partial<FabViewState> = {}, settingsPatch: Partial<Settings> = {}) {
  const props = {
    onActivate: vi.fn(),
    onSecondary: vi.fn(),
    onHoverChange: vi.fn(),
    onFocusChange: vi.fn(),
  };
  render(
    <FabSurface
      settings={{ ...DEFAULT_SETTINGS, ...settingsPatch }}
      scheme="dark"
      view={baseView(viewPatch)}
      {...props}
    />,
  );
  return { ...props, button: document.querySelector('.sf-fab') as HTMLButtonElement };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('FabSurface', () => {
  it('applies settings, position and progress', () => {
    setup(
      { icon: 'down', progress: 0.42, zone: 'top', actionLabel: '到页面底部' },
      {
        theme: 'ink',
        intensity: 'vivid',
        size: 'lg',
        position: { corner: 'tl', offsetX: 12, offsetY: 30 },
      },
    );

    const surface = document.querySelector('.sf-surface') as HTMLElement;
    expect(screen.getByRole('button', { name: '到页面底部' })).toBeInTheDocument();
    expect(surface).toHaveAttribute('data-theme', 'ink');
    expect(surface).toHaveAttribute('data-intensity', 'vivid');
    expect(surface).toHaveAttribute('data-size', 'lg');
    expect(surface).toHaveAttribute('data-scheme', 'dark');
    expect(surface).toHaveAttribute('data-corner', 'tl');
    expect(surface.getAttribute('style')).toContain('--sf-user-offset-x: 12px');
    expect(surface.getAttribute('style')).toContain('--sf-user-offset-y: 30px');
    const progress = document.querySelector('.sf-ring__progress') as SVGElement;
    expect(progress.style.getPropertyValue('--sf-progress')).toBe('0.42');
    expect(progress.style.getPropertyValue('--sf-dash-offset')).toBe('58');
  });

  it('is hidden from interaction when not visible', () => {
    const { button } = setup({ visible: false });
    expect(document.querySelector('.sf-surface')).toHaveAttribute('aria-hidden', 'true');
    expect(button).toHaveAttribute('tabindex', '-1');
  });

  it('reports hover and focus', () => {
    const { button, onHoverChange, onFocusChange } = setup();
    fireEvent.pointerEnter(button);
    expect(onHoverChange).toHaveBeenLastCalledWith(true);
    fireEvent.pointerLeave(button);
    expect(onHoverChange).toHaveBeenLastCalledWith(false);
    fireEvent.focus(button);
    expect(onFocusChange).toHaveBeenLastCalledWith(true);
    fireEvent.blur(button);
    expect(onFocusChange).toHaveBeenLastCalledWith(false);
  });

  it('ignores activation while hidden', () => {
    const { button, onActivate, onSecondary } = setup({ visible: false });
    fireEvent.click(button);
    fireEvent.click(button, { shiftKey: true });
    expect(onActivate).not.toHaveBeenCalled();
    expect(onSecondary).not.toHaveBeenCalled();
  });

  it('exposes the tooltip text to assistive technology', () => {
    setup({ tooltipText: '回到顶部 · 42%' });
    expect(screen.getByRole('button')).toHaveAttribute('aria-description', '回到顶部 · 42%');
  });

  it('distinguishes long press, short press and shift click', () => {
    vi.useFakeTimers();
    const { button, onActivate, onSecondary } = setup();

    fireEvent.pointerDown(button);
    vi.advanceTimersByTime(500);
    fireEvent.pointerUp(button);
    expect(onSecondary).toHaveBeenCalledTimes(1);
    expect(onActivate).not.toHaveBeenCalled();

    fireEvent.click(button);
    expect(onActivate).not.toHaveBeenCalled();

    fireEvent.click(button);
    expect(onActivate).toHaveBeenCalledTimes(1);

    fireEvent.click(button, { shiftKey: true });
    expect(onSecondary).toHaveBeenCalledTimes(2);

    fireEvent.pointerDown(button);
    fireEvent.pointerLeave(button);
    vi.advanceTimersByTime(600);
    fireEvent.pointerUp(button);
    expect(onSecondary).toHaveBeenCalledTimes(2);
  });
});
