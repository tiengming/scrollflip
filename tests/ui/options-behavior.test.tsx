import type { Translate } from '@src/core/i18n';
import { DEFAULT_SETTINGS } from '@src/core/settings/schema';
import { BehaviorSection } from '@src/ui/behavior';
import { ShortcutRecorder } from '@src/ui/ShortcutRecorder';
import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';

const labels: Record<string, string> = {
  section_behavior: '行为',
  section_shortcuts: '快捷键',
  auto_hide_label: '自动隐藏',
  auto_hide_always: '常显',
  auto_hide_auto: '智能',
  auto_hide_minimal: '极简',
  auto_hide_at_top: '顶部也隐藏',
  scroll_animation_label: '滚动动画',
  scroll_instant: '立即',
  scroll_snappy: '干脆',
  scroll_smooth: '顺滑',
  scroll_glide: '悠然',
  position_label: '位置',
  corner_tl: '左上',
  corner_tr: '右上',
  corner_bl: '左下',
  corner_br: '右下',
  offset_x: '水平偏移',
  offset_y: '垂直偏移',
  progress_ring_label: '显示进度环',
  tooltip_label: '显示悬停提示',
  reduced_motion_label: '尊重系统的减少动效设置',
  shortcuts_enabled: '启用快捷键',
  shortcut_to_top: '回到顶部',
  shortcut_to_bottom: '滑到底部',
  shortcut_reset: '复位',
  shortcut_invalid: '请至少使用一个修饰键',
};

const translate: Translate = (key) => labels[key] ?? key;

describe('BehaviorSection', () => {
  it('updates position, auto-hide and scroll animation', () => {
    const update = vi.fn();
    render(<BehaviorSection settings={DEFAULT_SETTINGS} update={update} translate={translate} />);

    fireEvent.click(screen.getByRole('radio', { name: '左上' }));
    expect(update).toHaveBeenLastCalledWith({ position: { corner: 'tl' } });

    fireEvent.change(screen.getByLabelText('水平偏移'), { target: { value: '40' } });
    expect(update).toHaveBeenLastCalledWith({ position: { offsetX: 40 } });

    fireEvent.click(screen.getByRole('radio', { name: '极简' }));
    expect(update).toHaveBeenLastCalledWith({ autoHide: { mode: 'minimal' } });

    fireEvent.click(screen.getByRole('radio', { name: '悠然' }));
    expect(update).toHaveBeenLastCalledWith({ scrollAnimation: 'glide' });
  });
});

describe('ShortcutRecorder', () => {
  function setup() {
    const onChange = vi.fn();
    const onClear = vi.fn();
    render(
      <ShortcutRecorder
        label="回到顶部"
        value="Alt+ArrowUp"
        defaultValue="Alt+ArrowUp"
        onChange={onChange}
        onClear={onClear}
        translate={translate}
      />,
    );
    return { onChange, onClear, recorder: screen.getByRole('textbox', { name: '回到顶部' }) };
  }

  it('records a combo with a modifier', () => {
    const { onChange, recorder } = setup();
    recorder.focus();
    fireEvent.keyDown(recorder, { key: 'ArrowUp', altKey: true });
    expect(onChange).toHaveBeenCalledWith('Alt+ArrowUp');
  });

  it('ignores keys without a modifier and explains why', () => {
    const { onChange, recorder } = setup();
    fireEvent.keyDown(recorder, { key: 'a' });
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('请至少使用一个修饰键')).toBeInTheDocument();
  });

  it('clears on Escape and resets to the default', () => {
    const { onChange, onClear, recorder } = setup();
    fireEvent.keyDown(recorder, { key: 'Escape' });
    expect(onClear).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '复位' }));
    expect(onChange).toHaveBeenCalledWith('Alt+ArrowUp');
  });
});
