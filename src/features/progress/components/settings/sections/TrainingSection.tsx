import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { Clock, GraduationCap, Hash, RotateCcw, ShieldAlert, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';
import { useProgressStore } from '../../../store';
import { SegmentedControl, SettingRow, SettingsSection, SwitchToggle } from '../primitives';
import type { SegmentOption } from '../primitives';

const QUIZ_TIME_OPTIONS = ['10', '15', '30', '0'] as const;
const QUESTION_COUNT_OPTIONS = ['10', '20', '30', '50'] as const;
const DAILY_LIMIT_OPTIONS = ['0', '50', '100', '200'] as const;

export function TrainingSection() {
  const { t } = useTranslation();
  const settings = useProgressStore((s) => s.settings);
  const updateSettings = useProgressStore((s) => s.updateSettings);
  const dailyQuestionLimit = useProgressStore((s) => s.emotion.dailyQuestionLimit);
  const setDailyQuestionLimit = useProgressStore((s) => s.setDailyQuestionLimit);
  const resetOnboarding = useProgressStore((s) => s.resetOnboarding);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const secondUnit = t('settings.unitSecond', { defaultValue: '秒' });
  const questionUnit = t('settings.unitQuestion', { defaultValue: '题' });
  const unlimitedTime = t('settings.unlimited', { defaultValue: '无限时' });

  // 导入的数值可能不在预设档位（白名单允许 1..500）：保留当前值作为一个可见选项，避免控件"无选中"
  const withCurrent = (presets: readonly string[], current: number): string[] => {
    const values = presets.map(String);
    if (!values.includes(String(current))) values.push(String(current));
    return values;
  };

  const timeOptions: SegmentOption<string>[] = withCurrent(QUIZ_TIME_OPTIONS, settings.defaultQuizTime).map((value) => ({
    value,
    label: value === '0' ? '∞' : value,
    ariaLabel: value === '0' ? unlimitedTime : `${value} ${secondUnit}`,
  }));
  const countOptions: SegmentOption<string>[] = withCurrent(QUESTION_COUNT_OPTIONS, settings.defaultQuestionCount).map((value) => ({
    value,
    label: value,
    ariaLabel: `${value} ${questionUnit}`,
  }));
  const limitOptions: SegmentOption<string>[] = withCurrent(DAILY_LIMIT_OPTIONS, dailyQuestionLimit).map((value) => ({
    value,
    label: value === '0' ? '∞' : value,
    ariaLabel: value === '0'
      ? t('sessionLimit.unlimited', { defaultValue: '无限' })
      : `${value} ${questionUnit}`,
  }));

  const timeSummary = settings.defaultQuizTime === 0
    ? unlimitedTime
    : `${settings.defaultQuizTime} ${secondUnit}`;
  const limitSummary = dailyQuestionLimit === 0 ? '' : ` · ≤${dailyQuestionLimit}`;

  return (
    <SettingsSection
      id="training"
      icon={<SlidersHorizontal size={16} />}
      title={t('settings.training', { defaultValue: '训练偏好' })}
      hint={t('settings.trainingHint', { defaultValue: '音效、计时与题量' })}
      summary={`${timeSummary} · ${settings.defaultQuestionCount} ${questionUnit}${limitSummary}`}
    >
      <SettingRow
        label={t('settings.soundLabel', { defaultValue: '音效' })}
        description={t('settings.soundHint', { defaultValue: '训练时播放音效' })}
        icon={settings.soundEnabled ? (
          <Volume2 size={16} className="text-[var(--success)]" />
        ) : (
          <VolumeX size={16} />
        )}
      >
        <SwitchToggle
          checked={settings.soundEnabled}
          onChange={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
          label={t('settings.soundSwitch', { defaultValue: '音效开关' })}
        />
      </SettingRow>

      <SettingRow
        label={t('settings.quizTimeLabel', { defaultValue: '默认测验时间' })}
        description={t('settings.quizTimeHint', { defaultValue: '每题的默认限时' })}
        icon={<Clock size={16} />}
      >
        <SegmentedControl
          value={String(settings.defaultQuizTime)}
          options={timeOptions}
          onChange={(value) => updateSettings({ defaultQuizTime: Number(value) })}
          ariaLabel={t('settings.quizTimeLabel', { defaultValue: '默认测验时间' })}
        />
      </SettingRow>

      <SettingRow
        label={t('settings.questionCountLabel', { defaultValue: '默认题目数量' })}
        description={t('settings.questionCountHint', { defaultValue: '每次测验的默认题数' })}
        icon={<Hash size={16} />}
      >
        <SegmentedControl
          value={String(settings.defaultQuestionCount)}
          options={countOptions}
          onChange={(value) => updateSettings({ defaultQuestionCount: Number(value) })}
          ariaLabel={t('settings.questionCountLabel', { defaultValue: '默认题目数量' })}
        />
      </SettingRow>

      <SettingRow
        label={t('sessionLimit.settingLabel', { defaultValue: '每日题量上限' })}
        description={t('sessionLimit.settingHint', { defaultValue: '达到上限后将禁止继续训练，0 = 无限' })}
        icon={<ShieldAlert size={16} />}
      >
        <SegmentedControl
          value={String(dailyQuestionLimit)}
          options={limitOptions}
          onChange={(value) => setDailyQuestionLimit(Number(value))}
          ariaLabel={t('sessionLimit.settingLabel', { defaultValue: '每日题量上限' })}
        />
      </SettingRow>

      <SettingRow
        label={t('settings.onboardingReset.title', { defaultValue: '重看新手引导' })}
        description={t('settings.onboardingReset.description', {
          defaultValue: '重新走一遍欢迎、定位测试、首次微练习与每日目标；不会清除训练记录。',
        })}
        icon={<GraduationCap size={16} />}
      >
        <Button
          variant="outline"
          size="sm"
          className="min-h-11 gap-1"
          onClick={() => setResetDialogOpen(true)}
        >
          <RotateCcw size={16} aria-hidden="true" />
          {t('settings.onboardingReset.action', { defaultValue: '重新开始引导' })}
        </Button>
      </SettingRow>

      <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <DialogContent className="border-[var(--walnut-border)] bg-[var(--surface)]">
          <DialogHeader>
            <DialogTitle className="text-[var(--ivory)]">
              {t('settings.onboardingReset.confirmTitle', { defaultValue: '重新开始新手引导？' })}
            </DialogTitle>
            <DialogDescription>
              {t('settings.onboardingReset.confirmBody', {
                defaultValue:
                  '将从欢迎步骤重新走完 5 步引导（欢迎、定位测试、首次微练习、庆祝与每日目标），最后一步会重新选择每日目标；训练记录、ELO 段位、复习队列、学院进度、牌局复盘与个人设置都会保留。',
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setResetDialogOpen(false)}>
              {t('settings.onboardingReset.cancel', { defaultValue: '取消' })}
            </Button>
            <Button
              onClick={() => {
                resetOnboarding();
                setResetDialogOpen(false);
              }}
            >
              {t('settings.onboardingReset.confirm', { defaultValue: '重新开始引导' })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SettingsSection>
  );
}
