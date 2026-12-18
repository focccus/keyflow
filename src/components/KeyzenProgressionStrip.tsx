import React from 'react';
import type { KeyzenProgressState, KeyzenSettings } from '../engine/keyzen';
import { getLayoutDefinition, getProgressionChars } from '../engine/layouts';

interface KeyzenProgressionStripProps {
  progress: KeyzenProgressState;
  settings: KeyzenSettings;
  onSelectLevel: (level: number) => void;
}

export const KeyzenProgressionStrip: React.FC<KeyzenProgressionStripProps> = ({
  progress,
  settings,
  onSelectLevel,
}) => {
  const chars = getProgressionChars(settings.layoutVariant);
  const layoutDef = getLayoutDefinition(settings.layoutVariant);
  const activeTrainingChars = new Set<string>();
  for (let i = 0; i <= progress.level && i < chars.length; i++) {
    const ch = chars[i];
    if ((progress.inARow[ch] ?? 0) < settings.consecutiveTarget) {
      activeTrainingChars.add(ch);
    }
  }

  return (
    <div
      data-tutorial-target="progression-strip"
      className="mx-auto w-full max-w-[920px] border-t border-white/[0.06] pt-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <span className="text-xs text-slate-400">
          {layoutDef.shortName} Progression · Level {progress.level}/{chars.length - 1}
        </span>
        <span className="text-xs text-slate-600">
          Click any key to jump level · Goal {settings.consecutiveTarget}
        </span>
      </div>

      <div
        className="flex flex-wrap gap-0.5 font-mono-typing text-xs leading-none"
        role="group"
        aria-label="Character progression levels"
      >
        {chars.split('').map((ch, idx) => {
          const isUnlocked = idx <= progress.level;
          const isTraining = isUnlocked && activeTrainingChars.has(ch);
          const streak = progress.inARow[ch] ?? 0;

          let colorClass = 'text-slate-600 hover:text-slate-300';
          if (isTraining) {
            colorClass = 'text-amber-300 font-semibold underline underline-offset-4';
          } else if (isUnlocked) {
            colorClass = 'text-emerald-400/80 hover:text-emerald-300';
          }

          const displayChar = ch === ' ' ? '⎵' : ch;
          const label = ch === ' ' ? 'Space' : ch;

          return (
            <button
              key={`${idx}-${ch}`}
              type="button"
              disabled={idx === 0}
              onClick={() => onSelectLevel(Math.max(1, idx))}
              title={
                idx === 0
                  ? 'Space (always unlocked)'
                  : `Level ${idx}: "${label}" · Streak ${streak}/${settings.consecutiveTarget}`
              }
              aria-label={`Set level ${idx} (${label})`}
              className={`inline-flex h-6 min-w-[20px] items-center justify-center rounded px-1 transition-colors ${
                idx === 0 ? 'cursor-default' : 'cursor-pointer'
              } ${colorClass}`}
            >
              {displayChar}
            </button>
          );
        })}
      </div>
    </div>
  );
};
