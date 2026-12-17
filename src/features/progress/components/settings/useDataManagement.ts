/**
 * 设置页「数据管理」逻辑（导出 / 导入 / 清除训练记录）。
 *
 * 设计要点：
 * - **导入按实际落库结果计数**：逐条走 progress store 的 `submitRecord`（可等待结果），
 *   分别统计新增 / 重复 / 无效 / 未保存失败，而不是「文件里写了几行」；
 * - **unknown 校验**：外部 JSON 一律先按 unknown 收下，记录校验关键字段与数值范围，
 *   设置只接受白名单字段（未知字段丢弃，非法值忽略）；
 * - **牌局独立结果**：hands 走 IndexedDB，成功 / 失败单独提示，绝不影响训练记录统计；
 * - **偏好可迁移**（v3）：教练风格 / 游戏变体 / 每日题量上限随备份导出，导入时按白名单校验后恢复；
 * - **完整学习档案**（v4）：进度 / ELO / 复习队列 / 两院与谜题进度随 `stores` 导出；
 *   导入先逐 store 迁移校验并展示摘要，再选「完整恢复」（四 store + 记录 / 牌局替换）
 *   或「仅合并记录与牌局」（不改学习状态）；取消 / 校验失败零写入。
 * - **导出不得用空数组冒充完整**：`loadAllHands` 失败时仍导出 records + settings + preferences，
 *   并以 `partial: true` 与文案明确标注为部分备份；
 * - **清除结果按实际情况反馈**：清库失败已由持久化切片回滚内存并上报 records 来源，
 *   本 hook 只读取该状态，不自行判定成功。
 */
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { switchLanguage } from '@/i18n/preload';
import { useProgressStore } from '../../store';
import { usePersistenceStatus } from '../../persistenceStatus';
import {
  parseBackupPayload,
  sanitizeImportedPreferences,
  sanitizeImportedSettings,
  summarizeBackupPayload,
  type BackupImportPreview,
  type BackupPayload,
} from './backupFormat';
import { prepareLearningArchiveImport } from '../../utils/learningArchiveBackup';
import {
  canFullRestore,
  mergeBackupRecordsAndHands,
  restoreFullBackup,
  type BackupMergeOutcome,
  type FullRestoreFailureReason,
} from './backupImport';
import {
  buildBackupExport,
  readBackupFileText,
  triggerJsonDownload,
} from './backupExport';

export type { ImportSummary } from './backupImport';

export type DataMessageKind = 'success' | 'error' | 'info';

export interface DataMessage {
  id: string;
  kind: DataMessageKind;
  text: string;
}

interface PendingImport {
  payload: BackupPayload;
  preview: BackupImportPreview;
}

function restoreFailureKey(reason: FullRestoreFailureReason) {
  if (reason === 'records-loading') return 'settings.importRecordsLoading' as const;
  if (reason === 'records-busy') return 'settings.importRecordsBusy' as const;
  if (reason === 'records-failed' || reason === 'hands-read-failed' || reason === 'apply-failed') {
    return 'settings.importRestoreFailed' as const;
  }
  return 'settings.importArchiveInvalid' as const;
}

export function useDataManagement() {
  const { t } = useTranslation();
  const records = useProgressStore((s) => s.records);
  const recordsLoaded = useProgressStore((s) => s.recordsLoaded);
  const settings = useProgressStore((s) => s.settings);
  const updateSettings = useProgressStore((s) => s.updateSettings);
  const clearAllRecords = useProgressStore((s) => s.clearAllRecords);
  const mentorStyle = useProgressStore((s) => s.mentorStyle);
  const setMentorStyle = useProgressStore((s) => s.setMentorStyle);
  const currentGameVariant = useProgressStore((s) => s.currentGameVariant);
  const setGameVariant = useProgressStore((s) => s.setGameVariant);
  const dailyQuestionLimit = useProgressStore((s) => s.emotion.dailyQuestionLimit);
  const setDailyQuestionLimit = useProgressStore((s) => s.setDailyQuestionLimit);
  const persistence = usePersistenceStatus();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [messages, setMessages] = useState<DataMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);

  // 清除失败由持久化切片上报（内存已回滚）——按实际状态反馈，不假装成功
  const clearFailed = persistence.records.active && persistence.records.operation === 'clear';

  const exportData = async () => {
    if (busy) return;
    setBusy(true);
    setMessages([]);
    try {
      const { payload, missing, recordCount } = await buildBackupExport({
        records,
        settings,
        preferences: { mentorStyle, currentGameVariant, dailyQuestionLimit },
      });
      triggerJsonDownload(`poker-training-${new Date().toISOString().slice(0, 10)}.json`, payload);
      if (missing.length > 0) {
        const missingLabels = missing.map((id) => {
          if (id === 'records') return t('settings.exportMissingRecords');
          if (id === 'hands') return t('settings.exportMissingHands');
          return t('settings.exportMissingArchive');
        });
        setMessages([
          {
            id: 'export',
            kind: 'error',
            text: t('settings.exportPartial', {
              missing: missingLabels.join(t('settings.exportMissingSeparator')),
            }),
          },
        ]);
      } else {
        setMessages([
          {
            id: 'export',
            kind: 'success',
            text: t('settings.exportComplete', { count: recordCount }),
          },
        ]);
      }
    } catch {
      setMessages([{ id: 'export', kind: 'error', text: t('settings.exportFailed') }]);
    } finally {
      setBusy(false);
    }
  };

  const messagesForMerge = (outcome: BackupMergeOutcome): DataMessage[] => {
    const next: DataMessage[] = [
      {
        id: 'import',
        kind: outcome.summary.invalid === 0 && outcome.summary.failed === 0 ? 'success' : 'info',
        text: t('settings.importSummary', {
          added: outcome.summary.added,
          duplicate: outcome.summary.duplicate,
          invalid: outcome.summary.invalid,
          failed: outcome.summary.failed,
        }),
      },
    ];
    if (outcome.handsRestored > 0) {
      next.push({
        id: 'import-hands',
        kind: 'success',
        text: t('settings.importRecoveredHands', { count: outcome.handsRestored }),
      });
    }
    if (outcome.handsFailed) {
      next.push({ id: 'import-hands', kind: 'error', text: t('settings.importHandsFailed') });
    }
    return next;
  };

  const importFile = async (file: File) => {
    setBusy(true);
    setMessages([]);
    try {
      let raw: unknown;
      try {
        raw = JSON.parse(await readBackupFileText(file));
      } catch {
        setMessages([{ id: 'import', kind: 'error', text: t('settings.importFailed') }]);
        return;
      }
      const parsed = parseBackupPayload(raw);
      if (!parsed.ok) {
        setMessages([
          {
            id: 'import',
            kind: 'error',
            text: t(
              parsed.reason === 'future-version'
                ? 'settings.importNewerVersion'
                : 'settings.importInvalid',
            ),
          },
        ]);
        return;
      }
      const payload = parsed.payload;

      // v4：先校验全部学习档案，随后在确认弹窗选择完整恢复 / 仅合并记录与牌局。
      if (Object.keys(payload.stores).length > 0) {
        try {
          const prepared = await prepareLearningArchiveImport(payload.stores);
          if (!prepared.ok) {
            setMessages([
              { id: 'import', kind: 'error', text: t('settings.importArchiveInvalid') },
            ]);
            return;
          }
        } catch {
          setMessages([{ id: 'import', kind: 'error', text: t('settings.importArchiveInvalid') }]);
          return;
        }
        setPendingImport({ payload, preview: summarizeBackupPayload(payload) });
        return;
      }

      // v1–v3 无学习档案 store：保持合并语义，逐条写入并统计真实落库结果。
      const outcome = await mergeBackupRecordsAndHands(payload);
      const settingsPatch = sanitizeImportedSettings(payload.settings);
      if (Object.keys(settingsPatch).length > 0) updateSettings(settingsPatch);
      if (settingsPatch.language) void switchLanguage(settingsPatch.language);
      const preferencesPatch = sanitizeImportedPreferences(payload.preferences);
      if (preferencesPatch.mentorStyle) setMentorStyle(preferencesPatch.mentorStyle);
      if (preferencesPatch.currentGameVariant) setGameVariant(preferencesPatch.currentGameVariant);
      if (preferencesPatch.dailyQuestionLimit !== undefined) {
        setDailyQuestionLimit(preferencesPatch.dailyQuestionLimit);
      }
      const next = messagesForMerge(outcome);
      if (Object.keys(preferencesPatch).length > 0) {
        next.push({
          id: 'import-preferences',
          kind: 'success',
          text: t('settings.importPreferences', {
            defaultValue: '已恢复个人偏好（教练风格 / 游戏变体 / 每日题量上限）',
          }),
        });
      }
      setMessages(next);
    } finally {
      setBusy(false);
    }
  };

  const cancelImport = () => {
    if (!busy) setPendingImport(null);
  };

  const confirmMergeOnly = async () => {
    if (!pendingImport || busy) return;
    const { payload } = pendingImport;
    setPendingImport(null);
    setBusy(true);
    setMessages([]);
    try {
      setMessages(messagesForMerge(await mergeBackupRecordsAndHands(payload)));
    } catch {
      setMessages([{ id: 'import', kind: 'error', text: t('settings.importFailed') }]);
    } finally {
      setBusy(false);
    }
  };

  const confirmFullRestore = async () => {
    if (!pendingImport || busy) return;
    const { payload } = pendingImport;
    setPendingImport(null);
    setBusy(true);
    setMessages([]);
    try {
      const previousLanguage = useProgressStore.getState().settings.language;
      const result = await restoreFullBackup(payload);
      if (!result.ok) {
        setMessages([
          { id: 'import', kind: 'error', text: t(restoreFailureKey(result.reason)) },
        ]);
        return;
      }
      if (result.storeIds.includes('progress')) {
        const nextLanguage = useProgressStore.getState().settings.language;
        if (nextLanguage !== previousLanguage) {
          await switchLanguage(nextLanguage === 'en' ? 'en' : 'zh');
        }
      }
      setMessages([
        {
          id: 'import',
          kind: 'success',
          text: t('settings.importFullRestoreDone', {
            stores: result.storeIds.length,
            records: result.recordCount,
            hands: result.handCount,
          }),
        },
      ]);
    } catch {
      setMessages([{ id: 'import', kind: 'error', text: t('settings.importRestoreFailed') }]);
    } finally {
      setBusy(false);
    }
  };

  const requestImport = () => {
    if (busy) return;
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // 先重置 input，保证同一文件可再次触发 change（导入失败后重试）
    event.target.value = '';
    if (!file) return;
    void importFile(file);
  };

  const confirmClear = () => {
    setClearDialogOpen(false);
    setMessages([]);
    // 清库失败由 store + 持久化协调器回滚内存并上报，本处不重复判定
    clearAllRecords();
  };

  const allMessages: DataMessage[] = clearFailed
    ? [...messages, { id: 'clear-failed', kind: 'error', text: t('settings.clearFailed') }]
    : messages;

  return {
    messages: allMessages,
    busy,
    fileInputRef,
    requestImport,
    handleFileChange,
    exportData,
    clearDialogOpen,
    setClearDialogOpen,
    confirmClear,
    clearFailed,
    pendingImportPreview: pendingImport?.preview ?? null,
    fullRestoreAvailable: pendingImport
      ? canFullRestore(pendingImport.payload, pendingImport.preview, recordsLoaded)
      : false,
    cancelImport,
    confirmMergeOnly,
    confirmFullRestore,
  };
}
