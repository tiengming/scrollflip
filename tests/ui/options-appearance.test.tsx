import type { Translate } from '@src/core/i18n';
import { Segmented, Slider, Toggle } from '@src/ui/controls';
import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../../entrypoints/options/App';
import { FakeSettingsStore } from '../helpers/fakeSettingsStore';

const labels: Record<string, string> = {
  section_appearance: '外观',
  theme_label: '主题',
  theme_aurora: '极光',
  theme_ink: '墨',
  theme_ember: '余烬',
  theme_mint: '薄荷',
  theme_neon: '霓虹',
  theme_paper: '纸',
  intensity_label: '动效强度',
  intensity_calm: '克制',
  intensity_flow: '流动',
  intensity_vivid: '鲜活',
  size_label: '按钮尺寸',
  size_small: '小',
  size_medium: '中',
  size_large: '大',
  color_scheme_label: '明暗',
  scheme_auto: '自动',
  scheme_light: '浅色',
  scheme_dark: '深色',
  preview_title: '实时预览',
  preview_hint: '滚动文章看看按钮的变化。',
  action_scroll_to_top: '回到顶部',
  action_scroll_to_bottom: '滑到底部',
  tooltip_progress: '工具提示',
};

const translate: Translate = (key) => labels[key] ?? key;

function installMetrics(
  element: Element,
  metrics: { scrollHeight: number; clientHeight: number },
): { scrollTop: number } {
  const state = { scrollTop: 0 };
  Object.defineProperty(element, 'scrollHeight', {
    configurable: true,
    get: () => metrics.scrollHeight,
  });
  Object.defineProperty(element, 'clientHeight', {
    configurable: true,
    get: () => metrics.clientHeight,
  });
  Object.defineProperty(element, 'scrollTop', {
    configurable: true,
    get: () => state.scrollTop,
    set: (value: number) => {
      state.scrollTop = Math.max(0, Math.min(value, metrics.scrollHeight - metrics.clientHeight));
    },
  });
  return state;
}

function flushFrames(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

describe('shared controls', () => {
  it('renders a switch', () => {
    const onChange = vi.fn();
    render(<Toggle checked={false} label="启用" onChange={onChange} />);
    const toggle = screen.getByRole('switch', { name: '启用' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(toggle);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('renders a keyboard-navigable segmented control', () => {
    const onChange = vi.fn();
    render(
      <Segmented
        name="强度"
        value="calm"
        onChange={onChange}
        options={[
          { value: 'calm', label: '克制' },
          { value: 'flow', label: '流动' },
          { value: 'vivid', label: '鲜活' },
        ]}
      />,
    );
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    fireEvent.keyDown(screen.getByRole('radio', { name: '克制' }), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith('flow');
    fireEvent.click(screen.getByRole('radio', { name: '鲜活' }));
    expect(onChange).toHaveBeenCalledWith('vivid');
  });

  it('clamps slider output', () => {
    const onChange = vi.fn();
    render(<Slider label="偏移" value={24} min={8} max={64} onChange={onChange} />);
    const slider = screen.getByRole('slider', { name: '偏移' });
    fireEvent.input(slider, { target: { value: '999' } });
    expect(onChange).toHaveBeenLastCalledWith(64);
    fireEvent.input(slider, { target: { value: '-5' } });
    expect(onChange).toHaveBeenLastCalledWith(8);
  });
});

describe('options appearance', () => {
  it('updates settings, preview theme and preview icon', async () => {
    const store = new FakeSettingsStore();
    render(<App store={store} translate={translate} />);

    expect(await screen.findByRole('tab', { name: '外观' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: '墨' }));
    expect(store.updates.at(-1)).toEqual({ theme: 'ink' });
    expect(document.querySelector('.sf-preview .sf-surface')).toHaveAttribute('data-theme', 'ink');

    fireEvent.click(screen.getByRole('radio', { name: '鲜活' }));
    expect(store.updates.at(-1)).toEqual({ intensity: 'vivid' });
    expect(document.querySelector('.sf-preview .sf-surface')).toHaveAttribute(
      'data-intensity',
      'vivid',
    );

    const scroller = screen.getByTestId('preview-scroller');
    installMetrics(scroller, { scrollHeight: 2000, clientHeight: 400 });
    (scroller as HTMLElement).scrollTop = 600;
    scroller.dispatchEvent(new Event('scroll'));
    await flushFrames();

    expect(document.querySelector('.sf-preview .sf-surface')).toHaveAttribute('data-icon', 'up');
  });
});
