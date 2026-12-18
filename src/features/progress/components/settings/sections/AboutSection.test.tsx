/** About 诊断信息：展示构建标识，复制完整诊断文本（成功 / 失败均有反馈）。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import i18n from '@/i18n/config';
import { AboutSection } from './AboutSection';
import { BUILD_INFO, formatBuildDiagnostics } from '@/shared/constants/app';

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('@/shared/components/ui/toast', () => ({ toast: toastMock }));

vi.mock('@/shared/constants/app', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/shared/constants/app')>();
  const info = {
    ...actual.BUILD_INFO,
    version: '0.1.42',
    builtAt: '2026-12-18T10:00:00.000Z',
    commitSha: 'abcdef1234567890',
    runId: '999',
  };
  return { ...actual, BUILD_INFO: info, APP_VERSION: info.version, APP_BUILD_TIME: info.builtAt };
});

const writeText = vi.fn();

function expandAbout() {
  render(
    <MemoryRouter>
      <AboutSection />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole('button', { name: /关于/ }));
}

beforeEach(async () => {
  await i18n.changeLanguage('zh');
  writeText.mockReset();
  writeText.mockResolvedValue(undefined);
  toastMock.success.mockReset();
  toastMock.error.mockReset();
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});

afterEach(() => {
  cleanup();
});

describe('AboutSection 诊断信息', () => {
  it('展示构建标识并复制完整诊断信息', async () => {
    expandAbout();

    expect(screen.getByText(/构建于/)).toBeTruthy();
    expect(screen.getByText(/commit abcdef1/)).toBeTruthy();
    expect(screen.getByText(/run 999/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '复制诊断信息' }));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(formatBuildDiagnostics(BUILD_INFO));
      expect(toastMock.success).toHaveBeenCalledWith('已复制诊断信息');
    });
    expect(toastMock.error).not.toHaveBeenCalled();
  });

  it('剪贴板不可用时提示失败，不假装复制成功', async () => {
    writeText.mockRejectedValueOnce(new Error('denied'));
    expandAbout();

    fireEvent.click(screen.getByRole('button', { name: '复制诊断信息' }));

    await waitFor(() => {
      expect(toastMock.error).toHaveBeenCalledWith('复制失败，请检查剪贴板权限');
    });
    expect(toastMock.success).not.toHaveBeenCalled();
  });
});