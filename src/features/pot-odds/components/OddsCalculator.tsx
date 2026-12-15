import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import { usePotOddsStore } from '../store';
import { useOddsCalculation } from '../hooks/useOddsCalculation';
import { PotSizeInput } from './PotSizeInput';
import { OddsDisplay } from './OddsDisplay';
import type { GameVariant } from '@/shared/types/poker';
import { Slider } from '@/shared/components/ui/slider';

// label 存 i18n key，渲染时经 t() 解析（potOdds.calculator.*）
const VARIANT_OPTIONS: { value: GameVariant; label: string }[] = [
  { value: 'standard', label: 'potOdds.calculator.standard' },
  { value: 'short-deck', label: 'potOdds.calculator.shortDeck' },
];

export function OddsCalculator() {
  const { t } = useTranslation();
  const [showImplied, setShowImplied] = useState(false);

  const { potSize, betSize, outs, street, impliedOddsGain, gameVariant } = usePotOddsStore((s) => s.oddsState);
  const setPotSize = usePotOddsStore((s) => s.setPotSize);
  const setBetSize = usePotOddsStore((s) => s.setBetSize);
  const setOuts = usePotOddsStore((s) => s.setOuts);
  const setStreet = usePotOddsStore((s) => s.setStreet);
  const setImpliedOddsGain = usePotOddsStore((s) => s.setImpliedOddsGain);
  const setGameVariant = usePotOddsStore((s) => s.setGameVariant);
  const resetOdds = usePotOddsStore((s) => s.resetOdds);

  const result = useOddsCalculation();

  const betQuickButtons = [
    { label: '1/2 Pot', value: Math.round(potSize * 0.5) },
    { label: '3/4 Pot', value: Math.round(potSize * 0.75) },
    { label: 'Pot', value: potSize },
    { label: '2x Pot', value: potSize * 2 },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Input section */}
      <Card className="bg-[var(--surface)] border-[var(--walnut-border)]">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-base">{t('potOdds.calculator.paramsTitle')}</CardTitle>
          <Button variant="ghost" size="icon" onClick={resetOdds} aria-label={t('common.ui.reset')} className="h-11 w-11 text-[var(--ivory-dim)]">
            <RotateCcw className="w-4 h-4" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-5 pt-0">
          {/* 游戏变体切换 */}
          <div className="space-y-2">
            <label className="text-sm text-[var(--ivory-muted)]">{t('potOdds.calculator.variantLabel')}</label>
            <div className="flex gap-2">
              {VARIANT_OPTIONS.map((v) => (
                <Button variant="bare"
                  key={v.value}
                  onClick={() => setGameVariant(v.value)}
                  aria-pressed={gameVariant === v.value}
                  className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors border max-md:min-h-11 ${
                    gameVariant === v.value
                      ? v.value === 'short-deck'
                        ? 'bg-[var(--sage)]/20 border-[var(--sage)] text-[var(--sage-text)]'
                        : 'bg-[var(--brass-fill)] text-[var(--brass-fill-ink)]'
                      : 'bg-[var(--walnut-raised)]/60 border-transparent text-[var(--ivory-dim)] hover:bg-[var(--brass)]/15'
                  }`}
                >
                  {t(v.label)}
                </Button>
              ))}
            </div>
            {gameVariant === 'short-deck' && (
              <p className="text-xs text-[var(--sage-text)] bg-[var(--sage)]/10 rounded-md px-3 py-1.5">
                {t('potOdds.calculator.shortDeckHint')}
              </p>
            )}
          </div>

          <PotSizeInput
            label={t('potOdds.potSize')}
            value={potSize}
            onChange={setPotSize}
            min={1}
            max={10000}
            step={5}
            prefix="$"
          />

          <PotSizeInput
            label={t('potOdds.calculator.opponentBet')}
            value={betSize}
            onChange={setBetSize}
            min={1}
            max={10000}
            step={5}
            prefix="$"
            quickButtons={betQuickButtons}
          />

          {/* Outs selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="odds-outs-slider" className="text-sm text-[var(--ivory-muted)]">{t('potOdds.outs')}</label>
              <span className="text-lg font-bold font-numeric text-[var(--brass-text)]">{outs}</span>
            </div>
            <Slider
              id="odds-outs-slider"
              min={0}
              max={20}
              step={0.5}
              value={outs}
              onChange={(e) => setOuts(parseFloat(e.target.value))}
              className="w-full h-2 rounded-full appearance-none cursor-pointer bg-[var(--walnut-border)] accent-[var(--brass)]"
            />
            <div className="flex justify-between text-xs text-[var(--ivory-dim)] font-numeric">
              <span>0</span>
              <span>5</span>
              <span>10</span>
              <span>15</span>
              <span>20</span>
            </div>
          </div>

          {/* Street toggle */}
          <div className="space-y-2">
            <label className="text-sm text-[var(--ivory-muted)]">{t('potOdds.calculator.currentStreet')}</label>
            <div className="flex gap-2">
              {(['flop', 'turn'] as const).map((s) => (
                <Button variant="bare"
                  key={s}
                  onClick={() => setStreet(s)}
                  aria-pressed={street === s}
                  className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors max-md:min-h-11 ${
                    street === s
                      ? 'bg-[var(--brass-fill)] text-[var(--brass-fill-ink)]'
                      : 'bg-[var(--walnut-raised)]/60 text-[var(--ivory-dim)] hover:bg-[var(--brass)]/15'
                  }`}
                >
                  {s === 'flop' ? t('potOdds.calculator.streetFlop') : t('potOdds.calculator.streetTurn')}
                </Button>
              ))}
            </div>
            <p className="text-xs text-[var(--ivory-dim)]">
              {street === 'flop' ? t('potOdds.calculator.ruleFourHint') : t('potOdds.calculator.ruleTwoHint')}
            </p>
          </div>

          {/* Implied odds (collapsible) */}
          <div className="border-t border-[var(--walnut-border)] pt-3">
            <Button variant="bare"
              onClick={() => setShowImplied(!showImplied)}
              className="flex items-center gap-1 max-md:min-h-11 text-sm text-[var(--ivory-dim)] hover:text-[var(--ivory-muted)] transition-colors"
            >
              {showImplied ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              {t('potOdds.calculator.impliedOdds')}
            </Button>
            {showImplied && (
              <div className="mt-3">
                <PotSizeInput
                  label={t('potOdds.calculator.expectedExtra')}
                  value={impliedOddsGain}
                  onChange={setImpliedOddsGain}
                  min={0}
                  max={10000}
                  step={10}
                  prefix="$"
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Results section */}
      <OddsDisplay
        potOdds={result.potOdds}
        requiredEquity={result.requiredEquity}
        estimatedEquity={result.estimatedEquity}
        isProfitable={result.isProfitable}
        ev={result.ev}
      />
    </div>
  );
}
