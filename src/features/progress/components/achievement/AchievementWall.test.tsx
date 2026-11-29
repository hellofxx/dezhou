import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { useRef, useState } from 'react';
import { render, cleanup, fireEvent, waitFor } from '@testing-library/react';
import AchievementWall from './AchievementWall';
import { useProgressStore } from '../../store';
import { ACHIEVEMENTS } from '../../data/achievements';
import { FOCUS_RING } from '@/shared/components/ui/focusRing';
import { configureA11yDocument, expectNoA11yViolations } from '@/test-utils/a11y';

/**
 * AchievementWall 成就墙 Dialog（jsdom）。
 *
 * 契约：
 * - 关闭态不渲染内容；开启态展示「已解锁数/总数」与四类标签页；
 * - 默认停在「学习」分类，切页展示对应分类成就；
 * - 未解锁显示锁形图标，解锁显示原图标 + 解锁日期。
 *
 * Radix Dialog 内容渲染在 portal（document.body），断言用 baseElement。
 */

const TOTAL = ACHIEVEMENTS.length;

function seedStore(overrides: { unlocked?: string[]; dates?: Record<string, number> } = {}) {
  useProgressStore.setState({
    unlockedAchievements: overrides.unlocked ?? [],
    achievementUnlockDates: overrides.dates ?? {},
  });
}

beforeEach(() => {
  configureA11yDocument();
  seedStore();
});

afterEach(() => {
  cleanup();
  seedStore();
});

describe('AchievementWall 成就墙', () => {
  it('关闭态不渲染成就墙内容', () => {
    const { baseElement } = render(<AchievementWall open={false} onOpenChange={() => {}} />);
    expect(baseElement.textContent ?? '').not.toContain('成就墙');
  });

  it('开启态展示进度与四类标签页，默认停在「学习」分类', () => {
    const { baseElement, getByText, getByRole } = render(
      <AchievementWall open onOpenChange={() => {}} />,
    );
    const text = baseElement.textContent ?? '';

    expect(text).toContain('成就墙');
    expect(getByRole('heading', { level: 2, name: /成就墙/ })).toBeTruthy();
    expect(text).toContain(`0/${TOTAL} 已解锁`);
    for (const tab of ['学习', '连续', '技能', '里程碑']) {
      expect(getByText(tab)).toBeTruthy();
    }
    // 学习分类首项（初出茅庐）可见；连续分类项不可见
    expect(text).toContain('初出茅庐');
    expect(text).not.toContain('三日坚持');
    // 分类按钮归入有可访问名称的 group；全部未解锁时读屏文本显式包含未解锁状态与句号
    expect(getByRole('group', { name: '成就' })).toBeTruthy();
    expect(text).toContain('🔒');
    expect(getByText('初出茅庐').closest('.relative')?.querySelector('.sr-only')?.textContent).toBe('未解锁。');
  });

  it('切换到「连续」分类展示连续类成就', async () => {
    const { baseElement, getByText } = render(
      <AchievementWall open onOpenChange={() => {}} />,
    );

    fireEvent.click(getByText('连续'));

    // AnimatePresence mode="wait" 需等退出动画结束后才挂载新分类
    await waitFor(
      () => {
        expect(baseElement.textContent).toContain('三日坚持');
      },
      { timeout: 3000 },
    );
    const text = baseElement.textContent ?? '';
    expect(text).toContain('一周之约');
    expect(text).not.toContain('初出茅庐');
  });

  it('已解锁成就展示原图标与解锁日期，并计入进度', () => {
    const unlockDate = new Date(2026, 0, 5, 8, 0, 0).getTime();
    seedStore({ unlocked: ['first-training'], dates: { 'first-training': unlockDate } });

    const { baseElement, getByText } = render(<AchievementWall open onOpenChange={() => {}} />);
    const text = baseElement.textContent ?? '';

    expect(text).toContain(`1/${TOTAL} 已解锁`);
    expect(text).toContain('🌱');
    expect(text).toContain('2026/01/05');
    expect(getByText('初出茅庐').closest('.relative')?.querySelector('.sr-only')?.textContent).toBe('已解锁。');
  });

  it('分类按钮满足 44px 触摸高度，选中分类使用 ivory 文本', () => {
    const { getByRole } = render(
      <AchievementWall open onOpenChange={() => {}} />,
    );

    for (const name of [/学习/, /连续/, /技能/, /里程碑/]) {
      // min-h-11 = 2.75rem = 44px（默认 16px 根字号）。
      expect(getByRole('button', { name }).classList.contains('min-h-11')).toBe(true);
    }
    const selected = getByRole('button', { name: /学习/ });
    expect(selected.getAttribute('aria-pressed')).toBe('true');
    expect(getByRole('button', { name: /连续/ }).getAttribute('aria-pressed')).toBe('false');
    expect(selected.classList.contains('text-[var(--ivory)]')).toBe(true);
    expect(selected.classList.contains('text-[var(--brass-bright)]')).toBe(false);
  });

  it('成就标题与描述使用 ivory 文本 token', () => {
    const { getByText } = render(<AchievementWall open onOpenChange={() => {}} />);

    expect(getByText('初出茅庐').classList.contains('text-[var(--ivory)]')).toBe(true);
    const description = getByText('完成首次训练');
    expect(description.classList.contains('text-[var(--ivory)]')).toBe(true);
    expect(description.classList.contains('text-[var(--ivory-muted)]')).toBe(false);
  });

  it('滚动列表是可聚焦且具有可访问名称的 region', () => {
    const { getByRole } = render(<AchievementWall open onOpenChange={() => {}} />);
    const region = getByRole('region', { name: '成就墙' });

    expect(region.tabIndex).toBe(0);
    expect(region.classList.contains('overflow-y-auto')).toBe(true);
    for (const focusClass of FOCUS_RING.split(' ')) {
      expect(region.classList.contains(focusClass)).toBe(true);
    }
    region.focus();
    expect(document.activeElement).toBe(region);
  });

  it('关闭后焦点返回成就入口', async () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      const triggerRef = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>
            打开成就墙
          </button>
          <AchievementWall
            open={open}
            onOpenChange={setOpen}
            returnFocusRef={triggerRef}
          />
        </>
      );
    }

    const { getByRole } = render(<Harness />);
    const trigger = getByRole('button', { name: '打开成就墙' });
    trigger.focus();
    fireEvent.click(trigger);
    await waitFor(() => expect(getByRole('dialog')).toBeTruthy());

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it('返回入口已断开时关闭焦点回退到主内容', async () => {
    const returnFocusRef = { current: document.createElement('button') };
    const renderWall = (open: boolean) => (
      <main id="main-content" tabIndex={-1}>
        <AchievementWall open={open} onOpenChange={() => {}} returnFocusRef={returnFocusRef} />
      </main>
    );
    const { rerender } = render(renderWall(true));

    rerender(renderWall(false));

    await waitFor(() => {
      expect(document.activeElement).toBe(document.getElementById('main-content'));
    });
  });

  it('弹窗开启时通过 axe（含 scrollable-region-focusable）', async () => {
    render(
      <main>
        <h1>测试页面</h1>
        <AchievementWall open onOpenChange={() => {}} />
      </main>,
    );

    await expectNoA11yViolations(document.body);
  });
});
