import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import LessonRoute from './LessonRoute';
import { useAcademyStore } from '../store';
import { academyMapFrom } from '@/shared/utils/courseBack';

function BasicsStateProbe() {
  const location = useLocation();
  return <output data-testid="basics-state">{JSON.stringify(location.state)}</output>;
}

afterEach(() => {
  cleanup();
  useAcademyStore.getState().resetProgress();
});

describe('LessonRoute：基础入门门禁重定向', () => {
  it('门禁重定向到 /academy/basics 时保留 lesson 的进入来源 state', async () => {
    useAcademyStore.getState().resetProgress();
    render(
      <MemoryRouter initialEntries={[{ pathname: '/lesson/l1-basics', state: academyMapFrom() }]}>
        <Routes>
          <Route path="/lesson/:lessonId" element={<LessonRoute />} />
          <Route path="/academy/basics" element={<BasicsStateProbe />} />
        </Routes>
      </MemoryRouter>,
    );
    const probe = await screen.findByTestId('basics-state');
    expect(probe.textContent).toContain('academy-map');
  });
});
