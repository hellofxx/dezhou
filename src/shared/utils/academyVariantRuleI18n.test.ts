import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import type { VariantRuleLabelKey, VariantRuleValueKey } from './academyVariantRules';
import { translateVariantRuleLabel, translateVariantRuleValue } from './academyVariantRuleI18n';

const t = ((key: string) => key) as unknown as TFunction;

const LABEL_KEYS: readonly VariantRuleLabelKey[] = [
  'variant.headsUpRules.playersLabel',
  'variant.headsUpRules.deckSizeLabel',
  'variant.headsUpRules.preflopFirstLabel',
  'variant.headsUpRules.postflopFirstLabel',
  'variant.headsUpRules.blindsLabel',
  'variant.headsUpRules.anteLabel',
  'variant.headsUpRules.contextStackLabel',
  'variant.headsUpRules.contextAnteLabel',
  'variant.headsUpRules.contextButtonLabel',
];

const VALUE_KEYS: readonly VariantRuleValueKey[] = [
  'variant.headsUpRules.preflopFirstValue',
  'variant.headsUpRules.postflopFirstValue',
  'variant.headsUpRules.anteYes',
  'variant.headsUpRules.anteNo',
];

describe('translateVariantRuleLabel', () => {
  it.each(LABEL_KEYS)('%s 走字面量 key 翻译', (key) => {
    expect(translateVariantRuleLabel(t, key)).toBe(key);
  });
});

describe('translateVariantRuleValue', () => {
  it.each(VALUE_KEYS)('%s 走字面量 key 翻译', (key) => {
    expect(translateVariantRuleValue(t, key)).toBe(key);
  });
});
