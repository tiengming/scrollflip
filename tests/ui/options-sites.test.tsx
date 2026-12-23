import type { Translate } from '@src/core/i18n';
import { DEFAULT_SETTINGS } from '@src/core/settings/schema';
import { AboutSection } from '@src/ui/about';
import { SiteList, SitesSection } from '@src/ui/SiteList';
import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';

const labels: Record<string, string | ((subs?: string | string[]) => string)> = {
  section_sites: '站点',
  sites_excluded_title: '不在此显示',
  sites_always_title: '在此常显',
  site_add_placeholder: 'example.com',
  site_add: '添加',
  site_remove: (subs) => `移除 ${Array.isArray(subs) ? subs[0] : subs}`,
  site_invalid: '域名无效',
  site_duplicate: '该站点已在列表中',
  site_limit: (subs) => `最多保存 ${Array.isArray(subs) ? subs[0] : subs} 条站点规则`,
  section_about: '关于',
  about_version: (subs) => `版本 ${Array.isArray(subs) ? subs[0] : subs}`,
  about_privacy_title: '隐私',
  about_privacy_body: '不收集数据。',
  about_tagline: '在顶部与底部之间，一键往返。',
  about_craft_title: '用心之作',
  about_craft_body: '六套自绘主题、三档动效，没有引入任何图标或动画库。',
  about_repo: 'GitHub 项目主页',
  reset_settings: '恢复默认设置',
  reset_confirm: '确认恢复默认设置？',
  reset_confirm_action: '确认恢复',
  cancel: '取消',
};

const translate: Translate = (key, subs) => {
  const entry = labels[key];
  if (typeof entry === 'function') return entry(subs);
  return entry ?? key;
};

describe('SiteList', () => {
  it('adds a normalized host, explains errors and removes entries', () => {
    const onAdd = vi.fn();
    const onRemove = vi.fn();
    render(
      <SiteList
        title="不在此显示"
        hosts={['existing.com']}
        limit={2}
        onAdd={onAdd}
        onRemove={onRemove}
        translate={translate}
      />,
    );

    const input = screen.getByRole('textbox', { name: '不在此显示' });
    const form = input.closest('form') as HTMLFormElement;

    fireEvent.input(input, { target: { value: 'https://a.example.com/x' } });
    fireEvent.submit(form);
    expect(onAdd).toHaveBeenCalledWith('a.example.com');

    fireEvent.input(input, { target: { value: 'not a host' } });
    fireEvent.submit(form);
    expect(screen.getByText('域名无效')).toBeInTheDocument();

    fireEvent.input(input, { target: { value: 'existing.com' } });
    fireEvent.submit(form);
    expect(screen.getByText('该站点已在列表中')).toBeInTheDocument();
    expect(onAdd).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: '移除 existing.com' }));
    expect(onRemove).toHaveBeenCalledWith('existing.com');
  });

  it('reports the rule limit', () => {
    const onAdd = vi.fn();
    render(
      <SiteList
        title="不在此显示"
        hosts={['a.com', 'b.com']}
        limit={2}
        onAdd={onAdd}
        onRemove={vi.fn()}
        translate={translate}
      />,
    );

    const input = screen.getByRole('textbox', { name: '不在此显示' });
    fireEvent.input(input, { target: { value: 'c.com' } });
    fireEvent.submit(input.closest('form') as HTMLFormElement);

    expect(screen.getByText('最多保存 2 条站点规则')).toBeInTheDocument();
    expect(onAdd).not.toHaveBeenCalled();
  });
});

describe('SitesSection', () => {
  it('applies a site rule through setSiteMode', () => {
    const update = vi.fn();
    render(<SitesSection settings={DEFAULT_SETTINGS} update={update} translate={translate} />);

    const input = screen.getAllByRole('textbox')[0] as HTMLInputElement;
    fireEvent.input(input, { target: { value: 'a.example.com' } });
    fireEvent.submit(input.closest('form') as HTMLFormElement);

    expect(update).toHaveBeenCalledWith({
      siteRules: { excluded: ['a.example.com'], alwaysShow: [] },
    });
  });
});

describe('AboutSection', () => {
  it('introduces the extension, its version and its craft', () => {
    render(
      <AboutSection
        settings={DEFAULT_SETTINGS}
        replace={vi.fn()}
        version="0.1.0"
        translate={translate}
      />,
    );

    expect(screen.getByText('ScrollFlip')).toBeInTheDocument();
    expect(screen.getByText('在顶部与底部之间，一键往返。')).toBeInTheDocument();
    expect(screen.getByText('版本 0.1.0')).toBeInTheDocument();
    expect(screen.getByText('隐私')).toBeInTheDocument();
    expect(screen.getByText('不收集数据。')).toBeInTheDocument();
    expect(screen.getByText('用心之作')).toBeInTheDocument();
    expect(
      screen.getByText('六套自绘主题、三档动效，没有引入任何图标或动画库。'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'GitHub 项目主页' })).toHaveAttribute(
      'href',
      'https://github.com/tiengming/scrollflip',
    );
  });

  it('restores defaults after confirmation', () => {
    const replace = vi.fn();
    render(
      <AboutSection
        settings={DEFAULT_SETTINGS}
        replace={replace}
        version="0.1.0"
        translate={translate}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '恢复默认设置' }));
    fireEvent.click(screen.getByRole('button', { name: '确认恢复' }));

    expect(replace).toHaveBeenCalledWith(DEFAULT_SETTINGS);
  });
});
