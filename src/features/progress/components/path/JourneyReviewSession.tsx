/**
 * 首页复习会话装配：把 `/?review=scope` 直达令牌、今日到期题过滤与复习弹窗组合在一起。
 * JourneyHome 只传今日到期题与会话导航 props，保持首页行数/扇出预算。
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/components/ui/button';
import { isTheoryReviewItem } from '@/shared/utils/academySrs';
import { useDirectReviewOpen } from '../../hooks/useDirectReviewOpen';
import ReviewSession from '../srs/ReviewSession';

type TodayReviewItems = NonNullable<ComponentProps<typeof ReviewSession>['initialItems']>;

interface JourneyReviewSessionProps {
  todayReviewItems: TodayReviewItems;
  sessionProps: ComponentProps<typeof ReviewSession>;
}

export default function JourneyReviewSession({ todayReviewItems, sessionProps }: JourneyReviewSessionProps) {
  const { t } = useTranslation();
  const directReview = useDirectReviewOpen();
  const { dismiss } = directReview;
  const directRequested = directReview.open;
  const directScope = directReview.scope;

  // 直达复习令牌按 scope 过滤：theory 仅理论题，generic 仅通用题，all 不过滤。
  const scopedReviewItems = useMemo(() => {
    if (directScope === 'theory') return todayReviewItems.filter(isTheoryReviewItem);
    if (directScope === 'generic') return todayReviewItems.filter((item) => !isTheoryReviewItem(item));
    return todayReviewItems;
  }, [todayReviewItems, directScope]);

  // 直达会话一旦决定打开就保持到用户关闭：完成最后一题后 store 队列清空也不提前收窗。
  const scopedReviewItemsRef = useRef(scopedReviewItems);
  useEffect(() => {
    scopedReviewItemsRef.current = scopedReviewItems;
  }, [scopedReviewItems]);
  const [directSessionOpen, setDirectSessionOpen] = useState(
    () => directRequested && scopedReviewItems.length > 0,
  );
  useEffect(() => {
    if (!directRequested) {
      setDirectSessionOpen(false);
      return;
    }
    setDirectSessionOpen(scopedReviewItemsRef.current.length > 0);
  }, [directRequested]);
  const directEmptyHint = directRequested && !directSessionOpen && scopedReviewItems.length === 0;
  const directSessionActive = directRequested && directSessionOpen;

  // 会话关闭（含完成总结页确认）后释放直达令牌；重新打开不由令牌驱动。
  const { onOpenChange: onResumeOpenChange } = sessionProps;
  const handleReviewOpenChange = useCallback(
    (next: boolean) => {
      onResumeOpenChange(next);
      if (!next) dismiss();
    },
    [onResumeOpenChange, dismiss],
  );
  const directEmptySubtitle =
    directScope === 'theory'
      ? t('progress.directReview.emptySubtitle.theory', {
          defaultValue: '今天没有到期的理论复习题，本次不会打开空复习。',
        })
      : directScope === 'generic'
        ? t('progress.directReview.emptySubtitle.generic', {
            defaultValue: '今天没有到期的通用复习题，本次不会打开空复习。',
          })
        : t('progress.directReview.emptySubtitle.all', {
            defaultValue: '今天没有到期的复习题，本次不会打开空复习。',
          });

  return (
    <>
      {directEmptyHint && !sessionProps.open && (
        <div
          role="status"
          className="home-panel-surface flex items-center justify-between gap-3 rounded-md border border-[var(--walnut-border)] bg-[var(--felt)] px-4 py-3 mb-5"
        >
          <div>
            <p className="text-sm font-semibold text-[var(--ivory)]">
              {t('progress.directReview.emptyTitle', { defaultValue: '今日暂无可复习的题目' })}
            </p>
            <p className="text-xs text-[var(--ivory-muted)]">{directEmptySubtitle}</p>
          </div>
          <Button type="button" variant="quiet" size="sm" onClick={dismiss}>
            {t('common.ui.close', { defaultValue: '关闭' })}
          </Button>
        </div>
      )}
      <ReviewSession
        {...sessionProps}
        open={sessionProps.open || directSessionActive}
        onOpenChange={handleReviewOpenChange}
        initialItems={directSessionActive ? scopedReviewItems : undefined}
      />
    </>
  );
}
