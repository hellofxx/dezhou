import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import {
  AcademyVariantRuleCard,
  type AcademyVariantRuleItem,
} from '@/shared/components/academy';
import { headsUpRules } from '@/shared/constants/headsUpRules';
import {
  buildHeadsUpRuleRows,
  type VariantRuleRow,
  type VariantRuleRowId,
} from '@/shared/utils/academyVariantRules';
import {
  translateVariantRuleLabel,
  translateVariantRuleValue,
} from '@/shared/utils/academyVariantRuleI18n';
import type { Lesson } from '../types';

/** 课时级上下文行（共享纯函数在 `lesson.variantContext` 有值时才追加） */
const CONTEXT_ROW_IDS: readonly VariantRuleRowId[] = [
  'stackDepth',
  'anteStructure',
  'dealerButtonPosition',
];

/**
 * 行 → 卡片条目。语言中立值（人数 / 牌数 / 盲注 / 筹码深度 / 座位码）由共享纯函数原样透传，
 * 包装层不改写、不猜译名（新增上下文码时只动数据，不需要在此拼 key）。
 */
function toItems(t: TFunction, rows: VariantRuleRow[]): AcademyVariantRuleItem[] {
  return rows.map((row) => ({
    id: row.id,
    label: translateVariantRuleLabel(t, row.labelKey),
    value: row.valueKey ? translateVariantRuleValue(t, row.valueKey) : (row.value ?? ''),
  }));
}

export interface StrategyVariantRuleCardProps {
  /** 课时：只消费变体归属与课时上下文，不读正文/题库 */
  lesson: Pick<Lesson, 'variant' | 'variantContext'>;
}

/**
 * 单挑规则卡（策略学院薄包装，共享底座 `AcademyVariantRuleCard`）。
 *
 * 职责边界：共享层零 i18n/零 router/零 store，变体判定与文案都在本层——
 * 仅 `lesson.variant === 'heads-up'` 渲染，标准 / 短牌课时整块不出现（防止规则误标）。
 * 规则取值来自 shared `headsUpRules` 纯数据，方向行由 `buildHeadsUpRuleRows` 从布尔派生，
 * 本层不写死「翻前 SB 先 / 翻后 BB 先」散文；`lesson.variantContext` 有值时另起一张
 * 「本课上下文」卡（共享卡只有一个标题位，上下文需要可见标签）。
 */
export function StrategyVariantRuleCard({ lesson }: StrategyVariantRuleCardProps) {
  const { t } = useTranslation();

  if (lesson.variant !== 'heads-up') return null;

  const rows = buildHeadsUpRuleRows(headsUpRules, lesson.variantContext);
  const ruleItems = toItems(
    t,
    rows.filter((row) => !CONTEXT_ROW_IDS.includes(row.id)),
  );
  const contextItems = toItems(
    t,
    rows.filter((row) => CONTEXT_ROW_IDS.includes(row.id)),
  );

  return (
    <>
      <AcademyVariantRuleCard
        title={t('variant.headsUpRules.title')}
        subtitle={t('variant.headsUpRules.subtitle')}
        items={ruleItems}
      />
      {/* contextItems 为空时共享卡自身返回 null，调用方无需再判空 */}
      <AcademyVariantRuleCard
        title={t('variant.headsUpRules.contextTitle')}
        items={contextItems}
      />
    </>
  );
}
