import { useTranslation } from 'react-i18next';
import { Database, Download, Trash2, Upload } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';
import { cn } from '@/shared/utils/cn';
import { useProgressStore } from '../../../store';
import { useDataManagement } from '../useDataManagement';
import { SettingsSection } from '../primitives';
import { Input } from '@/shared/components/ui/input';

export function DataSection() {
  const { t } = useTranslation();
  const records = useProgressStore((s) => s.records);
  const {
    messages,
    busy,
    fileInputRef,
    requestImport,
    handleFileChange,
    exportData,
    clearDialogOpen,
    setClearDialogOpen,
    confirmClear,
    pendingImportPreview: preview,
    fullRestoreAvailable,
    cancelImport,
    confirmMergeOnly,
    confirmFullRestore,
  } = useDataManagement();

  return (
    <SettingsSection
      id="data"
      icon={<Database className="h-4 w-4" />}
      title={t('settings.data', { defaultValue: '数据管理' })}
      hint={t('settings.dataHint', { defaultValue: '导出、导入或清除训练数据' })}
      summary={t('settings.recordCount', {
        defaultValue: '当前共 {{count}} 条训练记录',
        count: records.length,
      })}
    >
      {messages.length > 0 && (
        <div className="space-y-1">
          {messages.map((message) => (
            <p
              key={message.id}
              role="status"
              className={cn(
                'rounded-lg px-3 py-2 text-sm',
                message.kind === 'error'
                  ? 'bg-[var(--danger-bg)] text-[var(--danger-text)]'
                  : 'bg-[var(--brass-glow)] text-[var(--brass-text)]',
              )}
            >
              {message.text}
            </p>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void exportData();
          }}
          disabled={busy}
          className="gap-1"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          {t('settings.exportData', { defaultValue: '导出数据' })}
        </Button>
        <Button variant="outline" size="sm" onClick={requestImport} disabled={busy} className="gap-1">
          <Upload className="h-4 w-4" aria-hidden="true" />
          {t('settings.importData', { defaultValue: '导入数据' })}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setClearDialogOpen(true)}
          className="gap-1 border-[var(--danger)]/30 text-[var(--danger-text)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)]"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          {t('settings.clearRecords', { defaultValue: '清除训练记录' })}
        </Button>
      </div>
      <Input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleFileChange}
        tabIndex={-1}
        className="hidden"
      />
      <p className="font-numeric text-xs text-[var(--ivory-dim)]">
        {t('settings.recordCount', { defaultValue: '当前共 {{count}} 条训练记录', count: records.length })}
      </p>
      <p className="text-xs text-[var(--ivory-dim)]">
        {t('settings.dataScopeNote', {
          defaultValue:
            '导出为完整学习档案（含 ELO、复习队列、学院与谜题进度、个人偏好与牌局复盘）；导入先校验并显示摘要，可选择完整恢复（覆盖学习档案并替换训练记录与牌局）或仅合并记录与牌局。',
        })}
      </p>

      <Dialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <DialogContent className="border-[var(--walnut-border)] bg-[var(--surface)]">
          <DialogHeader>
            <DialogTitle className="text-[var(--ivory)]">
              {t('settings.clearConfirmTitle', { defaultValue: '确认清除训练记录' })}
            </DialogTitle>
            <DialogDescription>
              {t('settings.clearConfirmDesc', {
                defaultValue:
                  '只删除训练记录（统计与历史列表中的数据）。ELO 段位、复习队列、个人设置、学院进度与牌局复盘数据都会保留。此操作不可撤销。',
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setClearDialogOpen(false)}>
              {t('settings.cancel', { defaultValue: '取消' })}
            </Button>
            <Button variant="destructive" onClick={confirmClear}>
              {t('settings.confirmClear', { defaultValue: '确认清除' })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {preview !== null && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) cancelImport();
          }}
        >
          <DialogContent className="border-[var(--walnut-border)] bg-[var(--surface)]">
            <DialogHeader>
              <DialogTitle className="text-[var(--ivory)]">
                {t('settings.importPreviewTitle', { defaultValue: '确认学习档案导入' })}
              </DialogTitle>
              <DialogDescription>
                {t('settings.importPreviewDesc', {
                  defaultValue: '请选择导入方式。完整恢复会替换当前学习状态与数据，仅合并只写入记录和牌局。',
                })}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 text-sm text-[var(--ivory-dim)]">
              <p>
                {t('settings.importPreviewSummary', {
                  defaultValue: '备份版本 v{{version}} · 学习档案 {{stores}}/4 类 · 训练记录 {{records}} 条 · 牌局 {{hands}} 个',
                  version: preview.dataVersion,
                  stores: preview.archiveStoreIds.length,
                  records: preview.recordCount,
                  hands: preview.handCount,
                })}
              </p>
              {preview.invalidRecordCount > 0 && (
                <p role="alert" className="text-[var(--danger-text)]">
                  {t('settings.importPreviewInvalidRecords', {
                    defaultValue: '其中 {{count}} 条训练记录无效，完整恢复不可用。',
                    count: preview.invalidRecordCount,
                  })}
                </p>
              )}
              {preview.partial && (
                <p role="alert" className="text-[var(--danger-text)]">
                  {t('settings.importPreviewPartial', {
                    defaultValue: '这是部分备份，缺少某些分区；不能完整恢复。',
                  })}
                </p>
              )}
              {fullRestoreAvailable ? (
                <p>
                  {t('settings.importFullRestoreHint', {
                    defaultValue: '完整恢复会覆盖四类学习档案，并把训练记录与牌局替换为备份内容。建议先导出当前备份。',
                  })}
                </p>
              ) : (
                <p>
                  {t('settings.importFullRestoreUnavailable', {
                    defaultValue: '备份不完整、档案类型不全、训练记录尚未加载或含无效记录，暂不能完整恢复；仍可仅合并记录与牌局。',
                  })}
                </p>
              )}
              <p>
                {t('settings.importMergeOnlyHint', {
                  defaultValue: '仅合并记录与牌局：不改 ELO、SRS、学院进度等学习状态；同一 ID 的记录与牌局会去重。',
                })}
              </p>
            </div>
            <DialogFooter className="flex-wrap gap-2">
              <Button variant="outline" onClick={cancelImport} disabled={busy}>
                {t('settings.cancel', { defaultValue: '取消' })}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  void confirmMergeOnly();
                }}
                disabled={busy || (preview.recordCount === 0 && preview.handCount === 0)}
              >
                {t('settings.importMergeOnly', { defaultValue: '仅合并记录与牌局' })}
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  void confirmFullRestore();
                }}
                disabled={busy || !fullRestoreAvailable}
              >
                {t('settings.importFullRestore', { defaultValue: '完整恢复' })}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </SettingsSection>
  );
}
