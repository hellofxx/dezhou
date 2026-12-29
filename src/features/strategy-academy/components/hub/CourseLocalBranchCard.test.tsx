import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import i18n from '@/i18n/config';
import { academyMapFrom, hubFrom } from '@/shared/utils/courseBack';
import CourseLocalBranchCard from './CourseLocalBranchCard';
import type { LocalBranchSummary } from '../../utils/localTrackGate';

/** 枢纽本土独立分支卡契约：链接来源 state、全完成态次级链接触摸目标、锁定态非链接。 */

function LocationProbe() {
  const location = useLocation();
  const source = (location.state as { courseFrom?: { source?: string } } | null)?.courseFrom?.source;
  return (
    <>
      <p data-testid="location">{location.pathname + location.search}</p>
      <p data-testid="location-state">{source ?? 'none'}</p>
    </>
  );
}

function summary(patch: Partial<LocalBranchSummary> = {}): LocalBranchSummary {
  return {
    lessonIds: ['local-mental-tilt-recognition', 'local-limp-intro'],
    done: 0,
    total: 2,
    unlocked: true,
    nextLessonId: 'local-mental-tilt-recognition',
    ...patch,
  };
}

function mount(item: LocalBranchSummary) {
  return render(
    <MemoryRouter initialEntries={['/lesson?view=map']}>
      <CourseLocalBranchCard summary={item} />
      <LocationProbe />
    </MemoryRouter>,
  );
}

const tokens = (el: Element | null): string[] => (el?.className ?? '').split(/\s+/).filter(Boolean);

afterEach(() => cleanup());

describe('CourseLocalBranchCard 本土分支卡', () => {
  it('有可进入课时时主 CTA 指向该课并携带枢纽来源 state', () => {
    mount(summary({ done: 1 }));
    const link = screen.getByRole('link', { name: i18n.t('academy.courseHub.localBranch.cta') });
    expect(link.getAttribute('href')).toBe('/lesson/local-mental-tilt-recognition');
    expect(tokens(link)).toContain('min-h-11');
    fireEvent.click(link);
    expect(screen.getByTestId('location').textContent).toBe('/lesson/local-mental-tilt-recognition');
    expect(screen.getByTestId('location-state').textContent).toBe('hub');
    expect(screen.getByText(i18n.t('academy.courseHub.localBranch.progress', { done: 1, total: 2 }))).toBeTruthy();
    expect(hubFrom().courseFrom.source).toBe('hub');
  });

  it('全部完成时次级链接指向本土轨道页并携带实战地图来源 state，且保留 44px 触摸目标', () => {
    mount(summary({ done: 2, nextLessonId: undefined }));
    expect(screen.queryByRole('link', { name: i18n.t('academy.courseHub.localBranch.cta') })).toBeNull();
    const link = screen.getByRole('link', { name: i18n.t('academy.courseHub.localBranch.allDone') });
    expect(link.getAttribute('href')).toBe('/academy/tracks?track=track-local-cn');
    expect(tokens(link)).toContain('min-h-11');
    expect(tokens(link)).toContain('inline-flex');
    fireEvent.click(link);
    expect(screen.getByTestId('location').textContent).toBe('/academy/tracks?track=track-local-cn');
    expect(screen.getByTestId('location-state').textContent).toBe('academy-map');
    expect(academyMapFrom().courseFrom.source).toBe('academy-map');
  });

  it('锁定态只展示说明文案与非链接锁定标识', () => {
    const { container } = mount(summary({ unlocked: false, nextLessonId: undefined }));
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.getByText(i18n.t('academy.courseHub.localBranch.locked'))).toBeTruthy();
    expect(container.querySelectorAll('svg')).toHaveLength(1);
    expect(screen.getByText(i18n.t('academy.courseHub.localBranch.progress', { done: 0, total: 2 }))).toBeTruthy();
  });
});