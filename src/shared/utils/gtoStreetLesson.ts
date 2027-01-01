/**
 * GTO 偏差街 → 关联课程映射（单源纯函数）。
 *
 * 消费方：gto-simulator（答题反馈的 relatedLessonId）与 hand-history（偏差报告的下一步学习入口）。
 * 共享层只返回课程 id，不读 store、不拼路由；`/lesson/:lessonId` 由消费方持有。
 * 未知 / 空值 / 大小写差异沿用原 GTOSessionPage 的 else 语义：归入多街课程。
 */

const STREET_LESSON_IDS: Record<string, string> = {
  preflop: 'l4-gto-basics',
  flop: 'l3-cbet',
};

const DEFAULT_LESSON_ID = 'l3-multistreet';

/** 按街取关联课程 id（preflop→l4-gto-basics；flop→l3-cbet；turn/river/其他→l3-multistreet）。 */
export function getGtoLessonIdForStreet(street: string): string {
  const normalized = (street ?? '').trim().toLowerCase();
  return STREET_LESSON_IDS[normalized] ?? DEFAULT_LESSON_ID;
}
