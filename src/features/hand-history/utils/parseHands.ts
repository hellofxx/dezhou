import type { ImportResult, ImportMessage } from '../types';
import { detectFormat } from '../parsers/common';
import { parsePokerStarsHand, parsePokerStarsMultiple } from '../parsers/pokerstars';
import { parseGGPokerHand, parseGGPokerMultiple } from '../parsers/gg-poker';
import { parsePartyPokerHand, parsePartyPokerMultiple } from '../parsers/partypoker';

/**
 * 纯函数：把三平台手牌历史文本解析为 ImportResult。
 * 不依赖 DOM / store，Web Worker 与主线程同步降级路径共用同一实现，保证结果一致。
 * 错误与警告只返回 i18n key / params，由 UI 统一翻译。
 */
export function parseHands(content: string): ImportResult {
  const errors: ImportMessage[] = [];
  const warnings: ImportMessage[] = [];
  let hands: ImportResult['hands'] = [];
  let format: ReturnType<typeof detectFormat> = 'unknown';

  const skippedWarning = (expected: number): ImportMessage => ({
    key: 'handHistory.importer.skipped',
    params: { skipped: expected - hands.length, total: expected },
  });

  try {
    format = detectFormat(content);
    if (format === 'pokerstars') {
      // Check if single or multiple
      const parts = content.split(/(?=PokerStars Hand #)/);
      const expectedCount = parts.filter(p => p.trim().startsWith('PokerStars Hand #')).length;
      if (expectedCount > 1) {
        hands = parsePokerStarsMultiple(content);
        if (hands.length < expectedCount) {
          warnings.push(skippedWarning(expectedCount));
        }
      } else {
        hands = [parsePokerStarsHand(content)];
      }
    } else if (format === 'ggpoker') {
      const parts = content.split(/(?=(?:GGPoker\s+)?Hand\s+#(?:HD-)?)/i);
      const expectedCount = parts.filter(p => /^(?:GGPoker\s+)?Hand\s+#/i.test(p.trim())).length;
      if (expectedCount > 1) {
        hands = parseGGPokerMultiple(content);
        if (hands.length < expectedCount) {
          warnings.push(skippedWarning(expectedCount));
        }
      } else {
        hands = [parseGGPokerHand(content)];
      }
    } else if (format === 'partypoker') {
      const parts = content.split(/(?=\*{5}\s*Hand History for Game)/i);
      const expectedCount = parts.filter(p => /Hand History for Game/i.test(p)).length;
      if (expectedCount > 1) {
        hands = parsePartyPokerMultiple(content);
        if (hands.length < expectedCount) {
          warnings.push(skippedWarning(expectedCount));
        }
      } else {
        hands = [parsePartyPokerHand(content)];
      }
    } else {
      errors.push({ key: 'handHistory.importer.unrecognized' });
    }
  } catch (e) {
    errors.push(
      e instanceof Error
        ? { key: 'handHistory.importer.parseError', params: { message: e.message } }
        : { key: 'handHistory.importer.unknownError' },
    );
  }

  return {
    success: hands.length > 0 && errors.length === 0,
    hands,
    errors,
    warnings: warnings.length > 0 ? warnings : undefined,
    format: format !== 'unknown' ? format : undefined,
  };
}
