import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { parseHands } from '../utils/parseHands';
import type { HandImportWorkerResponse } from './handImportWorker';

/**
 * handImportWorker 消息处理器测试（L1）：stub worker 全局 self 后投递请求，
 * 验证按请求 id 回传与 parseHands 同构的 ImportResult（含错误 key）。
 */

interface FakeWorkerScope {
  onmessage: ((event: MessageEvent) => void) | null;
  postMessage: (message: unknown) => void;
}

let scope: FakeWorkerScope;
let postMessage: Mock<(message: unknown) => void>;

const PS_HAND = `PokerStars Hand #111: Hold'em No Limit ($1/$2 USD) - 2024/01/15 20:30:00 ET
Table 'T' 2-max Seat #1 is the button
Seat 1: Hero ($100 in chips)
Seat 2: Villain ($100 in chips)
*** HOLE CARDS ***
Dealt to Hero [Ah Kd]
Hero: raises $4 to $6
Villain: folds
*** SUMMARY ***
Total pot $8
Hero collected $8
`;

const GG_BROKEN = `GGPoker Hand #HD-999: Hold'em No Limit ($1/$2) - 2024/01/15 20:30:00
Table 'B' 2-max Seat #1 is the button
Seat 1: X ($100)
*** HOLE CARDS ***
Dealt to X [Zz Zz]
`;

function dispatch(id: number, text: string): void {
  expect(scope.onmessage, 'worker 未注册 onmessage').not.toBeNull();
  scope.onmessage!({ data: { id, text } } as MessageEvent);
}

function lastResponse(): HandImportWorkerResponse {
  const call = postMessage.mock.calls.at(-1);
  expect(call, 'worker 未回传消息').toBeDefined();
  return call![0] as HandImportWorkerResponse;
}

beforeEach(() => {
  postMessage = vi.fn<(message: unknown) => void>();
  scope = { onmessage: null, postMessage };
  vi.stubGlobal('self', scope);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('handImportWorker', () => {
  it('注册 onmessage 并按请求 id 回传 parseHands 的结果', async () => {
    await import('./handImportWorker');
    expect(scope.onmessage).not.toBeNull();

    dispatch(7, PS_HAND);

    const response = lastResponse();
    expect(response.id).toBe(7);
    expect(response).toEqual({ id: 7, result: parseHands(PS_HAND) });
  });

  it('解析异常仍以 ImportResult.parseError 回传，不抛出 worker 异常', async () => {
    await import('./handImportWorker');
    dispatch(8, GG_BROKEN);

    const response = lastResponse();
    expect('result' in response).toBe(true);
    if ('result' in response) {
      expect(response.result.success).toBe(false);
      expect(response.result.errors).toEqual([
        { key: 'handHistory.importer.parseError', params: { message: 'Invalid rank: "Z"' } },
      ]);
    }
  });
});
