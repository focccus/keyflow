import React from 'react';
import { RotateCcw } from 'lucide-react';
import type { KeyHitOutcome, KeyzenSettings } from '../engine/keyzen';
import { getLayoutDefinition } from '../engine/layouts';

export interface CharEvaluation {
  status: 'pending' | KeyHitOutcome;
  typed?: string;
}

export interface PreviousTypedLine {
  expected: string;
  evaluations: CharEvaluation[];
}

interface TypingStageProps {
  lines: string[];
  previousLine: PreviousTypedLine | null;
  cursorPos: number;
  evaluations: CharEvaluation[];
  wpm: number;
  accuracy: number;
  errors: number;
  timeLeft: number | null;
  progressPercent: number;
  isFinished: boolean;
  isFocused: boolean;
  isActiveTyping: boolean;
  level: number;
  trainingChars: string[];
  levelUpBanner: string | null;
  settings: KeyzenSettings;
  weakestCharInRound: string | null;
  onFocusRequest: () => void;
  onRestartRound: () => void;
  onPracticeWeakest?: () => void;
  onOpenSettings?: () => void;
}

export const TypingStage: React.FC<TypingStageProps> = ({
  lines,
  previousLine,
  cursorPos,
  evaluations,
  wpm,
  accuracy,
  errors,
  timeLeft,
  progressPercent,
  isFinished,
  isFocused,
  isActiveTyping,
  level,
  trainingChars,
  levelUpBanner,
  settings,
  weakestCharInRound,
  onFocusRequest,
  onRestartRound,
  onPracticeWeakest,
  onOpenSettings,
}) => {
  const activeLine = lines[0] ?? '';
  const nextLine = lines[1] ?? '';

  const clampedProgress = Math.max(0, Math.min(100, progressPercent));

  return (
    <div
      data-tutorial-target="typing-stage"
      onClick={onFocusRequest}
      className="relative mx-auto w-full max-w-[920px] cursor-text select-none"
    >
      {/* Flat compact metrics + level row */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 pb-3">
        <div className="flex flex-wrap items-baseline gap-5 sm:gap-7 font-mono-typing tabular-nums">
          <div className="flex items-baseline gap-1.5">
            <span
              data-testid="hud-wpm"
              className="text-xl sm:text-2xl font-semibold text-slate-100 leading-none"
            >
              {wpm}
            </span>
            <span className="text-[11px] uppercase tracking-wider text-slate-500">wpm</span>
          </div>

          <div className="flex items-baseline gap-1.5">
            <span
              data-testid="hud-accuracy"
              className={`text-xl sm:text-2xl font-semibold leading-none ${
                accuracy >= 95
                  ? 'text-slate-100'
                  : accuracy >= 85
                  ? 'text-amber-300'
                  : 'text-rose-400'
              }`}
            >
              {accuracy}%
            </span>
            <span className="text-[11px] uppercase tracking-wider text-slate-500">acc</span>
          </div>

          <div className="flex items-baseline gap-1.5">
            <span
              data-testid="hud-errors"
              className={`text-xl sm:text-2xl font-semibold leading-none ${
                errors > 0 ? 'text-amber-300' : 'text-slate-100'
              }`}
            >
              {errors}
            </span>
            <span className="text-[11px] uppercase tracking-wider text-slate-500">err</span>
          </div>

          <div className="flex items-baseline gap-1.5">
            <span
              data-testid="hud-time"
              className="text-xl sm:text-2xl font-semibold text-sky-400 leading-none"
            >
              {timeLeft !== null ? `${timeLeft}s` : `Lv ${level}`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500">
          {levelUpBanner ? (
            <button
              type="button"
              data-testid="stage-level-settings-btn"
              onClick={(e) => {
                e.stopPropagation();
                onOpenSettings?.();
              }}
              title="Open Settings to change layout and progression"
              aria-label={`${levelUpBanner}. Open Settings to change layout and progression`}
              className="text-emerald-400 font-medium hover:underline underline-offset-4 decoration-emerald-400/40 transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400"
            >
              {levelUpBanner}
            </button>
          ) : settings.mode === 'speedtest' ? (
            <button
              type="button"
              data-testid="stage-level-settings-btn"
              onClick={(e) => {
                e.stopPropagation();
                onOpenSettings?.();
              }}
              title="Open Settings to change layout and progression"
              aria-label={`${getLayoutDefinition(settings.layoutVariant).shortName}, Speed Test. Open Settings to change layout and progression`}
              className="text-slate-500 hover:text-slate-200 hover:underline underline-offset-4 decoration-white/25 transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400"
            >
              {getLayoutDefinition(settings.layoutVariant).shortName} · Speed Test
            </button>
          ) : (
            <button
              type="button"
              data-testid="stage-level-settings-btn"
              onClick={(e) => {
                e.stopPropagation();
                onOpenSettings?.();
              }}
              title="Open Settings to change layout and progression"
              aria-label={`${getLayoutDefinition(settings.layoutVariant).shortName}, Level ${level}. Open Settings to change layout and progression`}
              className="text-slate-500 hover:text-slate-200 hover:underline underline-offset-4 decoration-white/25 transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400"
            >
              {getLayoutDefinition(settings.layoutVariant).shortName} · Level {level} · Drilling{' '}
              <strong className="text-amber-300 font-mono-typing font-semibold">
                {trainingChars.length > 0
                  ? trainingChars.map((c) => (c === ' ' ? '⎵' : c)).join(' ')
                  : 'Mastered'}
              </strong>
            </button>
          )}
        </div>
      </div>

      {/* Subtle hairline progress bar */}
      <div className="h-[2px] w-full overflow-hidden bg-white/[0.06]">
        <div
          className="h-full bg-sky-400/80 transition-transform duration-200 origin-left"
          style={{ transform: `scaleX(${clampedProgress / 100})` }}
        />
      </div>

      {/* Open Typing Viewport or Finished Summary */}
      {isFinished ? (
        <div className="py-12 text-center">
          <h2 className="text-lg font-semibold text-white">Round Complete</h2>
          <p className="mt-1.5 text-sm text-slate-400">
            {wpm} WPM · {accuracy}% accuracy · {errors} {errors === 1 ? 'error' : 'errors'}
            {weakestCharInRound
              ? ` · Needs focus: "${weakestCharInRound === ' ' ? 'Space' : weakestCharInRound}"`
              : ''}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRestartRound();
              }}
              className="inline-flex items-center gap-2 rounded-md bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Start Next Round
            </button>
            {weakestCharInRound && onPracticeWeakest && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPracticeWeakest();
                }}
                className="inline-flex items-center gap-2 rounded-md border border-white/15 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-white/30 hover:text-white transition-colors cursor-pointer"
              >
                Drill &ldquo;{weakestCharInRound === ' ' ? 'Space' : weakestCharInRound}&rdquo;
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="py-6 sm:py-8">
          {/* 3-row centered Zen stream: Previous Inputs (Top) -> Active Zen Line (Middle) -> Upcoming Line (Bottom) */}
          <div
            data-testid="typing-stream"
            className="font-mono-typing text-[13px] sm:text-lg md:text-[22px] leading-[1.85] tracking-[0.02em] overflow-hidden"
          >
            {/* Row 1 (Above): Previous Inputs */}
            <div
              data-testid="previous-typing-line"
              aria-label="Previous typed line"
              className="whitespace-pre text-center min-h-[32px] sm:min-h-[40px]"
            >
              {previousLine ? (
                previousLine.expected.split('').map((expectedCh, idx) => {
                  const ev = previousLine.evaluations[idx];
                  const typedCh = ev?.typed ?? expectedCh;
                  const displayChar =
                    ev?.status === 'error' && typedCh === ' ' ? '␣' : typedCh;

                  let prevClass = 'text-emerald-400/50';
                  if (ev?.status === 'slow') {
                    prevClass = 'text-amber-300/60';
                  } else if (ev?.status === 'error') {
                    prevClass =
                      'text-rose-400/85 underline decoration-rose-400/70 decoration-1 underline-offset-4';
                  }

                  return (
                    <span key={idx} className={prevClass}>
                      {displayChar}
                    </span>
                  );
                })
              ) : (
                <span className="opacity-0" aria-hidden="true">
                  {'\u00A0'}
                </span>
              )}
            </div>

            {/* Row 2 (Middle): Active Zen Line */}
            <div
              data-testid="active-typing-line"
              aria-label="Active typing line"
              className="whitespace-pre text-center min-h-[36px] sm:min-h-[42px]"
            >
              {activeLine.split('').map((ch, idx) => {
                const evalState = evaluations[idx]?.status ?? 'pending';
                const isCurrent = idx === cursorPos;
                const displayChar = ch === ' ' && isCurrent ? '␣' : ch;

                let charClass = 'text-slate-100';
                if (evalState === 'correct') {
                  charClass = 'text-emerald-400/90';
                } else if (evalState === 'slow') {
                  charClass = 'text-amber-300/95';
                } else if (evalState === 'error') {
                  charClass =
                    'text-rose-400 underline decoration-rose-400/85 decoration-2 underline-offset-4';
                }

                return (
                  <span
                    key={idx}
                    className={`relative inline-block transition-colors duration-75 ${charClass} ${
                      isCurrent ? 'text-amber-300 font-semibold' : ''
                    }`}
                  >
                    {isCurrent && (
                      <span
                        aria-hidden="true"
                        className="animate-caret absolute left-0 top-[4px] bottom-[4px] w-[2px] bg-sky-400"
                      />
                    )}
                    {displayChar}
                  </span>
                );
              })}
            </div>

            {/* Row 3 (Below): Upcoming Line */}
            <div
              data-testid="next-typing-line"
              aria-label="Upcoming typing line"
              className="whitespace-pre text-center text-slate-600 min-h-[32px] sm:min-h-[40px]"
            >
              {nextLine}
            </div>
          </div>

          <div className="mt-2 h-4 text-center text-[11px] text-slate-600">
            {!isActiveTyping
              ? isFocused
                ? 'Type the highlighted key to start'
                : 'Click anywhere to focus'
              : ''}
          </div>
        </div>
      )}
    </div>
  );
};
