import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { useDrillFlow } from './useDrillFlow';

afterEach(cleanup);

describe('useDrillFlow', () => {
  it('初始为第 0 题、未答、0 答对、未完成', () => {
    const { result } = renderHook(() => useDrillFlow(3));

    expect(result.current.currentIndex).toBe(0);
    expect(result.current.isAnswered).toBe(false);
    expect(result.current.correctCount).toBe(0);
    expect(result.current.finished).toBe(false);
  });

  it('answer 记录答对并锁定，重复调用幂等', () => {
    const { result } = renderHook(() => useDrillFlow(3));

    act(() => result.current.answer(true));
    expect(result.current.isAnswered).toBe(true);
    expect(result.current.correctCount).toBe(1);

    act(() => result.current.answer(true));
    expect(result.current.correctCount).toBe(1);
  });

  it('answer 答错不计数但同样锁定', () => {
    const { result } = renderHook(() => useDrillFlow(3));

    act(() => result.current.answer(false));
    expect(result.current.isAnswered).toBe(true);
    expect(result.current.correctCount).toBe(0);
  });

  it('next 推进并解除锁定，末题置 finished', () => {
    const { result } = renderHook(() => useDrillFlow(2));

    act(() => result.current.answer(true));
    act(() => result.current.next());
    expect(result.current.currentIndex).toBe(1);
    expect(result.current.isAnswered).toBe(false);

    act(() => result.current.answer(false));
    act(() => result.current.next());
    expect(result.current.finished).toBe(true);
    expect(result.current.currentIndex).toBe(1);
  });

  it('reset 回到首题并清零计数', () => {
    const { result } = renderHook(() => useDrillFlow(2));

    act(() => result.current.answer(true));
    act(() => result.current.next());
    act(() => result.current.reset());

    expect(result.current.currentIndex).toBe(0);
    expect(result.current.isAnswered).toBe(false);
    expect(result.current.correctCount).toBe(0);
    expect(result.current.finished).toBe(false);
  });

  it('elapsedMs 单调不减', () => {
    const { result } = renderHook(() => useDrillFlow(2));

    const first = result.current.elapsedMs();
    const second = result.current.elapsedMs();
    expect(second).toBeGreaterThanOrEqual(first);
  });
});
