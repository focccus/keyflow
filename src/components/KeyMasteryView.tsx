import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, RotateCcw, Target, X } from 'lucide-react';
import {
  computeKeyAccuracy,
  computeKeyAvgMs,
  computeKeyWpm,
  formatKeyLabel,
  type KeyStats,
  type KeyzenProgressState,
  type KeyzenSettings,
  type LayoutVariant,
} from '../engine/keyzen';
import {
  LAYOUT_GROUPS,
  LAYOUT_ORDER,
  LAYOUT_REGISTRY,
  getLayoutDefinition,
  getProgressionChars,
  isValidLayoutVariant,
} from '../engine/layouts';
import { KeyboardView } from './KeyboardView';
import { KeyTrendChart } from './KeyTrendChart';
import { BestWpmChart } from './BestWpmChart';
import {
  SubcategoryTrendChart,
  type MasterySubcategory,
} from './SubcategoryTrendChart';

interface KeyMasteryViewProps {
  progress: KeyzenProgressState;
  settings: KeyzenSettings;
  onJumpToLevel: (level: number) => void;
  onResetProgress: () => void;
  onChangeLayout: (variant: LayoutVariant) => void;
}

type FilterMode = 'all' | 'training' | 'mastered';
type SortField = 'order' | 'accuracy' | 'wpm' | 'streak';

export const KeyMasteryView: React.FC<KeyMasteryViewProps> = ({
  progress,
  settings,
  onJumpToLevel,
  onResetProgress,
  onChangeLayout,
}) => {
  const [selectedChar, setSelectedChar] = useState<string | null>(null);
  const [activeSubcategory, setActiveSubcategory] =
    useState<MasterySubcategory | null>(null);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [sortBy, setSortBy] = useState<SortField>('order');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setSelectedChar(null);
    setConfirmReset(false);
  }, [settings.layoutVariant]);

  const handleToggleKey = (ch: string) => {
    setSelectedChar((prev) => (prev === ch ? null : ch));
  };

  const handleSelectSubcategory = (cat: MasterySubcategory) => {
    if (activeSubcategory === cat) {
      setActiveSubcategory(null);
      return;
    }
    setActiveSubcategory(cat);
    if (cat === 'level') {
      setFilter('all');
      setSortBy('order');
    } else if (cat === 'mastered') {
      setFilter('mastered');
      setSortBy('order');
    } else if (cat === 'accuracy') {
      setFilter('all');
      setSortBy('accuracy');
    } else if (cat === 'wpm') {
      setFilter('all');
      setSortBy('wpm');
    }
  };

  const chars = useMemo(
    () => getProgressionChars(settings.layoutVariant),
    [settings.layoutVariant]
  );
  const layoutDef = useMemo(
    () => getLayoutDefinition(settings.layoutVariant),
    [settings.layoutVariant]
  );

  const selectedIndex =
    selectedChar !== null ? chars.indexOf(selectedChar) : -1;
  const selectedStats: KeyStats | null =
    selectedChar !== null
      ? progress.keyStats[selectedChar] ?? {
          char: selectedChar,
          hits: 0,
          misses: 0,
          totalLatencyMs: 0,
          latencySamples: 0,
          inARow: progress.inARow[selectedChar] ?? 0,
          bestStreak: 0,
          lastPracticedAt: null,
        }
      : null;

  const summary = useMemo(() => {
    let masteredCount = 0;
    let practicedCount = 0;
    let totalHits = 0;
    let totalMisses = 0;

    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const streak = progress.inARow[ch] ?? 0;
      const st = progress.keyStats[ch];
      if (i <= progress.level && streak >= settings.consecutiveTarget) {
        masteredCount++;
      }
      if (st && st.hits + st.misses > 0) {
        practicedCount++;
        totalHits += st.hits;
        totalMisses += st.misses;
      }
    }

    const overallAcc =
      totalHits + totalMisses > 0
        ? Math.round((totalHits / (totalHits + totalMisses)) * 100)
        : 100;

    return { masteredCount, practicedCount, overallAcc };
  }, [chars, progress, settings.consecutiveTarget]);

  const rows = useMemo(() => {
    const items = chars.split('').map((ch, index) => {
      const stats = progress.keyStats[ch] ?? {
        char: ch,
        hits: 0,
        misses: 0,
        totalLatencyMs: 0,
        latencySamples: 0,
        inARow: progress.inARow[ch] ?? 0,
        bestStreak: 0,
        lastPracticedAt: null,
      };
      const streak = progress.inARow[ch] ?? stats.inARow;
      const unlocked = index <= progress.level;
      const mastered = unlocked && streak >= settings.consecutiveTarget;
      const accuracy = computeKeyAccuracy(stats);
      const wpm = computeKeyWpm(stats);
      const avgMs = computeKeyAvgMs(stats);
      const attempts = stats.hits + stats.misses;

      return {
        ch,
        index,
        stats,
        streak,
        unlocked,
        mastered,
        accuracy,
        wpm,
        avgMs,
        attempts,
      };
    });

    const filtered = items.filter((item) => {
      if (filter === 'training') {
        return item.unlocked && (!item.mastered || item.accuracy < 92);
      }
      if (filter === 'mastered') {
        return item.mastered;
      }
      return item.unlocked || item.attempts > 0;
    });

    filtered.sort((a, b) => {
      if (sortBy === 'accuracy') return a.accuracy - b.accuracy;
      if (sortBy === 'wpm') return b.wpm - a.wpm;
      if (sortBy === 'streak') return a.streak - b.streak;
      return a.index - b.index;
    });

    return filtered;
  }, [chars, progress, settings.consecutiveTarget, filter, sortBy]);

  return (
    <div className="mx-auto w-full max-w-[920px] space-y-8">
      <div className="space-y-6">
        {/* Header & Subcategory Links */}
        <div
          data-tutorial-target="mastery-links"
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.06] pb-4"
        >
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-slate-100">
              {layoutDef.name} · Per-Key Progress &amp; Speed
            </h1>
            <nav
              aria-label="Key mastery subcategories"
              className="mt-2.5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm"
            >
              {(
                [
                  {
                    id: 'level',
                    label: `Level ${progress.level} of ${chars.length - 1}`,
                    activeClass: 'border-sky-400 text-sky-300',
                  },
                  {
                    id: 'mastered',
                    label: `${summary.masteredCount} keys mastered`,
                    activeClass: 'border-emerald-400 text-emerald-300',
                  },
                  {
                    id: 'accuracy',
                    label: `${summary.overallAcc}% lifetime accuracy`,
                    activeClass: 'border-violet-400 text-violet-300',
                  },
                  {
                    id: 'wpm',
                    label: `Best ${progress.bestSessionWpm} WPM`,
                    activeClass: 'border-amber-400 text-amber-300',
                  },
                ] as const
              ).map((cat) => {
                const isActive = activeSubcategory === cat.id;
                return (
                  <a
                    key={cat.id}
                    href={`#mastery-${cat.id}`}
                    data-testid={`subcategory-link-${cat.id}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      handleSelectSubcategory(cat.id);
                    }}
                    className={`whitespace-nowrap shrink-0 border-b-2 pb-1 font-medium font-mono-typing tabular-nums transition-colors ${
                      isActive
                        ? cat.activeClass
                        : 'border-transparent text-slate-400 hover:text-slate-100 hover:border-slate-500'
                    }`}
                  >
                    {cat.label}
                  </a>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              data-testid="layout-select"
              aria-label="Keyboard layout"
              value={settings.layoutVariant}
              onChange={(e) => {
                if (isValidLayoutVariant(e.target.value)) {
                  onChangeLayout(e.target.value);
                }
              }}
              className="rounded-md border border-white/10 bg-[#0e1015] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-white/25 focus:outline-none focus:ring-1 focus:ring-sky-400 cursor-pointer whitespace-nowrap shrink-0"
            >
              {LAYOUT_GROUPS.map((group) => (
                <optgroup key={group} label={group} className="bg-[#0e1015] text-slate-400">
                  {LAYOUT_ORDER.map((id) => LAYOUT_REGISTRY[id])
                    .filter((def) => def.group === group)
                    .map((def) => (
                      <option key={def.id} value={def.id} className="bg-[#0e1015] text-slate-100">
                        {def.shortName}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-white/25 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset Progress
              </button>
            ) : (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-rose-300">Reset all stats?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="rounded-md border border-rose-500/50 bg-rose-500/20 px-2.5 py-1 font-semibold text-rose-200 hover:bg-rose-500/30 transition-colors cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-md border border-white/10 px-2.5 py-1 text-slate-300 hover:border-white/25 hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Selected Subcategory Panel (shown only on subcategory click) */}
        {activeSubcategory === 'wpm' ? (
          <BestWpmChart
            progress={progress}
            settings={settings}
            onClose={() => setActiveSubcategory(null)}
          />
        ) : activeSubcategory !== null ? (
          <SubcategoryTrendChart
            subcategory={activeSubcategory}
            progress={progress}
            settings={settings}
            onClose={() => setActiveSubcategory(null)}
          />
        ) : null}

        {/* Heatmap Keyboard */}
        <div data-tutorial-target="mastery-heatmap" className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>Click any key below to inspect its streak, accuracy, and typing speed</span>
            <div className="flex items-center gap-4">
              <span className="text-emerald-300">Green: Mastered (&ge;94%)</span>
              <span className="text-amber-300">Amber: Building Streak</span>
              <span className="text-rose-300">Rose: Needs Focus (&lt;85%)</span>
            </div>
          </div>
          <KeyboardView
            variant={settings.layoutVariant}
            showHands={false}
            heatmapMode={true}
            progress={progress}
            settings={settings}
            selectedInspectChar={selectedChar}
            onSelectKey={handleToggleKey}
          />
        </div>
      </div>

      {/* Selected Key Inspector (only shown when user selects a key) */}
      {selectedChar !== null && selectedStats !== null && (
        <div
          data-testid="selected-key-inspector"
          className="border-y border-white/[0.07] py-6"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-md border border-amber-400/40 font-mono-typing text-lg font-bold text-amber-300 shrink-0">
                {selectedChar === ' ' ? '⎵' : selectedChar}
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">
                  Key &ldquo;{formatKeyLabel(selectedChar)}&rdquo;
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {selectedIndex >= 0 ? `Unlock order #${selectedIndex}` : 'Keyboard key'} ·{' '}
                  {selectedIndex <= progress.level
                    ? (progress.inARow[selectedChar] ?? 0) >= settings.consecutiveTarget
                      ? 'Mastered'
                      : 'Currently Training'
                    : 'Locked'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-500">Streak</div>
                <div className="mt-0.5 text-base font-semibold text-white font-mono-typing tabular-nums">
                  {progress.inARow[selectedChar] ?? 0}/{settings.consecutiveTarget}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-500">Key Speed</div>
                <div className="mt-0.5 text-base font-semibold text-sky-300 font-mono-typing tabular-nums">
                  {computeKeyWpm(selectedStats)} WPM
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-500">Error Rate</div>
                <div className="mt-0.5 text-base font-semibold text-rose-300 font-mono-typing tabular-nums">
                  {selectedStats.hits + selectedStats.misses > 0
                    ? `${100 - computeKeyAccuracy(selectedStats)}%`
                    : '0%'}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-500">Hits / Misses</div>
                <div className="mt-0.5 text-base font-semibold text-slate-200 font-mono-typing tabular-nums">
                  {selectedStats.hits} / {selectedStats.misses}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {selectedIndex >= 1 && (
                <button
                  type="button"
                  onClick={() => onJumpToLevel(selectedIndex)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Target className="w-3.5 h-3.5" aria-hidden="true" />
                  Drill Level {selectedIndex}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedChar(null)}
                aria-label="Close key inspector"
                className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-white/25 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                Close
              </button>
            </div>
          </div>

          <KeyTrendChart
            char={selectedChar}
            stats={selectedStats}
            targetWpm={settings.targetWpm}
          />
        </div>
      )}

      {/* Flat Per-Key Table */}
      <div data-tutorial-target="mastery-table" className="pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
          <div className="inline-flex items-center gap-0.5 rounded-md border border-white/10 p-0.5 text-xs">
            {(['all', 'training', 'mastered'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded px-2.5 py-1 transition-colors whitespace-nowrap cursor-pointer ${
                  filter === tab
                    ? 'bg-white/10 text-white font-medium'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {tab === 'all' ? 'Unlocked Keys' : tab === 'training' ? 'Needs Practice' : 'Mastered'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <label htmlFor="sort-keys" className="text-slate-400">
              Sort
            </label>
            <select
              id="sort-keys"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              className="rounded-md border border-white/10 bg-[#0e1015] px-2.5 py-1 text-xs text-slate-200 hover:border-white/25 focus:outline-none focus:ring-1 focus:ring-sky-400 cursor-pointer"
            >
              <option value="order" className="bg-[#0e1015]">Unlock Order</option>
              <option value="accuracy" className="bg-[#0e1015]">Lowest Accuracy</option>
              <option value="wpm" className="bg-[#0e1015]">Fastest WPM</option>
              <option value="streak" className="bg-[#0e1015]">Lowest Streak</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-3 pr-4 font-medium">Key</th>
                <th className="py-3 px-4 font-medium">Level</th>
                <th className="py-3 px-4 font-medium">Streak</th>
                <th className="py-3 px-4 font-medium">Accuracy</th>
                <th className="py-3 px-4 font-medium">Key WPM</th>
                <th className="py-3 px-4 font-medium">Avg Latency</th>
                <th className="py-3 px-4 font-medium">Attempts</th>
                <th className="py-3 pl-4 font-medium">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04] font-mono-typing tabular-nums text-xs">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center font-sans text-sm text-slate-500">
                    No keys match this filter yet. Keep practicing on the trainer stage.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr
                    key={r.ch}
                    onClick={() => handleToggleKey(r.ch)}
                    className={`cursor-pointer transition-colors hover:bg-white/[0.03] ${
                      selectedChar === r.ch ? 'bg-sky-500/[0.07]' : ''
                    }`}
                  >
                    <td className="py-2.5 pr-4 font-semibold text-sm text-amber-300">
                      {r.ch === ' ' ? 'Space' : r.ch}
                    </td>
                    <td className="py-2.5 px-4 text-slate-400">#{r.index}</td>
                    <td className="py-2.5 px-4 text-slate-200">
                      {r.streak}/{settings.consecutiveTarget}
                    </td>
                    <td
                      className={`py-2.5 px-4 font-semibold ${
                        r.accuracy >= 94
                          ? 'text-emerald-300'
                          : r.accuracy >= 85
                          ? 'text-amber-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {r.accuracy}%
                    </td>
                    <td className="py-2.5 px-4 text-sky-300">
                      {r.wpm > 0 ? `${r.wpm} WPM` : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-slate-400">
                      {r.avgMs > 0 ? `${r.avgMs} ms` : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-slate-400">{r.attempts}</td>
                    <td className="py-2.5 pl-4 font-sans">
                      <span
                        className={
                          r.mastered
                            ? 'text-emerald-400'
                            : r.unlocked
                            ? 'text-amber-300'
                            : 'text-slate-600'
                        }
                      >
                        {r.mastered ? 'Mastered' : r.unlocked ? 'Training' : 'Locked'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
