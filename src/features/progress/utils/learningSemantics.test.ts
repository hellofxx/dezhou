import { describe, expect, it } from 'vitest';
import { LEARNING_ACTION_SEMANTICS } from './learningSemantics';

describe('学习动作语义单源', () => {
  it('首考与重考都记录学习事实，但只有首考更新 ELO/情绪', () => {
    expect(LEARNING_ACTION_SEMANTICS['course-first']).toMatchObject({
      record: true,
      trainingDay: true,
      elo: 'first-attempt',
      emotion: 'first-attempt',
    });
    expect(LEARNING_ACTION_SEMANTICS['course-practice']).toMatchObject({
      record: true,
      trainingDay: true,
      elo: false,
      emotion: false,
    });
    expect(LEARNING_ACTION_SEMANTICS['theory-practice']).toMatchObject({
      record: true,
      trainingDay: true,
      elo: false,
      emotion: false,
    });
  });

  it('首次检查点只更新 ELO 与错题 SRS，不写记录/训练日/情绪', () => {
    expect(LEARNING_ACTION_SEMANTICS['checkpoint-first']).toEqual({
      record: false,
      trainingDay: false,
      elo: 'first-attempt',
      srs: 'wrong-answers',
      emotion: false,
    });
  });

  it('复习逐题只推进 SRS，复习完成计入当日 Streak', () => {
    expect(LEARNING_ACTION_SEMANTICS.review).toEqual({
      record: false,
      trainingDay: true,
      elo: false,
      srs: true,
      emotion: false,
    });
  });

  it('普通训练会话的 ELO/情绪按题更新、仅错题写 SRS，完成时记录会话与训练日', () => {
    expect(LEARNING_ACTION_SEMANTICS.training).toEqual({
      record: true,
      trainingDay: true,
      elo: 'per-answer',
      srs: 'wrong-answers',
      emotion: 'per-answer',
    });
  });

  it('谜题不写 ELO/SRS，但逐题记录情绪并在完成时记训练日', () => {
    expect(LEARNING_ACTION_SEMANTICS.puzzle).toEqual({
      record: true,
      trainingDay: true,
      elo: false,
      srs: false,
      emotion: 'per-answer',
    });
  });
});
