/**
 * 理论学院课程数据完整性守卫测试（复刻 strategy-academy curriculumIntegrity 模式）。
 *
 * 机械校验固化为常驻门禁：ID 唯一性与前缀规范、判分数据合法性、
 * ELO 维度合法性、Level 结构完整性、实践推荐结构合法性。
 * 任何一项失败即测试变红，防止批量生成理论内容时引入结构性缺陷。
 */
import { describe, it, expect } from 'vitest';
import { THEORY_LEVELS } from './levels';
import { ALL_VARIANT_THEORY_LEVELS } from './levels/variants';
import { SUPPLEMENTAL_CHAPTER_IDS } from './levels/variants/standard/chapterMeta';
import type { TheoryChapter } from '../types';

const ELO_DIMENSIONS = new Set(['preflop', 'postflop', 'math', 'handReading', 'mental']);
const allChapters: TheoryChapter[] = THEORY_LEVELS.flatMap((level) => level.chapters);

/**
 * 理论学院实践推荐（Level 粒度 + 章节粒度）引用的策略学院课时 ID 白名单（跨模块引用登记面）。
 * 与 strategy-academy curriculumIntegrity.test.ts 的 CROSS_MODULE_LESSON_IDS 互为镜像：
 * 本文件防"引用未登记"，那边防"登记的 id 不存在"。
 * 2026-12-24 历史单向关系复核后，章节级推荐补齐与课时理论锚点的双向引用；白名单扩为全部标准实践引用。
 * 变体课时（l4hu-* / l1sd-* 等）不得加入：变体课程不在 LEVELS 内，对面的存在性断言会失败。
 * local-* 为本土课，已由对面的"LOCAL_LESSONS 全部并入 LEVELS"断言保证可解析。
 */
const EXPECTED_PRACTICE_LESSON_IDS = [
  'drill-hand-ranking', 'drill-l2-3bet', 'drill-l2-position-range', 'drill-l3-cbet', 'drill-l3-odds',
  'drill-l4-ev', 'drill-l4-gto', 'drill-l4-range-id', 'drill-l4b-frequency', 'drill-l5-session',
  'drill-l5-tilt', 'drill-l6-icm', 'drill-l6-pushfold', 'drill-l7-deepstack', 'drill-l7-multiway',
  'drill-l8-exploit', 'drill-l8-pool', 'drill-outs', 'drill-position', 'drill-pot-odds',
  'l1-bankroll', 'l1-basics', 'l1-hand-selection', 'l1-leaks', 'l1-position',
  'l2-3bet-basics', 'l2-4bet-strategy', 'l2-bb-defense', 'l2-blind-war', 'l2-raise-sizing',
  'l2-short-stack', 'l2-squeeze', 'l3-3bet-postflop', 'l3-bet-sizing', 'l3-bluffing',
  'l3-cbet', 'l3-check-range', 'l3-checkraise', 'l3-draws', 'l3-float-probe',
  'l3-multistreet', 'l3-texture', 'l4-blockers', 'l4-bluffcatching', 'l4-ev-real-cases',
  'l4-ev-thinking', 'l4-frequency-balance', 'l4-game-tree', 'l4-gto-basics', 'l4-mdf',
  'l4-mdf-real-cases', 'l4-opponent-reading', 'l4-overbet', 'l4-range-construction', 'l4-range-thinking',
  'l5-bankroll', 'l5-data-driven', 'l5-game-selection', 'l5-online-vs-live', 'l5-session-review',
  'l5-tilt', 'l5-tools', 'l6-bounty', 'l6-bubble', 'l6-finaltable',
  'l6-icm', 'l6-pushfold', 'l7-deepstack', 'l7-multiway', 'l7-rake',
  'l7-straddle', 'l7-table-selection', 'l8-exploitative-adjustments', 'l8-pool-tendencies', 'l8-population-analysis',
  'local-ante', 'local-deep-implied-odds', 'local-deep-suited-connectors', 'local-exploit-calling-station', 'local-exploit-lag',
  'local-exploit-maniac', 'local-exploit-nit', 'local-gto-vs-exploit', 'local-limp-intro', 'local-limp-isolate',
  'local-limp-multiway', 'local-mental-session-management', 'local-mental-stop-loss', 'local-mental-tilt-recognition', 'local-straddle',
  'local-when-to-deviate', 'opp-drill',
].sort();

describe('theory integrity: ID 唯一性与前缀规范', () => {
  it('章节 id 全局唯一，且前缀为 t<level>-', () => {
    const seen = new Set<string>();
    const dups = allChapters.filter((c) => (seen.has(c.id) ? true : (seen.add(c.id), false)));
    expect(dups.map((c) => c.id)).toEqual([]);
    const badPrefix = allChapters
      .filter((c) => !c.id.startsWith(`t${c.level}-`))
      .map((c) => c.id);
    expect(badPrefix).toEqual([]);
  });

  it('quiz 题 id 全局唯一，且以所属章节 id 为前缀', () => {
    const seen = new Set<string>();
    const bad: string[] = [];
    for (const chapter of allChapters) {
      for (const q of chapter.quiz) {
        if (seen.has(q.id)) bad.push(`${q.id}: 重复`);
        seen.add(q.id);
        if (!q.id.startsWith(`${chapter.id}-`)) bad.push(`${q.id}: 前缀不符`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('Level id 为 t1-t9 且 level 数字连续，章节 order 无重复', () => {
    expect(THEORY_LEVELS.map((l) => l.id)).toEqual(
      Array.from({ length: 9 }, (_, i) => `t${i + 1}`)
    );
    expect(THEORY_LEVELS.map((l) => l.level)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const bad: string[] = [];
    for (const level of THEORY_LEVELS) {
      const orders = level.chapters.map((c) => c.order);
      if (new Set(orders).size !== orders.length) bad.push(`${level.id}: order 重复`);
      if (level.chapters.some((c) => c.level !== level.level)) bad.push(`${level.id}: 章节 level 不一致`);
      if (level.chapters.length === 0) bad.push(`${level.id}: 无章节`);
    }
    expect(bad).toEqual([]);
  });
});

describe('theory integrity: 判分数据合法性', () => {
  it('quiz：correctIndex 界内、4 个不重复选项、explanation 非空、每章 8-12 题', () => {
    const bad: string[] = [];
    for (const chapter of allChapters) {
      if (chapter.quiz.length < 8 || chapter.quiz.length > 12) {
        bad.push(`${chapter.id}: 题数=${chapter.quiz.length}`);
      }
      for (const q of chapter.quiz) {
        // 独立题库改造后统一四选一：选项数固定 4，判分口径与抽题排序都依赖它。
        if (q.options.length !== 4) bad.push(`${q.id}: 选项数=${q.options.length}`);
        if (new Set(q.options).size !== q.options.length) bad.push(`${q.id}: 选项重复`);
        if (q.correctIndex < 0 || q.correctIndex >= q.options.length) bad.push(`${q.id}: correctIndex 越界`);
        if (!q.explanation.trim()) bad.push(`${q.id}: explanation 为空`);
        if (!q.question.trim()) bad.push(`${q.id}: question 为空`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('章节内容非空且 eloDimension 合法', () => {
    const bad: string[] = [];
    for (const chapter of allChapters) {
      if (chapter.content.length === 0) bad.push(`${chapter.id}: content 为空`);
      if (!ELO_DIMENSIONS.has(chapter.eloDimension)) bad.push(`${chapter.id}: eloDimension=${chapter.eloDimension}`);
      if (chapter.content.some((s) => !s.content.trim())) bad.push(`${chapter.id}: 存在空段落`);
      // 学习目标为必填：类型上可选只为兼容旧数据与共用类型，缺漏由本断言拦下。
      // 条数上界 5、下界 3 与既有章节的写法一致，防止"凑数一条"或整段悬空。
      if (chapter.objectives === undefined) {
        bad.push(`${chapter.id}: 缺少 objectives（每章须声明 3-5 条学习目标）`);
      } else {
        if (chapter.objectives.length === 0) bad.push(`${chapter.id}: objectives 为空数组`);
        if (chapter.objectives.length < 3 || chapter.objectives.length > 5) {
          bad.push(`${chapter.id}: objectives 条数 ${chapter.objectives.length} 不在 3-5 区间`);
        }
        if (chapter.objectives.some((o) => !o.trim())) bad.push(`${chapter.id}: objectives 存在空条目`);
      }
    }
    expect(bad).toEqual([]);
  });

  /**
   * 正文排版与跨章引用的卫生检查，覆盖三变体全部章节。
   * 四条禁令各对应一类已被实测证实会坏掉或显示错的写法：
   * - `**x**`：`TheorySectionRenderer` 以纯文本节点渲染，星号会原样出现在页面上
   * - "本级第 N 章 / 本章第 3 章"式编号引用：加章或调序即指向错的章，且"本章第 3 章"自相矛盾
   * - 用《》包章节名：与"《》只用于教材书名"的惯例冲突（章节名一律用『』）
   * - 正文里直接写章节 id 或课时 id（如 `t5-mdf-alpha` / `l6sd-tourney`）：内部标识，读者看不懂且改名即失效
   * 跨章引用一律写成"（见 T5『MDF 与 Alpha』章）"式标题引用；标题本身是本模块数据的 title 字段。
   */
  it('正文不含 markdown 标记、编号交叉引用、书名号包裹的章节名与裸章节 id', () => {
    const chapters = ALL_VARIANT_THEORY_LEVELS.flatMap((level) => level.chapters);
    const titles = new Set(chapters.map((chapter) => chapter.title));
    const bad: string[] = [];
    const proseOf = (chapter: TheoryChapter): string[] => [
      ...chapter.content.map((section) => section.content),
      ...chapter.objectives ?? [],
      ...chapter.quiz.flatMap((q) => [q.question, ...q.options, q.explanation]),
    ];
    for (const chapter of chapters) {
      proseOf(chapter).forEach((text, i) => {
        if (/\*\*/.test(text)) bad.push(`${chapter.id}[${i}]: 含 markdown 粗体标记`);
        const numbered = text.match(/(本级|本章|上一章|下一章)?第 ?[0-9一二三四五六七八九] ?章/);
        if (numbered) bad.push(`${chapter.id}[${i}]: 编号交叉引用「${numbered[0]}」，应改为按章节标题引用`);
        for (const bracket of text.matchAll(/《([^》]{2,24})》/g)) {
          if (titles.has(bracket[1] as string)) bad.push(`${chapter.id}[${i}]: 章节名用了书名号《${bracket[1]}》，应为『…』`);
        }
        const rawId = text.match(/\b[tl][1-9](hu|sd)?-[a-z0-9-]{2,}\b/);
        if (rawId) bad.push(`${chapter.id}[${i}]: 正文出现裸章节/课时 id「${rawId[0]}」`);
      });
    }
    expect(bad).toEqual([]);
  });
});

describe('theory integrity: 实践推荐结构合法性', () => {
  it('每个 Level 声明非空 lessons，且 ID 均为 strategy-academy 前缀格式', () => {
    // 引用是否悬空由 strategy-academy/data/curriculumIntegrity.test.ts 的
    // CROSS_MODULE_LESSON_IDS 守卫（事实源：本模块 data/levels/index.ts）
    const bad: string[] = [];
    for (const level of THEORY_LEVELS) {
      const rec = level.practiceRecommendations;
      if (rec.lessons.length === 0) bad.push(`${level.id}: lessons 为空`);
      for (const lesson of rec.lessons) {
        // 课时 id 命名空间：标准分级课 l<level>-* 与本土课 local-*（后者已并入策略学院 LEVELS）
        if (!/^l\d/.test(lesson.id) && !lesson.id.startsWith('local-')) {
          bad.push(`${level.id} → ${lesson.id}: 非 l<level>- / local- 前缀`);
        }
        if (!lesson.title.trim()) bad.push(`${level.id} → ${lesson.id}: title 为空`);
      }
      if (rec.trackId !== undefined && !rec.trackId.startsWith('track-')) {
        bad.push(`${level.id} → ${rec.trackId}: 非 track- 前缀`);
      }
    }
    expect(bad).toEqual([]);
  });

  // 反向包含守卫（fail-loud 触发器）：Level 与章节级实践推荐引用的课程 ID 合集必须等于下方白名单。
  // 任何新增/删除实践引用都会使本测试变红，提醒作者同步更新 strategy-academy
  // curriculumIntegrity.test.ts 的 CROSS_MODULE_LESSON_IDS（悬空引用的最终守卫），
  // 避免未来新增推荐后忘记登记导致 PracticeBridgeCard 无拦截的悬空跳转。
  // （因模块隔离，theory-academy 测试不能直接 import strategy-academy 数据，故用白名单镜像式守卫）
  it('实践推荐引用的课程 ID 集与白名单一致（变化时需同步 curriculumIntegrity 的 CROSS_MODULE_LESSON_IDS）', () => {
    const actual = [
      ...new Set([
        ...THEORY_LEVELS.flatMap((level) => level.practiceRecommendations.lessons.map((l) => l.id)),
        ...allChapters.flatMap((chapter) =>
          (chapter.practiceRecommendations?.lessons ?? []).map((lesson) => lesson.id)
        ),
      ]),
    ].sort();
    expect(actual).toEqual(EXPECTED_PRACTICE_LESSON_IDS);
  });

  // 历史单向关系复核后章节级推荐与课时理论锚点双向对齐；以统一白名单的子集断言 + 非空守卫。
  // 同时断言章节集合非空——防止聚合链（standard/index.ts 的 withChapterPractice）被误删后静默失效。
  it('章节级实践推荐的课程 ID 必须在统一白名单内且非空', () => {
    const chapterLessonIds = [
      ...new Set(
        allChapters.flatMap((chapter) =>
          (chapter.practiceRecommendations?.lessons ?? []).map((lesson) => lesson.id)
        )
      ),
    ];
    expect(chapterLessonIds.length).toBeGreaterThan(0);
    expect(chapterLessonIds.filter((id) => !EXPECTED_PRACTICE_LESSON_IDS.includes(id))).toEqual([]);
  });
});

describe('theory integrity: 增补章标记', () => {
  const allVariantChapters: TheoryChapter[] = ALL_VARIANT_THEORY_LEVELS.flatMap((level) => level.chapters);

  // 增补章 id 表是解锁与核心进度过滤的唯一判据（theoryMeta 与 store 都读它），
  // 一旦有章节带着标记却不在表内（或反之），两种口径会立刻分叉：
  // 解锁被增补章拖住、或增补章被算进核心进度，两种都是回锁事故。
  it('SUPPLEMENTAL_CHAPTER_IDS 与实际标为增补的章节集合完全相等（覆盖三变体、双向）', () => {
    const flagged = allVariantChapters
      .filter((chapter) => chapter.supplemental === true)
      .map((chapter) => chapter.id);
    expect(new Set(flagged)).toEqual(new Set(SUPPLEMENTAL_CHAPTER_IDS));
    const strayFlags = allVariantChapters
      .filter((chapter) => !SUPPLEMENTAL_CHAPTER_IDS.has(chapter.id) && chapter.supplemental !== undefined)
      .map((chapter) => `${chapter.id}: supplemental=${String(chapter.supplemental)}`);
    expect(strayFlags).toEqual([]);
  });

  // 主题标签喂给学习路径筛选：增补章缺标签不会报错，只会从所有路径里静默消失。
  it('每个增补章都带非空主题标签', () => {
    const missing = [...SUPPLEMENTAL_CHAPTER_IDS].filter((id) => {
      const chapter = allVariantChapters.find((candidate) => candidate.id === id);
      return !chapter || (chapter.pathTags?.length ?? 0) === 0;
    });
    expect(missing).toEqual([]);
  });
});
