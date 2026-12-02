import type { LearningActionKind } from '../api.types';

interface LearningActionPolicy {
  record: boolean;
  trainingDay: boolean;
  elo: 'per-answer' | 'first-attempt' | false;
  srs: 'per-answer' | 'wrong-answers' | 'review-only' | true | false;
  emotion: 'per-answer' | 'first-attempt' | false;
}

export const LEARNING_ACTION_SEMANTICS: Record<LearningActionKind, LearningActionPolicy> = {
  training: {
    record: true,
    trainingDay: true,
    elo: 'per-answer',
    srs: 'per-answer',
    emotion: 'per-answer',
  },
  puzzle: {
    record: true,
    trainingDay: true,
    elo: false,
    srs: false,
    emotion: 'per-answer',
  },
  'quick-drill': {
    record: true,
    trainingDay: true,
    elo: 'per-answer',
    srs: 'review-only',
    emotion: 'per-answer',
  },
  'course-first': {
    record: true,
    trainingDay: true,
    elo: 'first-attempt',
    srs: 'wrong-answers',
    emotion: 'first-attempt',
  },
  'course-practice': {
    record: true,
    trainingDay: true,
    elo: false,
    srs: 'wrong-answers',
    emotion: false,
  },
  'theory-first': {
    record: true,
    trainingDay: true,
    elo: 'first-attempt',
    srs: 'wrong-answers',
    emotion: 'first-attempt',
  },
  'theory-practice': {
    record: true,
    trainingDay: true,
    elo: false,
    srs: 'wrong-answers',
    emotion: false,
  },
  'checkpoint-first': {
    record: false,
    trainingDay: false,
    elo: 'first-attempt',
    srs: 'wrong-answers',
    emotion: false,
  },
  review: {
    record: false,
    trainingDay: true,
    elo: false,
    srs: true,
    emotion: false,
  },
  'onboarding-drill': {
    record: false,
    trainingDay: true,
    elo: false,
    srs: false,
    emotion: false,
  },
};
