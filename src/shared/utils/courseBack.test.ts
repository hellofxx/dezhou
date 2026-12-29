import { describe, expect, it } from 'vitest';
import {
  COURSE_FROM_KEY,
  academyMapFrom,
  hubFrom,
  resolveCourseBack,
  practiceBridgeFrom,
  stateForBackTarget,
  theoryMapFrom,
} from './courseBack';

describe('resolveCourseBack：来源感知返回', () => {
  it('无 state / 非法 state 兜底课程主线', () => {
    const hub = { to: '/lesson', labelKey: 'nav.backToCourseHub' };
    expect(resolveCourseBack(undefined)).toEqual(hub);
    expect(resolveCourseBack(null)).toEqual(hub);
    expect(resolveCourseBack({})).toEqual(hub);
    expect(resolveCourseBack({ courseFrom: { source: 'bogus' } })).toEqual(hub);
    expect(resolveCourseBack({ courseFrom: { source: 'hub', stageIndex: 0 } })).toEqual(hub);
    expect(resolveCourseBack({ courseFrom: { source: 'hub', stageIndex: 1.5 } })).toEqual(hub);
    expect(resolveCourseBack({ courseFrom: { source: 'hub', stageIndex: '3' } })).toEqual(hub);
  });

  it('hub 来源带阶段锚点，缺省序号回主线根', () => {
    expect(resolveCourseBack(hubFrom(3))).toEqual({
      to: '/lesson#hub-stage-3',
      labelKey: 'nav.backToStageInCourseHub',
    });
    expect(resolveCourseBack(hubFrom())).toEqual({
      to: '/lesson',
      labelKey: 'nav.backToCourseHub',
    });
  });

  it('理论地图来源回理论地图', () => {
    expect(resolveCourseBack(theoryMapFrom())).toEqual({
      to: '/theory',
      labelKey: 'nav.backToTheoryMap',
    });
  });

  it('实战地图来源回实战地图', () => {
    expect(resolveCourseBack(academyMapFrom())).toEqual({
      to: '/academy',
      labelKey: 'nav.backToAcademyMap',
    });
  });

  it('前进侧 state 构造器契约', () => {
    expect(COURSE_FROM_KEY).toBe('courseFrom');
    expect(hubFrom(2)).toEqual({ courseFrom: { source: 'hub', stageIndex: 2 } });
    expect(theoryMapFrom()).toEqual({ courseFrom: { source: 'theory-map' } });
    expect(academyMapFrom()).toEqual({ courseFrom: { source: 'academy-map' } });
    expect(practiceBridgeFrom('t1-combinatorics')).toEqual({
      courseFrom: { source: 'hub', returnTo: '/theory/chapter/t1-combinatorics' },
    });
  });

  it('返回落点的来源 state 合法且与落点一致', () => {
    expect(stateForBackTarget(resolveCourseBack(hubFrom(3)))).toEqual(hubFrom(3));
    expect(stateForBackTarget(resolveCourseBack(hubFrom()))).toEqual(hubFrom());
    expect(stateForBackTarget(resolveCourseBack(theoryMapFrom()))).toEqual(theoryMapFrom());
    expect(stateForBackTarget(resolveCourseBack(academyMapFrom()))).toEqual(academyMapFrom());
    expect(stateForBackTarget(resolveCourseBack(practiceBridgeFrom('t1-variance')))).toEqual(theoryMapFrom());
  });
});

describe('resolveCourseBack：理论章桥接单跳返回', () => {
  it('合法的 returnTo 优先于 stageIndex，返回原理论章并使用独立文案', () => {
    expect(resolveCourseBack(practiceBridgeFrom('t1-variance'))).toEqual({
      to: '/theory/chapter/t1-variance',
      labelKey: 'nav.backToOriginChapter',
    });
    expect(resolveCourseBack({
      courseFrom: { source: 'hub', stageIndex: 2, returnTo: '/theory/chapter/t1-variance' },
    })).toEqual({ to: '/theory/chapter/t1-variance', labelKey: 'nav.backToOriginChapter' });
  });

  it('只接受安全的 /theory/chapter/<id> 路径，非法 returnTo 整条 state 回退', () => {
    const invalid = [
      '',
      '/theory',
      '/theory/chapter/',
      '/theory/chapter/a/b',
      '/theory/chapter/../lesson',
      '/theory/chapter/t1%2Fx',
      '/theory/chapter/t1?x=1',
      '/theory/chapter/t1#x',
      'https://evil.example/theory/chapter/t1',
      '/lesson/l1-basics',
      42,
    ];
    for (const returnTo of invalid) {
      expect(resolveCourseBack({ courseFrom: { source: 'hub', returnTo } }), String(returnTo)).toEqual({
        to: '/lesson',
        labelKey: 'nav.backToCourseHub',
      });
    }
    expect(resolveCourseBack({
      courseFrom: { source: 'hub', stageIndex: 2, returnTo: '/evil' },
    })).toEqual({ to: '/lesson', labelKey: 'nav.backToCourseHub' });
  });

  it('仅 hub 来源消费 returnTo，其他来源语义不变', () => {
    expect(resolveCourseBack({
      courseFrom: { source: 'theory-map', returnTo: '/theory/chapter/t1-variance' },
    })).toEqual({ to: '/theory', labelKey: 'nav.backToTheoryMap' });
    expect(resolveCourseBack({
      courseFrom: { source: 'academy-map', returnTo: '/theory/chapter/t1-variance' },
    })).toEqual({ to: '/academy', labelKey: 'nav.backToAcademyMap' });
  });
});
