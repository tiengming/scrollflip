import { DEFAULT_SETTINGS } from '@src/core/settings/schema';
import { createFabHost, type FabHost } from '@src/fab/ShadowHost';
import type { FabViewState } from '@src/fab/types';
import { afterEach, describe, expect, it, vi } from 'vitest';

const view: FabViewState = {
  icon: 'up',
  progress: 0.3,
  visible: true,
  animating: false,
  zone: 'middle',
  actionLabel: '回到顶部',
  tooltipText: '回到顶部 · 30%',
  ringVisible: true,
  pulseKey: 0,
};

const hosts: FabHost[] = [];

function makeHost(): FabHost {
  const host = createFabHost(document, DEFAULT_SETTINGS);
  hosts.push(host);
  return host;
}

afterEach(() => {
  for (const host of hosts.splice(0)) host.destroy();
  vi.unstubAllGlobals();
});

describe('createFabHost', () => {
  it('creates an isolated host and renders into the shadow root', () => {
    const host = makeHost();

    expect(host.element.parentElement).toBe(document.documentElement);
    expect(host.element.shadowRoot).toBe(host.shadow);
    expect(host.shadow.querySelector('button.sf-fab')).toBeInTheDocument();

    expect(host.element.style.getPropertyValue('all')).toBe('initial');
    expect(host.element.style.getPropertyPriority('all')).toBe('important');
    expect(host.element.style.getPropertyValue('position')).toBe('fixed');
    expect(host.element.style.getPropertyPriority('position')).toBe('important');

    expect(document.head.querySelector('style[data-scrollflip]')).toBeNull();
  });

  it('falls back to a style tag, updates and destroys', () => {
    vi.stubGlobal('CSSStyleSheet', undefined);
    const host = makeHost();

    expect(host.shadow.querySelector('style[data-scrollflip]')?.textContent).toContain(
      '--sf-fab-size',
    );

    host.setSettings({ ...DEFAULT_SETTINGS, theme: 'neon' }, 'dark');
    expect(host.shadow.querySelector('.sf-surface')).toHaveAttribute('data-theme', 'neon');
    expect(host.shadow.querySelector('.sf-surface')).toHaveAttribute('data-scheme', 'dark');

    host.setView({ ...view, icon: 'down', actionLabel: '滑到底部' });
    expect(host.shadow.querySelector('button.sf-fab')).toHaveAttribute('aria-label', '滑到底部');

    host.destroy();
    expect(host.element.isConnected).toBe(false);
  });
});
