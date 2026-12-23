import { useCallback, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { readReviewResume, type ReviewResumeSnapshot } from '@/shared/utils/reviewResume';

/**
 * 首页复习会话的导航态接线：从来源页回来时以 location.state 快照续上同一轮；
 * 只有本轮已答内容和索引跨页，不写 store / persist，也不改变 SRS 调度。
 */
export function useReviewSessionResume() {
  const location = useLocation();
  const navigate = useNavigate();
  const resume = readReviewResume(location.state);
  const [open, setOpen] = useState(false);

  const openReviewSession = useCallback(() => setOpen(true), []);
  const onOpenChange = useCallback(
    (next: boolean) => {
      if (next) { setOpen(true); return; }
      setOpen(false);
      if (resume) navigate(location.pathname, { replace: true, state: null });
    },
    [location.pathname, navigate, resume],
  );
  const onReviewSource = useCallback(
    (route: string, snapshot: ReviewResumeSnapshot) => {
      setOpen(false);
      // 已从来源页带快照回来时替换当前首页条目，避免历史中残留旧快照；首次离开则正常入栈。
      navigate(route, { replace: resume !== null, state: { reviewResume: snapshot } });
    },
    [navigate, resume],
  );

  const onReviewComplete = useCallback(() => {
    if (resume === null) return;
    setOpen(true);
    navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, navigate, resume]);

  return {
    openReviewSession,
    reviewSessionProps: { open: open || resume !== null, onOpenChange, resume, onReviewSource, onReviewComplete },
  };
}
