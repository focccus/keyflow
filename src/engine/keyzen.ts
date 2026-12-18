import { getWordsForLanguage } from './words';
import {
  KEYZEN_COLEMAK_CHARS,
  getLayoutDefinition,
  getProgressionChars,
  type LayoutVariant,
} from './layouts';

/**
 * Default Colemak character progression sequence kept exported as KEYZEN_CHARS
 * for backward compatibility; per-layout sequences live in layouts.ts.
 */
export const KEYZEN_CHARS = KEYZEN_COLEMAK_CHARS;

export type PracticeMode = 'drills' | 'words' | 'speedtest';
export type { LayoutVariant };

export interface KeyzenSettings {
  consecutiveTarget: number;
  wordLength: number;
  targetWpm: number; // 0 = disabled (accuracy-only), otherwise 15..120
  requireTargetWpmForStreak: boolean;
  mode: PracticeMode;
  durationSeconds: number; // 0 = endless zen, or 30 / 60 / 120
  layoutVariant: LayoutVariant;
  emulateLayout: boolean;
  soundEnabled: boolean;
  showHands: boolean;
  showKeyboard: boolean;
}

export const DEFAULT_SETTINGS: KeyzenSettings = {
  consecutiveTarget: 10,
  wordLength: 6,
  targetWpm: 35,
  requireTargetWpmForStreak: false,
  mode: 'drills',
  durationSeconds: 60,
  layoutVariant: 'colemak',
  emulateLayout: false,
  soundEnabled: true,
  showHands: true,
  showKeyboard: true,
};

export interface KeyHistoryEvent {
  t: number;
  wpm: number | null;
  ok: boolean;
  totalKeys?: number;
  playingMs?: number;
}

export interface KeyTrendPoint {
  index: number;
  totalKeys: number;
  playingMs: number;
  rangeLabel: string;
  playingRangeLabel: string;
  timeLabel: string;
  wpm: number | null;
  errorRate: number;
  attempts: number;
  misses: number;
}

export interface GlobalHistoryEvent {
  t: number;
  totalKeys: number;
  level: number;
  masteredCount: number;
  accuracy: number;
  wpm: number | null;
}

export interface GlobalTrendPoint {
  index: number;
  totalKeys: number;
  rangeLabel: string;
  timeLabel: string;
  level: number;
  masteredCount: number;
  accuracy: number;
  wpm: number | null;
}

export interface KeyStats {
  char: string;
  hits: number;
  misses: number;
  totalLatencyMs: number;
  latencySamples: number;
  inARow: number;
  bestStreak: number;
  lastPracticedAt: number | null;
  history?: KeyHistoryEvent[];
}

export interface SessionWpmEvent {
  t: number;
  wpm: number;
  bestWpm: number;
  totalKeys: number;
  playingMs: number;
}

export interface BestWpmPoint {
  index: number;
  totalKeys: number;
  playingMs: number;
  rangeLabel: string;
  playingRangeLabel: string;
  timeLabel: string;
  bestWpm: number;
  rollingWpm: number;
  peakBurstWpm: number;
}

export interface KeyzenProgressState {
  level: number;
  inARow: Record<string, number>;
  keyStats: Record<string, KeyStats>;
  totalCorrect: number;
  totalErrors: number;
  bestSessionWpm: number;
  sessionsCompleted: number;
  totalPlayingMs?: number;
  globalHistory?: GlobalHistoryEvent[];
  sessionHistory?: SessionWpmEvent[];
}

export type KeyHitOutcome = 'correct' | 'slow' | 'error';

export interface KeystrokeResult {
  nextState: KeyzenProgressState;
  outcome: KeyHitOutcome;
  leveledUp: boolean;
  newLevel: number;
  unlockedChar: string | null;
  instantWpm: number | null;
}

export function createEmptyKeyStats(char: string, initialStreak = 0): KeyStats {
  return {
    char,
    hits: 0,
    misses: 0,
    totalLatencyMs: 0,
    latencySamples: 0,
    inARow: initialStreak,
    bestStreak: initialStreak,
    lastPracticedAt: null,
    history: [],
  };
}

export function createInitialProgressState(
  level = 1,
  consecutiveTarget = DEFAULT_SETTINGS.consecutiveTarget,
  layoutVariant: LayoutVariant = 'colemak'
): KeyzenProgressState {
  const chars = getProgressionChars(layoutVariant);
  const clampedLevel = Math.max(1, Math.min(level, chars.length - 1));
  const inARow: Record<string, number> = {};
  const keyStats: Record<string, KeyStats> = {};

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    // Previously unlocked keys start at consecutiveTarget, while the newly introduced
    // level key starts at 0 so it is actively drilled.
    const streak = i < clampedLevel ? consecutiveTarget : 0;
    inARow[ch] = streak;
    keyStats[ch] = createEmptyKeyStats(ch, streak);
  }
  inARow[chars[clampedLevel]] = 0;
  keyStats[chars[clampedLevel]].inARow = 0;
  keyStats[chars[clampedLevel]].bestStreak = 0;

  return {
    level: clampedLevel,
    inARow,
    keyStats,
    totalCorrect: 0,
    totalErrors: 0,
    bestSessionWpm: 0,
    sessionsCompleted: 0,
    totalPlayingMs: 0,
    globalHistory: [],
    sessionHistory: [],
  };
}

export function setProgressLevel(
  state: KeyzenProgressState,
  level: number,
  consecutiveTarget: number,
  layoutVariant: LayoutVariant = 'colemak'
): KeyzenProgressState {
  const chars = getProgressionChars(layoutVariant);
  const clampedLevel = Math.max(1, Math.min(level, chars.length - 1));
  const inARow: Record<string, number> = { ...state.inARow };
  const keyStats: Record<string, KeyStats> = { ...state.keyStats };

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const existing = keyStats[ch] ?? createEmptyKeyStats(ch, 0);
    if (i < clampedLevel) {
      inARow[ch] = consecutiveTarget;
      keyStats[ch] = {
        ...existing,
        inARow: consecutiveTarget,
        bestStreak: Math.max(existing.bestStreak, consecutiveTarget),
      };
    } else {
      inARow[ch] = 0;
      keyStats[ch] = {
        ...existing,
        inARow: 0,
      };
    }
  }

  return {
    ...state,
    level: clampedLevel,
    inARow,
    keyStats,
  };
}

export function getLevelChars(
  level: number,
  layoutVariant: LayoutVariant = 'colemak'
): string[] {
  const chars = getProgressionChars(layoutVariant);
  const clamped = Math.max(1, Math.min(level, chars.length - 1));
  return chars.slice(0, clamped + 1).split('');
}

export function getTrainingChars(
  level: number,
  inARow: Record<string, number>,
  consecutiveTarget: number,
  layoutVariant: LayoutVariant = 'colemak'
): string[] {
  const levelChars = getLevelChars(level, layoutVariant);
  return levelChars.filter((ch) => (inARow[ch] ?? 0) < consecutiveTarget);
}

function pickRandom<T>(items: T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

/**
 * Adaptive Keyzen chunk generation algorithm:
 * Prioritizes characters in trainingChars (those below consecutiveTarget),
 * preventing consecutive identical characters, and fills with unlocked levelChars.
 */
export function generateKeyzenChunk(
  level: number,
  inARow: Record<string, number>,
  consecutiveTarget: number,
  wordLength: number,
  rng: () => number = Math.random,
  layoutVariant: LayoutVariant = 'colemak'
): string {
  const levelChars = getLevelChars(level, layoutVariant);
  const trainingChars = getTrainingChars(level, inARow, consecutiveTarget, layoutVariant);
  const nonSpaceLevelChars = levelChars.filter((c) => c !== ' ');
  const nonSpaceTrainingChars = trainingChars.filter((c) => c !== ' ');

  let chunk = '';
  for (let i = 0; i < wordLength; i++) {
    const candidatePool =
      nonSpaceTrainingChars.length > 0 ? nonSpaceTrainingChars : nonSpaceLevelChars;
    if (candidatePool.length === 0) break;

    const candidate = pickRandom(candidatePool, rng);
    if (candidate !== undefined && candidate !== chunk[chunk.length - 1]) {
      chunk += candidate;
    } else {
      const fallbackPool =
        nonSpaceLevelChars.length > 1
          ? nonSpaceLevelChars.filter((c) => c !== chunk[chunk.length - 1])
          : nonSpaceLevelChars;
      chunk += pickRandom(fallbackPool.length > 0 ? fallbackPool : nonSpaceLevelChars, rng);
    }
  }
  return chunk || nonSpaceLevelChars[0] || getProgressionChars(layoutVariant)[1] || 'n';
}

/**
 * Generates a line of practice text up to maxLineLength characters.
 * Automatically picks English or German vocabulary based on the active layout.
 */
export function generatePracticeLine(
  state: KeyzenProgressState,
  settings: KeyzenSettings,
  maxLineLength = 52,
  rng: () => number = Math.random
): string {
  const layoutDef = getLayoutDefinition(settings.layoutVariant);
  const wordPool = getWordsForLanguage(layoutDef.language);
  const tokens: string[] = [];
  let currentLength = 0;

  if (settings.mode === 'speedtest') {
    while (currentLength < maxLineLength) {
      const word = pickRandom(wordPool, rng);
      const nextLen = currentLength === 0 ? word.length : currentLength + 1 + word.length;
      if (nextLen > maxLineLength && tokens.length > 0) break;
      tokens.push(word);
      currentLength = nextLen;
    }
    return tokens.join(' ');
  }

  if (settings.mode === 'words') {
    const levelCharsSet = new Set(
      getLevelChars(state.level, settings.layoutVariant).map((c) => c.toLowerCase())
    );
    const trainingChars = getTrainingChars(
      state.level,
      state.inARow,
      settings.consecutiveTarget,
      settings.layoutVariant
    ).filter((c) => c !== ' ');

    const eligibleWords = wordPool.filter((w) =>
      w.split('').every((ch) => levelCharsSet.has(ch.toLowerCase()))
    );

    if (eligibleWords.length >= 4) {
      const trainingWords =
        trainingChars.length > 0
          ? eligibleWords.filter((w) => trainingChars.some((tc) => w.includes(tc.toLowerCase())))
          : [];

      while (currentLength < maxLineLength) {
        const useTrainingPool = trainingWords.length > 0 && rng() < 0.78;
        const word = pickRandom(useTrainingPool ? trainingWords : eligibleWords, rng);
        const nextLen = currentLength === 0 ? word.length : currentLength + 1 + word.length;
        if (nextLen > maxLineLength && tokens.length > 0) break;
        tokens.push(word);
        currentLength = nextLen;
      }
      return tokens.join(' ');
    }
    // At very early levels before enough real words exist, fall back smoothly to adaptive drills
  }

  // Default: 'drills'
  while (currentLength < maxLineLength) {
    const chunk = generateKeyzenChunk(
      state.level,
      state.inARow,
      settings.consecutiveTarget,
      settings.wordLength,
      rng,
      settings.layoutVariant
    );
    const nextLen = currentLength === 0 ? chunk.length : currentLength + 1 + chunk.length;
    if (nextLen > maxLineLength && tokens.length > 0) break;
    tokens.push(chunk);
    currentLength = nextLen;
  }
  return tokens.join(' ');
}

export function applyKeystroke(
  state: KeyzenProgressState,
  expectedChar: string,
  typedChar: string,
  latencyMs: number | null,
  settings: KeyzenSettings,
  nowTimestamp = Date.now()
): KeystrokeResult {
  const validLatency =
    latencyMs !== null && latencyMs >= 20 && latencyMs <= 4000 ? latencyMs : null;
  const instantWpm = validLatency !== null ? Math.round(12000 / validLatency) : null;

  const nextInARow: Record<string, number> = { ...state.inARow };
  const nextKeyStats: Record<string, KeyStats> = { ...state.keyStats };

  const expectedStats =
    nextKeyStats[expectedChar] ?? createEmptyKeyStats(expectedChar, nextInARow[expectedChar] ?? 0);

  const isMatch = typedChar === expectedChar;

  // Determine whether speed gate blocks streak credit
  const maxAllowedMs = settings.targetWpm > 0 ? 12000 / settings.targetWpm : Infinity;
  const meetsSpeedGate =
    !settings.requireTargetWpmForStreak ||
    settings.targetWpm <= 0 ||
    validLatency === null ||
    validLatency <= maxAllowedMs * 1.15; // 15% natural rhythm tolerance per keystroke

  let outcome: KeyHitOutcome;

  const existingHistory = expectedStats.history ?? [];
  const MAX_HISTORY_EVENTS = 120;
  const cumulativeTotalKeys = state.totalCorrect + state.totalErrors + 1;
  const cumulativePlayingMs = (state.totalPlayingMs ?? 0) + (validLatency ?? 250);

  if (isMatch) {
    const nextStreak = meetsSpeedGate ? (nextInARow[expectedChar] ?? 0) + 1 : nextInARow[expectedChar] ?? 0;
    nextInARow[expectedChar] = nextStreak;
    const nextHistory = [
      ...existingHistory,
      {
        t: nowTimestamp,
        wpm: instantWpm,
        ok: true,
        totalKeys: cumulativeTotalKeys,
        playingMs: cumulativePlayingMs,
      },
    ].slice(-MAX_HISTORY_EVENTS);
    nextKeyStats[expectedChar] = {
      ...expectedStats,
      hits: expectedStats.hits + 1,
      totalLatencyMs: expectedStats.totalLatencyMs + (validLatency ?? 0),
      latencySamples: expectedStats.latencySamples + (validLatency !== null ? 1 : 0),
      inARow: nextStreak,
      bestStreak: Math.max(expectedStats.bestStreak, nextStreak),
      lastPracticedAt: nowTimestamp,
      history: nextHistory,
    };
    outcome = meetsSpeedGate ? 'correct' : 'slow';
  } else {
    // Keyzen resets both expectedChar and typedChar streaks on miss
    nextInARow[expectedChar] = 0;
    const nextHistory = [
      ...existingHistory,
      {
        t: nowTimestamp,
        wpm: null,
        ok: false,
        totalKeys: cumulativeTotalKeys,
        playingMs: cumulativePlayingMs,
      },
    ].slice(-MAX_HISTORY_EVENTS);
    nextKeyStats[expectedChar] = {
      ...expectedStats,
      misses: expectedStats.misses + 1,
      inARow: 0,
      lastPracticedAt: nowTimestamp,
      history: nextHistory,
    };
    const chars = getProgressionChars(settings.layoutVariant);
    if (typedChar !== expectedChar && chars.includes(typedChar)) {
      const typedStats =
        nextKeyStats[typedChar] ?? createEmptyKeyStats(typedChar, nextInARow[typedChar] ?? 0);
      nextInARow[typedChar] = 0;
      nextKeyStats[typedChar] = {
        ...typedStats,
        inARow: 0,
        lastPracticedAt: nowTimestamp,
      };
    }
    outcome = 'error';
  }

  let nextState: KeyzenProgressState = {
    ...state,
    inARow: nextInARow,
    keyStats: nextKeyStats,
    totalCorrect: state.totalCorrect + (isMatch ? 1 : 0),
    totalErrors: state.totalErrors + (isMatch ? 0 : 1),
    totalPlayingMs: cumulativePlayingMs,
  };

  let leveledUp = false;
  let newLevel = state.level;
  let unlockedChar: string | null = null;

  const chars = getProgressionChars(settings.layoutVariant);

  // Check Keyzen level-up condition: all unlocked chars have reached consecutiveTarget
  if (settings.mode !== 'speedtest') {
    const remaining = getTrainingChars(
      state.level,
      nextInARow,
      settings.consecutiveTarget,
      settings.layoutVariant
    );
    if (remaining.length === 0 && state.level < chars.length - 1) {
      newLevel = state.level + 1;
      unlockedChar = chars[newLevel];
      nextState = setProgressLevel(
        nextState,
        newLevel,
        settings.consecutiveTarget,
        settings.layoutVariant
      );
      leveledUp = true;
    }
  }

  let masteredCount = 0;
  for (let i = 0; i <= nextState.level && i < chars.length; i++) {
    const ch = chars[i];
    if ((nextState.inARow[ch] ?? 0) >= settings.consecutiveTarget) {
      masteredCount++;
    }
  }
  const lifetimeAcc = Math.round((nextState.totalCorrect / cumulativeTotalKeys) * 100);
  const existingGlobalHistory = state.globalHistory ?? [];
  const nextGlobalHistory: GlobalHistoryEvent[] = [
    ...existingGlobalHistory,
    {
      t: nowTimestamp,
      totalKeys: cumulativeTotalKeys,
      level: nextState.level,
      masteredCount,
      accuracy: lifetimeAcc,
      wpm: isMatch ? instantWpm : null,
    },
  ].slice(-140);

  nextState = {
    ...nextState,
    globalHistory: nextGlobalHistory,
  };

  return {
    nextState,
    outcome,
    leveledUp,
    newLevel,
    unlockedChar,
    instantWpm,
  };
}

export interface TypingStepResolution {
  isOptionalNewlineSpace: boolean;
  effectiveExpectedChar: string;
  advanceCursor: boolean;
  wrappedLine: boolean;
  nextAwaitingOptionalNewlineSpace: boolean;
}

export function resolveTypingStep(
  activeLine: string,
  cursorPos: number,
  typedChar: string,
  awaitingOptionalNewlineSpace: boolean
): TypingStepResolution {
  const expectedChar = activeLine[cursorPos] ?? '';
  const isOptionalNewlineSpace =
    awaitingOptionalNewlineSpace &&
    cursorPos === 0 &&
    typedChar === ' ' &&
    expectedChar !== ' ';

  if (isOptionalNewlineSpace) {
    return {
      isOptionalNewlineSpace: true,
      effectiveExpectedChar: ' ',
      advanceCursor: false,
      wrappedLine: false,
      nextAwaitingOptionalNewlineSpace: false,
    };
  }

  const wrappedLine = cursorPos + 1 >= activeLine.length;
  return {
    isOptionalNewlineSpace: false,
    effectiveExpectedChar: expectedChar,
    advanceCursor: true,
    wrappedLine,
    nextAwaitingOptionalNewlineSpace: wrappedLine,
  };
}

export function computeKeyWpm(stats: KeyStats): number {
  if (stats.latencySamples === 0 || stats.totalLatencyMs <= 0) return 0;
  const avgMs = stats.totalLatencyMs / stats.latencySamples;
  return Math.round(12000 / avgMs);
}

export function computeKeyAvgMs(stats: KeyStats): number {
  if (stats.latencySamples === 0) return 0;
  return Math.round(stats.totalLatencyMs / stats.latencySamples);
}

export function computeKeyAccuracy(stats: KeyStats): number {
  const total = stats.hits + stats.misses;
  if (total === 0) return 100;
  return Math.round((stats.hits / total) * 100);
}

export function computeSessionWpm(correctChars: number, elapsedMs: number): number {
  if (elapsedMs < 800 || correctChars === 0) return 0;
  return Math.round((correctChars / 5) / (elapsedMs / 60000));
}

export function computeSessionAccuracy(correctChars: number, errorCount: number): number {
  const total = correctChars + errorCount;
  if (total === 0) return 100;
  return Math.max(0, Math.round((correctChars / total) * 100));
}

export function formatKeyLabel(ch: string): string {
  if (ch === ' ') return 'Space';
  return ch;
}

function formatClockLabel(timestampMs: number): string {
  const d = new Date(timestampMs);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function formatPlayingDuration(ms: number, showDecimalsUnder10s = false): string {
  const safeMs = Math.max(0, ms);
  if (safeMs < 10_000 && showDecimalsUnder10s) {
    return `${(safeMs / 1000).toFixed(1)}s`;
  }
  if (safeMs < 60_000) {
    return `${Math.round(safeMs / 1000)}s`;
  }
  if (safeMs < 3_600_000) {
    const totalSec = Math.round(safeMs / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
  }
  const totalMin = Math.round(safeMs / 60_000);
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return `${hrs}h ${String(mins).padStart(2, '0')}m`;
}

/**
 * Aggregates chronological keystroke events into evenly sized buckets
 * showing speed (WPM) and error rate (%) over time for a selected key or group.
 */
export function buildKeyTrendSeries(
  history: KeyHistoryEvent[] | undefined,
  maxBuckets = 14
): KeyTrendPoint[] {
  if (!history || history.length === 0) return [];

  // Precompute cumulative playingMs fallback for any legacy events missing playingMs
  const resolvedPlayingMs: number[] = [];
  let runningMs = 0;
  for (let i = 0; i < history.length; i++) {
    const ev = history[i];
    if (typeof ev.playingMs === 'number') {
      runningMs = Math.max(runningMs, ev.playingMs);
    } else if (i === 0) {
      runningMs = 250;
    } else {
      const gap = ev.t - history[i - 1].t;
      runningMs += gap > 0 && gap <= 5000 ? gap : 250;
    }
    resolvedPlayingMs.push(runningMs);
  }

  const bucketCount = Math.min(maxBuckets, history.length);
  const bucketSize = Math.ceil(history.length / bucketCount);
  const points: KeyTrendPoint[] = [];

  for (let start = 0; start < history.length; start += bucketSize) {
    const slice = history.slice(start, start + bucketSize);
    const wpmSamples = slice
      .map((ev) => ev.wpm)
      .filter((val): val is number => val !== null && val > 0);
    const misses = slice.filter((ev) => !ev.ok).length;
    const attempts = slice.length;
    const avgWpm =
      wpmSamples.length > 0
        ? Math.round(wpmSamples.reduce((sum, v) => sum + v, 0) / wpmSamples.length)
        : null;
    const errorRate = Math.round((misses / attempts) * 100);
    const endIdx = start + slice.length;
    const firstEv = slice[0];
    const lastEv = slice[slice.length - 1];
    const startTotal = firstEv.totalKeys ?? start + 1;
    const endTotal = lastEv.totalKeys ?? endIdx;
    const rangeLabel =
      startTotal === endTotal ? `${endTotal}` : `${startTotal}–${endTotal}`;

    const startPlayingMs = resolvedPlayingMs[start];
    const endPlayingMs = resolvedPlayingMs[endIdx - 1];
    const sub10s = endPlayingMs < 10_000;
    const playingRangeLabel =
      startPlayingMs === endPlayingMs
        ? formatPlayingDuration(endPlayingMs, sub10s)
        : `${formatPlayingDuration(startPlayingMs, sub10s)}–${formatPlayingDuration(endPlayingMs, sub10s)}`;

    points.push({
      index: points.length + 1,
      totalKeys: endTotal,
      playingMs: endPlayingMs,
      rangeLabel,
      playingRangeLabel,
      timeLabel: formatClockLabel(lastEv.t),
      wpm: avgWpm,
      errorRate,
      attempts,
      misses,
    });
  }

  return points;
}

/**
 * Aggregates chronological global keystroke events into evenly sized buckets
 * over cumulative Total Keys Typed for the Key Mastery subcategories.
 */
export function buildGlobalTrendSeries(
  history: GlobalHistoryEvent[] | undefined,
  maxBuckets = 16
): GlobalTrendPoint[] {
  if (!history || history.length === 0) return [];

  const bucketCount = Math.min(maxBuckets, history.length);
  const bucketSize = Math.ceil(history.length / bucketCount);
  const points: GlobalTrendPoint[] = [];

  for (let start = 0; start < history.length; start += bucketSize) {
    const slice = history.slice(start, start + bucketSize);
    const firstEv = slice[0];
    const lastEv = slice[slice.length - 1];
    const wpmSamples = slice
      .map((ev) => ev.wpm)
      .filter((val): val is number => val !== null && val > 0);
    const avgWpm =
      wpmSamples.length > 0
        ? Math.round(wpmSamples.reduce((sum, v) => sum + v, 0) / wpmSamples.length)
        : null;
    const rangeLabel =
      firstEv.totalKeys === lastEv.totalKeys
        ? `${lastEv.totalKeys}`
        : `${firstEv.totalKeys}–${lastEv.totalKeys}`;

    points.push({
      index: points.length + 1,
      totalKeys: lastEv.totalKeys,
      rangeLabel,
      timeLabel: formatClockLabel(lastEv.t),
      level: lastEv.level,
      masteredCount: lastEv.masteredCount,
      accuracy: lastEv.accuracy,
      wpm: avgWpm,
    });
  }

  return points;
}

export type MasterySubcategory = 'level' | 'mastered' | 'accuracy' | 'wpm';

/**
 * Returns the list of characters belonging to a Key Mastery subcategory.
 */
export function getSubcategoryChars(
  state: KeyzenProgressState,
  subcategory: MasterySubcategory,
  consecutiveTarget: number,
  layoutVariant: LayoutVariant = 'colemak'
): string[] {
  const chars = getProgressionChars(layoutVariant);
  if (subcategory === 'level') {
    return chars.slice(0, state.level + 1).split('');
  }
  if (subcategory === 'mastered') {
    const unlocked = chars.slice(0, state.level + 1).split('');
    return unlocked.filter((ch) => (state.inARow[ch] ?? 0) >= consecutiveTarget);
  }
  // 'accuracy' & 'wpm': all unlocked or previously practiced keys
  return chars.split('').filter((ch, i) => {
    const st = state.keyStats[ch];
    return i <= state.level || (st ? st.hits + st.misses > 0 : false);
  });
}

/**
 * Aggregates per-key hits, misses, latency, and chronological keystroke events
 * across all keys in a list so smooth Speed (WPM) & Error Rate (%) curves can be
 * rendered over cumulative Total Keys Typed.
 */
export function buildAggregateKeyStats(
  state: KeyzenProgressState,
  chars: string[]
): KeyStats {
  let hits = 0;
  let misses = 0;
  let totalLatencyMs = 0;
  let latencySamples = 0;
  let lastPracticedAt: number | null = null;
  const combinedHistory: KeyHistoryEvent[] = [];

  for (const ch of chars) {
    const st = state.keyStats[ch];
    if (!st) continue;
    hits += st.hits;
    misses += st.misses;
    totalLatencyMs += st.totalLatencyMs;
    latencySamples += st.latencySamples;
    if (st.lastPracticedAt !== null) {
      lastPracticedAt =
        lastPracticedAt === null
          ? st.lastPracticedAt
          : Math.max(lastPracticedAt, st.lastPracticedAt);
    }
    if (st.history && st.history.length > 0) {
      combinedHistory.push(...st.history);
    }
  }

  combinedHistory.sort((a, b) => {
    const ak = a.totalKeys ?? Number.MAX_SAFE_INTEGER;
    const bk = b.totalKeys ?? Number.MAX_SAFE_INTEGER;
    if (ak !== bk) return ak - bk;
    return a.t - b.t;
  });

  return {
    char: '*',
    hits,
    misses,
    totalLatencyMs,
    latencySamples,
    inARow: 0,
    bestStreak: 0,
    lastPracticedAt,
    history: combinedHistory,
  };
}

/**
 * Computes running Best WPM (and 5-key rolling / interval peak WPM) over
 * cumulative Total Keys Typed and Time Playing so Best WPM can be measured
 * separately from Error Rate.
 */
export function buildBestWpmSeries(
  state: KeyzenProgressState,
  maxBuckets = 16
): BestWpmPoint[] {
  const allEvents: KeyHistoryEvent[] = [];
  for (const st of Object.values(state.keyStats)) {
    if (st.history && st.history.length > 0) {
      allEvents.push(...st.history);
    }
  }

  allEvents.sort((a, b) => {
    const ak = a.totalKeys ?? Number.MAX_SAFE_INTEGER;
    const bk = b.totalKeys ?? Number.MAX_SAFE_INTEGER;
    if (ak !== bk) return ak - bk;
    return a.t - b.t;
  });

  const sessionEvents = [...(state.sessionHistory ?? [])].sort(
    (a, b) => a.totalKeys - b.totalKeys || a.t - b.t
  );

  if (allEvents.length === 0 && sessionEvents.length === 0) {
    return [];
  }

  if (allEvents.length === 0 && sessionEvents.length > 0) {
    let runningBest = 0;
    return sessionEvents.map((sev, i) => {
      runningBest = Math.max(runningBest, sev.bestWpm, sev.wpm);
      const sub10s = sev.playingMs < 10_000;
      return {
        index: i + 1,
        totalKeys: sev.totalKeys,
        playingMs: sev.playingMs,
        rangeLabel: `${sev.totalKeys}`,
        playingRangeLabel: formatPlayingDuration(sev.playingMs, sub10s),
        timeLabel: formatClockLabel(sev.t),
        bestWpm: runningBest,
        rollingWpm: sev.wpm,
        peakBurstWpm: sev.wpm,
      };
    });
  }

  const resolvedPlayingMs: number[] = [];
  let runMs = 0;
  for (let i = 0; i < allEvents.length; i++) {
    const ev = allEvents[i];
    if (typeof ev.playingMs === 'number') {
      runMs = Math.max(runMs, ev.playingMs);
    } else if (i === 0) {
      runMs = 250;
    } else {
      const gap = ev.t - allEvents[i - 1].t;
      runMs += gap > 0 && gap <= 5000 ? gap : 250;
    }
    resolvedPlayingMs.push(runMs);
  }

  // Sliding 5-keystroke window for realistic WPM (5 chars = 1 word)
  const windowWpms: number[] = [];
  let runningBest = 0;
  let sessionIdx = 0;

  interface EnrichedSample {
    totalKeys: number;
    playingMs: number;
    t: number;
    rollingWpm: number;
    bestWpm: number;
  }

  const samples: EnrichedSample[] = [];
  for (let i = 0; i < allEvents.length; i++) {
    const ev = allEvents[i];
    const totalKeys = ev.totalKeys ?? i + 1;
    const playingMs = resolvedPlayingMs[i];

    while (sessionIdx < sessionEvents.length && sessionEvents[sessionIdx].totalKeys <= totalKeys) {
      runningBest = Math.max(runningBest, sessionEvents[sessionIdx].bestWpm, sessionEvents[sessionIdx].wpm);
      sessionIdx++;
    }

    if (ev.wpm !== null && ev.wpm > 0) {
      windowWpms.push(ev.wpm);
      if (windowWpms.length > 5) {
        windowWpms.shift();
      }
    }

    const rollingWpm =
      windowWpms.length > 0
        ? Math.round(windowWpms.reduce((s, v) => s + v, 0) / windowWpms.length)
        : 0;

    if (rollingWpm > 0) {
      runningBest = Math.max(runningBest, rollingWpm);
    }

    samples.push({
      totalKeys,
      playingMs,
      t: ev.t,
      rollingWpm,
      bestWpm: runningBest,
    });
  }

  const bucketCount = Math.min(maxBuckets, samples.length);
  const bucketSize = Math.ceil(samples.length / bucketCount);
  const points: BestWpmPoint[] = [];

  for (let start = 0; start < samples.length; start += bucketSize) {
    const slice = samples.slice(start, start + bucketSize);
    const first = slice[0];
    const last = slice[slice.length - 1];
    const validRoll = slice.map((s) => s.rollingWpm).filter((v) => v > 0);
    const avgRolling =
      validRoll.length > 0
        ? Math.round(validRoll.reduce((s, v) => s + v, 0) / validRoll.length)
        : 0;
    const peakBurstWpm =
      validRoll.length > 0 ? Math.max(...validRoll) : last.bestWpm;
    const sub10s = last.playingMs < 10_000;

    points.push({
      index: points.length + 1,
      totalKeys: last.totalKeys,
      playingMs: last.playingMs,
      rangeLabel:
        first.totalKeys === last.totalKeys
          ? `${last.totalKeys}`
          : `${first.totalKeys}–${last.totalKeys}`,
      playingRangeLabel:
        first.playingMs === last.playingMs
          ? formatPlayingDuration(last.playingMs, sub10s)
          : `${formatPlayingDuration(first.playingMs, sub10s)}–${formatPlayingDuration(last.playingMs, sub10s)}`,
      timeLabel: formatClockLabel(last.t),
      bestWpm: Math.max(last.bestWpm, state.bestSessionWpm > 0 && start + bucketSize >= samples.length ? state.bestSessionWpm : 0),
      rollingWpm: avgRolling,
      peakBurstWpm,
    });
  }

  return points;
}

/**
 * Generates a smooth monotone cubic Hermite spline SVG path that never
 * overshoots [minY, maxY] bounds (Fritsch-Carlson slopes).
 */
export function buildSmoothSvgPath(
  pts: ReadonlyArray<{ x: number; y: number }>,
  minY = -Infinity,
  maxY = Infinity
): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) {
    return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  }
  if (pts.length === 2) {
    const p0 = pts[0];
    const p1 = pts[1];
    const mx = (p0.x + p1.x) / 2;
    return `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C ${mx.toFixed(1)} ${p0.y.toFixed(1)}, ${mx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }

  const n = pts.length;
  const dx: number[] = [];
  const dy: number[] = [];
  const m: number[] = new Array(n).fill(0);

  for (let i = 0; i < n - 1; i++) {
    const deltaX = Math.max(0.001, pts[i + 1].x - pts[i].x);
    dx.push(deltaX);
    dy.push((pts[i + 1].y - pts[i].y) / deltaX);
  }

  m[0] = dy[0];
  m[n - 1] = dy[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (dy[i - 1] * dy[i] <= 0) {
      m[i] = 0;
    } else {
      m[i] = (dy[i - 1] + dy[i]) / 2;
    }
  }

  // Fritsch-Carlson monotonicity constraint
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(dy[i]) < 1e-6) {
      m[i] = 0;
      m[i + 1] = 0;
    } else {
      const a = m[i] / dy[i];
      const b = m[i + 1] / dy[i];
      const s = a * a + b * b;
      if (s > 9) {
        const t = 3 / Math.sqrt(s);
        m[i] = t * a * dy[i];
        m[i + 1] = t * b * dy[i];
      }
    }
  }

  const clampY = (y: number) => Math.max(minY, Math.min(maxY, y));
  let path = `M ${pts[0].x.toFixed(1)} ${clampY(pts[0].y).toFixed(1)}`;

  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    const cp1x = pts[i].x + h;
    const cp1y = clampY(pts[i].y + m[i] * h);
    const cp2x = pts[i + 1].x - h;
    const cp2y = clampY(pts[i + 1].y - m[i + 1] * h);
    const endY = clampY(pts[i + 1].y);
    path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${pts[i + 1].x.toFixed(1)} ${endY.toFixed(1)}`;
  }

  return path;
}
