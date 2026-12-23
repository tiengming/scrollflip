import type { Translate } from '@src/core/i18n';
import type { SiteInfoResponse } from '@src/core/messaging';
import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { PopupApp } from '../../entrypoints/popup/App';
import { FakeSettingsStore } from '../helpers/fakeSettingsStore';

const labels: Record<string, string> = {
  popup_title: 'ScrollFlip',
  popup_enabled: '启用 ScrollFlip',
  site_mode_default: '默认',
  site_mode_off: '此站关闭',
  site_mode_always: '此站常显',
  site_unavailable: '当前页面不可用',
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
  open_settings: '打开设置',
  section_sites: '站点',
};

const translate: Translate = (key) => labels[key] ?? key;

function setup(siteInfo: SiteInfoResponse | null = { host: 'a.com', mode: 'default' }) {
  const store = new FakeSettingsStore();
  const openOptions = vi.fn();
  render(
    <PopupApp store={store} siteInfo={siteInfo} translate={translate} openOptions={openOptions} />,
  );
  return { store, openOptions };
}

describe('PopupApp', () => {
  it('toggles the extension, the site mode and the theme, and opens options', () => {
    const { store, openOptions } = setup();
    expect(document.documentElement).toHaveAttribute('data-theme', 'aurora');

    fireEvent.click(screen.getByRole('switch', { name: '启用 ScrollFlip' }));
    expect(store.updates.at(-1)).toEqual({ enabled: false });

    fireEvent.click(screen.getByRole('radio', { name: '此站关闭' }));
    expect(store.updates.at(-1)).toEqual({
      siteRules: { excluded: ['a.com'], alwaysShow: [] },
    });

    fireEvent.click(screen.getByRole('radio', { name: '霓虹' }));
    expect(store.updates.at(-1)).toEqual({ theme: 'neon' });
    expect(document.documentElement).toHaveAttribute('data-theme', 'neon');

    fireEvent.click(screen.getByRole('button', { name: '打开设置' }));
    expect(openOptions).toHaveBeenCalled();
  });

  it('disables site controls when the page is unavailable', () => {
    setup(null);
    expect(screen.getByText('当前页面不可用')).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: '此站关闭' })).toBeNull();
  });
});
