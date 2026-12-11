import type { TFunction } from 'i18next';
import type { VariantRuleLabelKey, VariantRuleValueKey } from './academyVariantRules';

/**
 * 变体规则行的 key → 译文。
 *
 * 共享纯函数 `buildHeadsUpRuleRows` 只产出 key，翻译在此用**字面量 key** 逐项展开：
 * 显式 switch 而非 `t(row.labelKey)` 模板调用，既让 staticKeyGuard 能静态校验词典，
 * 也让共享层新增行时在此处编译报错（强制同批补文案）。
 */
export function translateVariantRuleLabel(t: TFunction, key: VariantRuleLabelKey): string {
  switch (key) {
    case 'variant.headsUpRules.playersLabel':
      return t('variant.headsUpRules.playersLabel');
    case 'variant.headsUpRules.deckSizeLabel':
      return t('variant.headsUpRules.deckSizeLabel');
    case 'variant.headsUpRules.preflopFirstLabel':
      return t('variant.headsUpRules.preflopFirstLabel');
    case 'variant.headsUpRules.postflopFirstLabel':
      return t('variant.headsUpRules.postflopFirstLabel');
    case 'variant.headsUpRules.blindsLabel':
      return t('variant.headsUpRules.blindsLabel');
    case 'variant.headsUpRules.anteLabel':
      return t('variant.headsUpRules.anteLabel');
    case 'variant.headsUpRules.contextStackLabel':
      return t('variant.headsUpRules.contextStackLabel');
    case 'variant.headsUpRules.contextAnteLabel':
      return t('variant.headsUpRules.contextAnteLabel');
    case 'variant.headsUpRules.contextButtonLabel':
      return t('variant.headsUpRules.contextButtonLabel');
  }
}

/** 需要翻译的行值（方向 / Ante 有无）：其余行是语言中立数字或盲注记号，原样渲染 */
export function translateVariantRuleValue(t: TFunction, key: VariantRuleValueKey): string {
  switch (key) {
    case 'variant.headsUpRules.preflopFirstValue':
      return t('variant.headsUpRules.preflopFirstValue');
    case 'variant.headsUpRules.postflopFirstValue':
      return t('variant.headsUpRules.postflopFirstValue');
    case 'variant.headsUpRules.anteYes':
      return t('variant.headsUpRules.anteYes');
    case 'variant.headsUpRules.anteNo':
      return t('variant.headsUpRules.anteNo');
  }
}
