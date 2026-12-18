import React, { useMemo } from 'react';
import { X } from 'lucide-react';
import {
  buildAggregateKeyStats,
  computeKeyAccuracy,
  computeKeyWpm,
  getSubcategoryChars,
  type KeyzenProgressState,
  type KeyzenSettings,
  type MasterySubcategory,
} from '../engine/keyzen';
import { KeyTrendChart } from './KeyTrendChart';

export type { MasterySubcategory };

interface SubcategoryTrendChartProps {
  subcategory: MasterySubcategory;
  progress: KeyzenProgressState;
  settings: KeyzenSettings;
  onClose: () => void;
}

export const SubcategoryTrendChart: React.FC<SubcategoryTrendChartProps> = ({
  subcategory,
  progress,
  settings,
  onClose,
}) => {
  const chars = useMemo(
    () =>
      getSubcategoryChars(
        progress,
        subcategory,
        settings.consecutiveTarget,
        settings.layoutVariant
      ),
    [progress, subcategory, settings.consecutiveTarget, settings.layoutVariant]
  );

  const aggStats = useMemo(
    () => buildAggregateKeyStats(progress, chars),
    [progress, chars]
  );

  const avgWpm = computeKeyWpm(aggStats);
  const attempts = aggStats.hits + aggStats.misses;
  const errorRate = attempts > 0 ? 100 - computeKeyAccuracy(aggStats) : 0;

  const meta = useMemo(() => {
    switch (subcategory) {
      case 'level':
        return {
          title: `Level ${progress.level} Keys — Average Speed & Error Rate`,
          chartTitle: `Average Speed & Error Rate Across Level 0–${progress.level} Keys`,
          emptyMsg:
            chars.length === 0
              ? 'No keys in this level yet.'
              : 'No keystrokes recorded for keys in this level yet. Type on the Trainer to populate the smooth speed and error rate timeline.',
        };
      case 'mastered':
        return {
          title: `Mastered Keys — Average Speed & Error Rate`,
          chartTitle: `Average Speed & Error Rate Across All Mastered Keys`,
          emptyMsg:
            chars.length === 0
              ? `No keys are mastered yet. Reach a ${settings.consecutiveTarget}-hit streak on an unlocked key to include it here.`
              : 'No keystrokes recorded for mastered keys yet. New keystrokes will populate the smooth speed and error rate timeline.',
        };
      case 'accuracy':
        return {
          title: `All Practiced Keys — Accuracy & Error Rate Focus`,
          chartTitle: `Average Speed & Error Rate Across All Unlocked & Practiced Keys`,
          emptyMsg:
            'No keystrokes recorded yet. Type on the Trainer to track average speed and error rate across all keys.',
        };
      case 'wpm':
        return {
          title: `All Practiced Keys — Speed (WPM) Focus`,
          chartTitle: `Average Speed & Error Rate Across All Unlocked & Practiced Keys`,
          emptyMsg:
            'No keystrokes recorded yet. Type on the Trainer to track average typing speed and error rate across all keys.',
        };
    }
  }, [subcategory, progress.level, chars.length, settings.consecutiveTarget]);

  const previewKeys = useMemo(() => {
    const formatted = chars.map((ch) => (ch === ' ' ? '⎵' : ch));
    if (formatted.length <= 18) return formatted.join(' ');
    return `${formatted.slice(0, 18).join(' ')} +${formatted.length - 18} more`;
  }, [chars]);

  return (
    <div
      data-testid="subcategory-trend-chart"
      data-subcategory={subcategory}
      className="border-y border-white/[0.07] py-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-white">{meta.title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close subcategory details"
              className="lg:hidden p-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-400 font-mono-typing">
            {chars.length} {chars.length === 1 ? 'key' : 'keys'} included
            {chars.length > 0 ? `: ${previewKeys}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 shrink-0">
          <div className="grid grid-cols-3 gap-5">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Avg Speed
              </div>
              <div
                data-testid="subcategory-avg-wpm"
                className="mt-0.5 text-base font-bold text-sky-300 font-mono-typing tabular-nums"
              >
                {avgWpm} WPM
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Avg Error Rate
              </div>
              <div
                data-testid="subcategory-avg-error"
                className="mt-0.5 text-base font-bold text-rose-300 font-mono-typing tabular-nums"
              >
                {errorRate}%
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Hits / Misses
              </div>
              <div className="mt-0.5 text-base font-bold text-slate-200 font-mono-typing tabular-nums">
                {aggStats.hits} / {aggStats.misses}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close subcategory details"
            className="hidden lg:inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-white/25 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            Close
          </button>
        </div>
      </div>

      <KeyTrendChart
        key={`subcat-${subcategory}`}
        char="*"
        stats={aggStats}
        targetWpm={settings.targetWpm}
        title={meta.chartTitle}
        emptyMessage={meta.emptyMsg}
        ariaLabel={`${meta.title} over total keys typed`}
        gradientSuffix={`subcat-${subcategory}`}
      />
    </div>
  );
};
