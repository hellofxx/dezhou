/** 学习档案快照纯函数的校验边界测试。 */
import { describe, expect, it, vi } from 'vitest';
import {
  createLearningArchiveSnapshot,
  prepareLearningArchiveRestore,
} from './learningArchiveSnapshot';

describe('learningArchiveSnapshot', () => {
  it('capture 只保留 JSON 数据字段（函数与 undefined 丢弃）', () => {
    const snapshot = createLearningArchiveSnapshot(
      { count: 1, nested: { ok: true }, fn: () => 1, missing: undefined },
      3,
    );
    expect(snapshot).toEqual({
      schemaVersion: 3,
      state: { count: 1, nested: { ok: true } },
    });
  });

  it('校验通过才返回延迟 apply；调用前无副作用', () => {
    const apply = vi.fn();
    const prepared = prepareLearningArchiveRestore({
      snapshot: { schemaVersion: 2, state: { count: 3, nested: { ok: true } } },
      currentState: { count: 0, nested: { ok: false } },
      currentVersion: 2,
      apply,
    });

    expect(prepared.ok).toBe(true);
    expect(apply).not.toHaveBeenCalled();
    if (prepared.ok) prepared.apply();
    expect(apply).toHaveBeenCalledWith({ count: 3, nested: { ok: true } });
  });

  it('拒绝未来版本与需要迁移但缺少 migrate 的快照', () => {
    expect(prepareLearningArchiveRestore({
      snapshot: { schemaVersion: 9, state: { count: 1 } },
      currentState: { count: 0 },
      currentVersion: 2,
      apply: vi.fn(),
    })).toEqual({ ok: false, reason: 'future-version' });
    expect(prepareLearningArchiveRestore({
      snapshot: { schemaVersion: 1, state: { count: 1 } },
      currentState: { count: 0 },
      currentVersion: 2,
      apply: vi.fn(),
    })).toEqual({ ok: false, reason: 'migration-unavailable' });
  });

  it('旧版本先迁移，再以当前数据面做键集合与顶层类型校验', () => {
    const apply = vi.fn();
    const prepared = prepareLearningArchiveRestore({
      snapshot: { schemaVersion: 1, state: { count: '4' } },
      currentState: { count: 0 },
      currentVersion: 2,
      migrate: (state) => ({ count: Number((state as { count: string }).count) }),
      apply,
    });

    expect(prepared.ok).toBe(true);
    if (prepared.ok) prepared.apply();
    expect(apply).toHaveBeenCalledWith({ count: 4 });
  });

  it.each([
    ['缺键', {}],
    ['多键（原型污染面）', { count: 1, extra: true }],
    ['顶层类型错位', { count: '1' }],
    ['数组伪装对象', []],
  ])('拒绝 %s 的状态快照，且不调用 apply', (_label, state) => {
    const apply = vi.fn();
    const prepared = prepareLearningArchiveRestore({
      snapshot: { schemaVersion: 2, state },
      currentState: { count: 0 },
      currentVersion: 2,
      apply,
    });

    expect(prepared.ok).toBe(false);
    expect(apply).not.toHaveBeenCalled();
  });

  it('migrate 抛错按 invalid-state 拒绝', () => {
    expect(prepareLearningArchiveRestore({
      snapshot: { schemaVersion: 1, state: { count: 1 } },
      currentState: { count: 0 },
      currentVersion: 2,
      migrate: () => { throw new Error('bad migration'); },
      apply: vi.fn(),
    })).toEqual({ ok: false, reason: 'invalid-state' });
  });
});
