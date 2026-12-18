import React from 'react';
import {
  getKeyboardRows,
  resolveTargetKeys,
  type KeyDefinition,
} from '../engine/keyboardLayout';
import {
  computeKeyAccuracy,
  computeKeyWpm,
  type KeyzenProgressState,
  type KeyzenSettings,
  type LayoutVariant,
} from '../engine/keyzen';
import { AnimatedHands } from './AnimatedHands';

interface KeyboardViewProps {
  variant: LayoutVariant;
  targetChar?: string;
  lastPressedChar?: string | null;
  lastOutcome?: 'correct' | 'slow' | 'error' | null;
  showHands: boolean;
  heatmapMode?: boolean;
  progress?: KeyzenProgressState;
  settings?: KeyzenSettings;
  selectedInspectChar?: string | null;
  onSelectKey?: (char: string) => void;
}

const FINGER_TINT_CLASSES: Record<string, string> = {
  LP: 'bg-rose-500/[0.045] border-rose-400/[0.11] text-slate-300',
  LR: 'bg-orange-500/[0.045] border-orange-400/[0.11] text-slate-300',
  LM: 'bg-amber-500/[0.045] border-amber-400/[0.11] text-slate-300',
  LI: 'bg-emerald-500/[0.045] border-emerald-400/[0.11] text-slate-300',
  LT: 'bg-sky-500/[0.04] border-sky-400/[0.10] text-slate-300',
  RT: 'bg-sky-500/[0.04] border-sky-400/[0.10] text-slate-300',
  RI: 'bg-blue-500/[0.05] border-blue-400/[0.12] text-slate-300',
  RM: 'bg-violet-500/[0.05] border-violet-400/[0.12] text-slate-300',
  RR: 'bg-fuchsia-500/[0.045] border-fuchsia-400/[0.11] text-slate-300',
  RP: 'bg-pink-500/[0.045] border-pink-400/[0.11] text-slate-300',
};

const FINGER_TINT_MODIFIER_CLASSES: Record<string, string> = {
  LP: 'bg-rose-500/[0.02] border-rose-400/[0.07] text-slate-500',
  LT: 'bg-sky-500/[0.02] border-sky-400/[0.07] text-slate-500',
  RT: 'bg-sky-500/[0.02] border-sky-400/[0.07] text-slate-500',
  RP: 'bg-pink-500/[0.02] border-pink-400/[0.07] text-slate-500',
};

const FLAT_KEY_DEFAULT =
  'bg-[#161922] border-white/[0.08] text-slate-300';
const FLAT_KEY_MODIFIER =
  'bg-[#12151d] border-white/[0.06] text-slate-500';

const SPAN_CLASS: Record<number, string> = {
  4: 'col-span-4',
  5: 'col-span-5',
  6: 'col-span-6',
  7: 'col-span-7',
  8: 'col-span-8',
  9: 'col-span-9',
  11: 'col-span-11',
  30: 'col-span-30',
};

function getKeyHeatmapClasses(
  k: KeyDefinition,
  progress?: KeyzenProgressState,
  settings?: KeyzenSettings
): string | null {
  if (!progress || !settings || k.isModifier) return null;
  const char = k.primary === ' ' ? ' ' : k.primary.toLowerCase();
  const stats = progress.keyStats[char];
  if (!stats || (stats.hits === 0 && stats.misses === 0)) {
    return 'bg-[#151821] border-white/[0.06] text-slate-500';
  }
  const acc = computeKeyAccuracy(stats);
  const mastered = (progress.inARow[char] ?? 0) >= settings.consecutiveTarget;

  if (acc < 85) {
    return 'bg-rose-500/15 border-rose-400/40 text-rose-200';
  }
  if (mastered && acc >= 94) {
    return 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200';
  }
  return 'bg-amber-500/15 border-amber-400/35 text-amber-200';
}

export const KeyboardView: React.FC<KeyboardViewProps> = ({
  variant,
  targetChar,
  lastPressedChar,
  lastOutcome,
  showHands,
  heatmapMode = false,
  progress,
  settings,
  selectedInspectChar,
  onSelectKey,
}) => {
  const rows = getKeyboardRows(variant);
  const resolution = resolveTargetKeys(targetChar, variant);
  const pressedResolution = lastPressedChar
    ? resolveTargetKeys(lastPressedChar, variant)
    : null;

  const isErrorFlash = lastOutcome === 'error';

  return (
    <div
      data-testid="onscreen-keyboard"
      className="relative mx-auto w-full max-w-[920px] select-none"
    >
      <div className="relative flex flex-col gap-1.5">
        {rows.map((row, rowIdx) => (
          <div
            key={rowIdx}
            className="grid grid-cols-[repeat(60,minmax(0,1fr))] gap-1 sm:gap-1.5"
          >
            {rowIdx === 4 && <div className="col-span-3" aria-hidden="true" />}

            {row.map((k) => {
              const spanUnits = Math.round(k.widthU * 4);
              const spanCls = SPAN_CLASS[spanUnits] ?? 'col-span-4';

              const isTargetPrimary = resolution.primaryKey?.id === k.id;
              const isTargetShift = resolution.shiftKey?.id === k.id;
              const isTargetAltGr = resolution.altGrKey?.id === k.id;
              const isTargetChord = isTargetPrimary || isTargetShift || isTargetAltGr;
              const isPressed = pressedResolution?.primaryKey?.id === k.id;

              const inspectCharLower = k.primary === ' ' ? ' ' : k.primary.toLowerCase();
              const isSelectedInspect =
                heatmapMode && selectedInspectChar === inspectCharLower;

              const heatmapClasses = heatmapMode
                ? getKeyHeatmapClasses(k, progress, settings)
                : null;

              const trainerTintClasses = k.isModifier
                ? FINGER_TINT_MODIFIER_CLASSES[k.finger] ?? FLAT_KEY_MODIFIER
                : FINGER_TINT_CLASSES[k.finger] ?? FLAT_KEY_DEFAULT;

              let keyStateClasses = heatmapClasses ?? trainerTintClasses;
              if (!heatmapMode && isTargetChord) {
                keyStateClasses = 'bg-amber-400 border-amber-300 text-slate-950';
              }
              if (!heatmapMode && isPressed && isErrorFlash) {
                keyStateClasses = 'bg-rose-500 border-rose-400 text-white animate-error-shake';
              } else if (!heatmapMode && isPressed && lastOutcome !== 'error') {
                keyStateClasses = `${keyStateClasses} animate-key-pop bg-white/15`;
              }

              if (isSelectedInspect) {
                keyStateClasses = `${keyStateClasses} ring-2 ring-sky-400 ring-offset-1 ring-offset-[#0e1015]`;
              }

              const keyStats =
                heatmapMode && progress && !k.isModifier
                  ? progress.keyStats[inspectCharLower]
                  : undefined;
              const keyWpm = keyStats ? computeKeyWpm(keyStats) : 0;

              const content = (
                <>
                  {k.shift && (
                    <span className="text-[9px] sm:text-[10px] leading-none opacity-65">
                      {k.shift}
                    </span>
                  )}
                  <span
                    className={
                      k.isModifier
                        ? 'text-[8px] sm:text-[11px] font-medium tracking-tight truncate px-0.5'
                        : 'text-[11px] sm:text-sm font-medium leading-none'
                    }
                  >
                    {k.primary === 'Backspace' ? (
                      <>
                        <span className="sm:hidden">Bksp</span>
                        <span className="hidden sm:inline">Backspace</span>
                      </>
                    ) : k.primary === ' ' ? (
                      heatmapMode ? 'Space' : ''
                    ) : (
                      k.primary
                    )}
                  </span>
                  {k.isHome && (
                    <span
                      className={`mt-0.5 h-[2px] w-3 rounded-full ${
                        isTargetChord ? 'bg-slate-950' : 'bg-slate-400/50'
                      }`}
                    />
                  )}
                  {k.altGr && !heatmapMode && (
                    <span
                      className={`absolute bottom-[2px] right-[4px] text-[8px] sm:text-[9px] leading-none font-normal ${
                        isTargetChord ? 'text-slate-950/80 font-semibold' : 'opacity-50'
                      }`}
                    >
                      {k.altGr}
                    </span>
                  )}
                  {heatmapMode && keyStats && keyStats.hits + keyStats.misses > 0 && (
                    <span className="mt-0.5 text-[8px] sm:text-[9px] font-mono-typing tabular-nums opacity-85">
                      {keyWpm > 0 ? `${keyWpm}w` : `${computeKeyAccuracy(keyStats)}%`}
                    </span>
                  )}
                </>
              );

              const baseClasses = `${spanCls} relative flex flex-col items-center justify-center rounded-md border h-9 sm:h-11 md:h-[46px] transition-colors duration-100 ${keyStateClasses}`;

              if (heatmapMode && !k.isModifier && onSelectKey) {
                return (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => onSelectKey(inspectCharLower)}
                    aria-label={`Inspect key ${k.primary === ' ' ? 'Space' : k.primary}`}
                    className={`${baseClasses} cursor-pointer hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
                  >
                    {content}
                  </button>
                );
              }

              return (
                <div key={k.id} className={baseClasses}>
                  {content}
                </div>
              );
            })}

            {rowIdx === 4 && <div className="col-span-3" aria-hidden="true" />}
          </div>
        ))}

        {showHands && !heatmapMode && (
          <AnimatedHands
            primaryKey={resolution.primaryKey}
            shiftKey={resolution.shiftKey ?? resolution.altGrKey}
            activeFinger={resolution.activeFinger}
            shiftFinger={resolution.shiftFinger ?? resolution.altGrFinger}
            isPressing={!!lastPressedChar && lastOutcome !== 'error'}
            isErrorFlash={isErrorFlash}
          />
        )}
      </div>
    </div>
  );
};
