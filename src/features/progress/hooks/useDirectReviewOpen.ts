import { useCallback, useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { readReviewResume } from '@/shared/utils/reviewResume';

/** 直达复习指令的过滤范围：all 全部到期题，theory 仅理论题，generic 仅通用题。 */
export type DirectReviewScope = 'all' | 'theory' | 'generic';

const DIRECT_REVIEW_SCOPES: readonly DirectReviewScope[] = ['all', 'theory', 'generic'];

function parseDirectReviewScope(search: string): DirectReviewScope | null {
  const value = new URLSearchParams(search).get('review');
  return DIRECT_REVIEW_SCOPES.find((scope) => scope === value) ?? null;
}

/**
 * `/?review=all|theory|generic` 是一次性启动令牌：首次渲染（或同路由内再次导航）时消费，
 * 随后立即用 replace 清掉 URL 上的 review query，把意图收进 React state。
 * - 刷新时 query 已清空，不会重复弹出；
 * - 携带有效 `location.state.reviewResume` 回源时快照续航优先，不抢弹直达会话；
 * - 关闭（dismiss / 会话 onOpenChange(false)）后状态归零，不因重渲染再次打开。
 */
export function useDirectReviewOpen() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [launch, setLaunch] = useState<{ open: boolean; scope: DirectReviewScope | null }>(() => {
    const scope = parseDirectReviewScope(location.search);
    const blockedByResume = readReviewResume(location.state) !== null;
    return scope !== null && !blockedByResume ? { open: true, scope } : { open: false, scope: null };
  });

  // 令牌只消费一次：移除 review query（replace 不产生历史记录）。无效取值也一并清掉。
  useEffect(() => {
    if (!searchParams.has('review')) return;
    const next = new URLSearchParams(searchParams);
    next.delete('review');
    // 显式透传 location.state：reviewResume 回源快照必须随 remove-query 保留。
    setSearchParams(next, { replace: true, state: location.state });
  }, [searchParams, setSearchParams]);

  // 首页不随 query 变化重挂载：从首页内再次导航到 /?review=scope 时须重新消费令牌。
  useEffect(() => {
    const scope = parseDirectReviewScope(location.search);
    if (scope === null || readReviewResume(location.state) !== null) return;
    setLaunch((prev) => (prev.open && prev.scope === scope ? prev : { open: true, scope }));
  }, [location.search, location.state]);

  const dismiss = useCallback(() => setLaunch({ open: false, scope: null }), []);

  return { open: launch.open, scope: launch.scope, dismiss };
}
