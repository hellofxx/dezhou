// Web Worker：在手牌导入时把大文本解析从主线程卸载。
// 纯解析逻辑与主线程降级路径共用 utils/parseHands.ts，结果必须保持一致。
import type { ImportResult } from '../types';
import { parseHands } from '../utils/parseHands';

export interface HandImportWorkerRequest {
  id: number;
  text: string;
}

export type HandImportWorkerResponse =
  | { id: number; result: ImportResult }
  | { id: number; error: string };

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<HandImportWorkerRequest>) => void) | null;
  postMessage: (message: HandImportWorkerResponse) => void;
};

workerScope.onmessage = (event) => {
  const { id, text } = event.data;
  try {
    workerScope.postMessage({ id, result: parseHands(text) });
  } catch (error) {
    // parseHands 已把解析异常收敛到 ImportResult；这里兜底未预期异常，
    // 主线程收到 error 后改走同步解析以保持既有错误提示。
    workerScope.postMessage({
      id,
      error: error instanceof Error ? error.message : 'unknown worker error',
    });
  }
};
