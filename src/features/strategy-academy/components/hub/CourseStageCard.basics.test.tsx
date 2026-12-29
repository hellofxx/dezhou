import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CourseStageCard from './CourseStageCard';
import type { HubStage } from '../../utils/hubStages';

const STAGE: HubStage = {
  id: 'journey-stage-2',
  index: 2,
  level: 3,
  titleKey: 'dashboard.path.stage2',
  subtitleKey: 'dashboard.path.stage2Sub',
  lessonIds: ['l3sd-intro'],
  nonExemptLessonIds: ['l3sd-intro'],
  theoryChapterIds: ['t3sd-rankings'],
  basicsChapterIds: ['t1sd-outs'],
  supplementalChapterIds: ['t4sd-range-advantage'],
  doneLessons: 0,
  totalLessons: 1,
  doneChapters: 0,
  totalChapters: 1,
  unlocked: true,
  current: true,
  complete: false,
  exempt: false,
  lockedChapterIds: [],
  theoryKnown: true,
  theoryUnavailable: false,
};

const LABELS: Record<string, string> = {
  't3sd-rankings': '牌力重排',
  't1sd-outs': '短牌 Outs',
  't4sd-range-advantage': '范围优势',
};

function renderCard() {
  return render(
    <MemoryRouter>
      <CourseStageCard
        stage={STAGE}
        chapterLabels={LABELS}
        lessonLabels={{ 'l3sd-intro': '短牌德州入门' }}
        completedLessonIds={new Set()}
        completedChapterIds={new Set()}
        drillLessonIds={new Set()}
      />
    </MemoryRouter>,
  );
}

afterEach(cleanup);

describe('CourseStageCard 基础必读', () => {
  it('基础章收起在独立的默认折叠区，不与补充阅读混用', () => {
    const { container } = renderCard();
    const basicsLink = container.querySelector('a[href="/theory/chapter/t1sd-outs"]');
    const supplementalLink = container.querySelector(
      'a[href="/theory/chapter/t4sd-range-advantage"]',
    );
    const basicsDetails = basicsLink?.closest('details');
    const supplementalDetails = supplementalLink?.closest('details');

    expect(screen.getByText('基础必读')).toBeTruthy();
    expect(basicsLink).toBeTruthy();
    expect(basicsDetails).toBeTruthy();
    expect(basicsDetails?.hasAttribute('data-stage-basics')).toBe(true);
    expect((basicsDetails as HTMLDetailsElement).open).toBe(false);
    expect(basicsDetails?.querySelector('summary')?.textContent).toContain('基础必读');
    expect(basicsDetails?.querySelector('summary')?.textContent).toContain('1');
    expect(supplementalDetails).toBeTruthy();
    expect(supplementalDetails).not.toBe(basicsDetails);
    expect((supplementalDetails as HTMLDetailsElement).open).toBe(false);
  });
});
