import { useState, useCallback, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useHandHistoryStore } from '../store';
import { detectFormat } from '../parsers/common';
import type { ImportResult } from '../types';
import { parseHands } from '../utils/parseHands';
import type { HandImportWorkerRequest, HandImportWorkerResponse } from '../workers/handImportWorker';
import { Upload, FileText, Check, CircleAlert, TriangleAlert, LoaderCircle } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Textarea } from '@/shared/components/ui/textarea';

interface HandParseTask {
  promise: Promise<ImportResult | null>;
  cancel: () => void;
}

/**
 * 在 Worker 中解析手牌文本；返回 null 表示当前环境无法构造 Worker（jsdom / 被禁用），
 * 调用方应同步降级到 parseHands。Worker 运行失败时本函数内部同样降级为同步解析。
 */
function startWorkerParse(id: number, text: string): HandParseTask | null {
  if (typeof Worker === 'undefined') return null;
  let worker: Worker;
  try {
    worker = new Worker(new URL('../workers/handImportWorker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }

  let settled = false;
  let resolveTask: (result: ImportResult | null) => void = () => {};
  const promise = new Promise<ImportResult | null>((resolve) => { resolveTask = resolve; });

  const settle = (result: ImportResult | null) => {
    if (settled) return;
    settled = true;
    try {
      worker.terminate();
    } catch {
      // ignore terminate errors
    }
    resolveTask(result);
  };
  // Worker 崩溃 / 消息反序列化失败 / 内部异常：回主线程同步解析，结果与既有解析一致。
  const fallbackToSync = () => settle(parseHands(text));

  worker.onmessage = (event: MessageEvent<HandImportWorkerResponse>) => {
    if (settled) return;
    const data = event.data;
    if (!data || data.id !== id) return;
    if ('result' in data) {
      settle(data.result);
    } else {
      fallbackToSync();
    }
  };
  worker.onerror = () => fallbackToSync();
  worker.onmessageerror = () => fallbackToSync();

  try {
    worker.postMessage({ id, text } satisfies HandImportWorkerRequest);
  } catch {
    fallbackToSync();
  }

  return {
    promise,
    cancel: () => settle(null),
  };
}

export function HandImporter() {
  const { t } = useTranslation();
  const addHands = useHandHistoryStore(s => s.addHands);
  const [text, setText] = useState('');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [importing, setImporting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const requestIdRef = useRef(0);
  const importingRef = useRef(false);
  const cancelTaskRef = useRef<(() => void) | null>(null);

  const cancelActiveImport = useCallback(() => {
    requestIdRef.current += 1;
    importingRef.current = false;
    cancelTaskRef.current?.();
    cancelTaskRef.current = null;
    setImporting(false);
  }, []);

  useEffect(() => () => {
    requestIdRef.current += 1;
    importingRef.current = false;
    cancelTaskRef.current?.();
    cancelTaskRef.current = null;
  }, []);

  const handleImport = async () => {
    if (importingRef.current || !text.trim()) return;

    const requestId = ++requestIdRef.current;
    importingRef.current = true;
    setImporting(true);

    try {
      const task = startWorkerParse(requestId, text);
      let res: ImportResult | null;
      if (task) {
        cancelTaskRef.current = task.cancel;
        res = await task.promise;
        if (cancelTaskRef.current === task.cancel) cancelTaskRef.current = null;
      } else {
        // Worker 不可用（无 Worker 全局 / 构造抛错）：同步解析降级
        res = parseHands(text);
      }

      // 文本已变更 / 导入已取消 / 组件已卸载：过期结果不得写回 UI 或 store
      if (res === null || requestIdRef.current !== requestId) return;

      setResult(res);

      if (res.hands.length > 0) {
        await addHands(res.hands);
        // addHands 内部捕获 IndexedDB 错误只写 store.dbError；
        // 不读取会误报「导入成功」而实际未持久化
        if (requestIdRef.current !== requestId) return;
        const dbError = useHandHistoryStore.getState().dbError;
        if (dbError) {
          setResult({
            ...res,
            success: false,
            errors: [...res.errors, { key: `handHistory.dbError.${dbError}` }],
          });
        }
      }
    } finally {
      if (requestIdRef.current === requestId) {
        cancelTaskRef.current = null;
        importingRef.current = false;
        setImporting(false);
      }
    }
  };

  const handleFileDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);

    const file = e.dataTransfer.files[0];
    if (!file || !file.name.endsWith('.txt')) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      cancelActiveImport();
      setText(content);
    };
    reader.readAsText(file);
  }, [cancelActiveImport]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      cancelActiveImport();
      setText(content);
    };
    reader.readAsText(file);
  }, [cancelActiveImport]);

  return (
    <div className="space-y-4">
      {/* Drop zone — H-H4: 改原生 <label> 包裹隐藏 file input，键盘/读屏可达（WCAG 优先语义 HTML） */}
      <label
        className={`
          block border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer
          ${dragOver ? 'border-[var(--brass)] bg-[var(--brass)]/5' : 'border-[var(--walnut-border)] hover:border-[var(--ivory-muted)]'}
          focus-within:outline-none focus-within:ring-2 focus-within:ring-[var(--brass)]/60
        `}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleFileDrop}
      >
        <Input
          ref={fileInputRef}
          type="file"
          accept=".txt"
          className="sr-only"
          onChange={handleFileSelect}
        />
        <Upload size={32} className="mx-auto mb-2 text-[var(--brass-bright)]" />
        <p className="text-sm text-[var(--ivory-dim)] font-display">
          {t('handHistory.importer.dropHint')}
        </p>
        <p className="text-xs text-[var(--ivory-muted)] mt-1">
          {t('handHistory.importer.supportsFormats')}
        </p>
      </label>

      {/* Text area */}
      <Textarea
        value={text}
        onChange={(e) => { setText(e.target.value); setResult(null); cancelActiveImport(); }}
        placeholder={t('handHistory.importer.pastePlaceholder')}
        className="w-full h-48 bg-[var(--walnut-raised)]/40 border border-[var(--walnut-border)] rounded-xl p-4 text-xs font-numeric text-[var(--ivory)] placeholder:text-[var(--ivory-muted)] resize-none focus:outline-none focus:border-[var(--brass)]/50"
      />

      {/* Preview */}
      {text && !result && (
        <div className="flex items-center gap-2 text-xs text-[var(--ivory-muted)] font-numeric">
          <FileText size={14} />
          <span>
            {t('handHistory.importer.format', {
              format: detectFormat(text) === 'unknown' ? t('handHistory.importer.unknown') : detectFormat(text),
            })}
          </span>
        </div>
      )}

      {/* Import button */}
      <Button
        onClick={handleImport}
        disabled={!text.trim() || importing}
        className="gap-2 font-display"
      >
        {importing ? <LoaderCircle size={16} className="animate-spin" /> : <Upload size={16} />}
        {t('handHistory.importer.import')}
      </Button>

      {/* Result */}
      {result && (
        <div className={`p-3 rounded-lg border ${result.success ? (result.warnings ? 'bg-[var(--brass)]/10 border-[var(--brass)]/30' : 'bg-[var(--sage)]/10 border-[var(--sage)]/30') : 'bg-[var(--clay)]/10 border-[var(--clay)]/30'}`}>
          {result.success ? (
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm text-[var(--sage-text)]">
                <Check size={16} />
                <span>{t('handHistory.importer.success', { count: result.hands.length, format: result.format ?? '' })}</span>
              </div>
              {result.warnings?.map((w, i) => (
                <div key={i} className="flex items-center gap-2 text-xs text-[var(--brass-bright)]">
                  <TriangleAlert size={14} />
                  <span>{t(w.key, w.params)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-1">
              {result.errors.map((err, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-[var(--clay-text)]">
                  <CircleAlert size={16} />
                  <span>{t(err.key, err.params)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
