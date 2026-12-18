import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Cpu, HelpCircle, Keyboard, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  applyKeystroke,
  computeSessionAccuracy,
  computeSessionWpm,
  createInitialProgressState,
  generatePracticeLine,
  getTrainingChars,
  resolveTypingStep,
  setProgressLevel,
  type KeyzenProgressState,
  type KeyzenSettings,
  type LayoutVariant,
  type PracticeMode,
} from './engine/keyzen';
import {
  LAYOUT_GROUPS,
  LAYOUT_ORDER,
  LAYOUT_REGISTRY,
  getLayoutDefinition,
  getProgressionChars,
  isValidLayoutVariant,
  translateScancodeToLayoutChar,
} from './engine/layouts';
import { KeyboardView } from './components/KeyboardView';
import { KeyMasteryView } from './components/KeyMasteryView';
import { KeyzenProgressionStrip } from './components/KeyzenProgressionStrip';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SettingsView } from './components/SettingsView';
import { TutorialOverlay } from './components/TutorialOverlay';
import {
  TUTORIAL_STEPS,
  TUTORIAL_STORAGE_KEY,
  clampTutorialStepIndex,
  shouldAutoStartTutorial,
} from './engine/tutorialSteps';
import {
  TypingStage,
  type CharEvaluation,
  type PreviousTypedLine,
} from './components/TypingStage';
import {
  playKeyClackErrorSound,
  playKeyClickSound,
  playLevelUpChime,
} from './utils/sound';

const STORAGE_PROGRESS_BY_LAYOUT_KEY = 'keyflow_progress_by_layout_v2';
const STORAGE_PROGRESS_KEY = 'keyflow_progress_v1';
const LEGACY_PROGRESS_KEY = 'keyzen_flow_progress_v1';
const STORAGE_SETTINGS_KEY = 'keyflow_settings_v1';
const LEGACY_SETTINGS_KEY = 'keyzen_flow_settings_v1';

type ActiveTab = 'trainer' | 'mastery' | 'settings';
type ProgressByLayoutMap = Partial<Record<LayoutVariant, KeyzenProgressState>>;

function loadSavedSettings(): KeyzenSettings {
  try {
    const raw =
      localStorage.getItem(STORAGE_SETTINGS_KEY) ??
      localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<KeyzenSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      layoutVariant: isValidLayoutVariant(parsed.layoutVariant)
        ? parsed.layoutVariant
        : DEFAULT_SETTINGS.layoutVariant,
      emulateLayout:
        typeof parsed.emulateLayout === 'boolean'
          ? parsed.emulateLayout
          : DEFAULT_SETTINGS.emulateLayout,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadSavedProgressByLayout(
  initialLayout: LayoutVariant,
  consecutiveTarget: number
): ProgressByLayoutMap {
  try {
    const rawV2 = localStorage.getItem(STORAGE_PROGRESS_BY_LAYOUT_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Record<string, KeyzenProgressState>;
      if (parsed && typeof parsed === 'object') {
        const cleaned: ProgressByLayoutMap = {};
        for (const [key, val] of Object.entries(parsed)) {
          if (
            isValidLayoutVariant(key) &&
            val &&
            typeof val.level === 'number' &&
            val.inARow
          ) {
            cleaned[key] = val;
          }
        }
        if (cleaned[initialLayout]) {
          return cleaned;
        }
        return {
          ...cleaned,
          [initialLayout]: createInitialProgressState(1, consecutiveTarget, initialLayout),
        };
      }
    }

    // Lossless migration from single-layout v1 storage
    const rawLegacy =
      localStorage.getItem(STORAGE_PROGRESS_KEY) ??
      localStorage.getItem(LEGACY_PROGRESS_KEY);
    if (rawLegacy) {
      const parsedLegacy = JSON.parse(rawLegacy) as KeyzenProgressState;
      if (typeof parsedLegacy.level === 'number' && parsedLegacy.inARow) {
        return { [initialLayout]: parsedLegacy };
      }
    }
  } catch {
    // Fall back to clean initial state
  }
  return {
    [initialLayout]: createInitialProgressState(1, consecutiveTarget, initialLayout),
  };
}

function buildThreeLines(
  progress: KeyzenProgressState,
  settings: KeyzenSettings
): string[] {
  return [
    generatePracticeLine(progress, settings, 42),
    generatePracticeLine(progress, settings, 42),
    generatePracticeLine(progress, settings, 42),
  ];
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('trainer');
  const [settings, setSettings] = useState<KeyzenSettings>(() => loadSavedSettings());
  const [progressByLayout, setProgressByLayout] = useState<ProgressByLayoutMap>(() => {
    const savedSettings = loadSavedSettings();
    return loadSavedProgressByLayout(
      savedSettings.layoutVariant,
      savedSettings.consecutiveTarget
    );
  });

  const progress = useMemo(
    () =>
      progressByLayout[settings.layoutVariant] ??
      createInitialProgressState(1, settings.consecutiveTarget, settings.layoutVariant),
    [progressByLayout, settings.layoutVariant, settings.consecutiveTarget]
  );

  const [tutorialOpen, setTutorialOpen] = useState<boolean>(() => {
    try {
      return shouldAutoStartTutorial(
        window.location.search,
        localStorage.getItem(TUTORIAL_STORAGE_KEY)
      );
    } catch {
      return false;
    }
  });
  const [tutorialStepIndex, setTutorialStepIndex] = useState(0);

  // Typing session state
  const [lines, setLines] = useState<string[]>(() => buildThreeLines(progress, settings));
  const [previousLine, setPreviousLine] = useState<PreviousTypedLine | null>(null);
  const [cursorPos, setCursorPos] = useState(0);
  const [evaluations, setEvaluations] = useState<CharEvaluation[]>([]);
  const [awaitingOptionalNewlineSpace, setAwaitingOptionalNewlineSpace] = useState(false);

  const [sessionStartMs, setSessionStartMs] = useState<number | null>(null);
  const [lastKeystrokeMs, setLastKeystrokeMs] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [roundCorrect, setRoundCorrect] = useState(0);
  const [roundErrors, setRoundErrors] = useState(0);
  const [roundMissCounts, setRoundMissCounts] = useState<Record<string, number>>({});
  const [isFinished, setIsFinished] = useState(false);

  // Visual feedback state for keyboard & animated hands
  const [lastPressedChar, setLastPressedChar] = useState<string | null>(null);
  const [lastOutcome, setLastOutcome] = useState<'correct' | 'slow' | 'error' | null>(null);
  const [levelUpBanner, setLevelUpBanner] = useState<string | null>(null);
  const [isStageFocused, setIsStageFocused] = useState(true);

  const hiddenInputRef = useRef<HTMLInputElement | null>(null);
  const pressTimeoutRef = useRef<number | null>(null);
  const bannerTimeoutRef = useRef<number | null>(null);
  const heldScancodesRef = useRef<Set<string>>(new Set());

  // Persist settings & per-layout progress
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore quota issues
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROGRESS_BY_LAYOUT_KEY, JSON.stringify(progressByLayout));
    } catch {
      // Ignore quota issues
    }
  }, [progressByLayout]);

  const setActiveProgress = useCallback(
    (
      updater:
        | KeyzenProgressState
        | ((prev: KeyzenProgressState) => KeyzenProgressState),
      variant: LayoutVariant = settings.layoutVariant,
      consecutiveTarget = settings.consecutiveTarget
    ) => {
      setProgressByLayout((prevMap) => {
        const current =
          prevMap[variant] ?? createInitialProgressState(1, consecutiveTarget, variant);
        const nextVal = typeof updater === 'function' ? updater(current) : updater;
        return {
          ...prevMap,
          [variant]: nextVal,
        };
      });
    },
    [settings.layoutVariant, settings.consecutiveTarget]
  );

  const focusTypingStage = useCallback(() => {
    setIsStageFocused(true);
    hiddenInputRef.current?.focus({ preventScroll: true });
  }, []);

  const resetRound = useCallback(
    (nextProgress = progress, nextSettings = settings) => {
      const freshLines = buildThreeLines(nextProgress, nextSettings);
      setLines(freshLines);
      setPreviousLine(null);
      setCursorPos(0);
      setEvaluations(freshLines[0].split('').map(() => ({ status: 'pending' })));
      setAwaitingOptionalNewlineSpace(false);
      setSessionStartMs(null);
      setLastKeystrokeMs(null);
      setElapsedMs(0);
      setRoundCorrect(0);
      setRoundErrors(0);
      setRoundMissCounts({});
      setIsFinished(false);
      setLastPressedChar(null);
      setLastOutcome(null);
      focusTypingStage();
    },
    [progress, settings, focusTypingStage]
  );

  // Initialize evaluations on mount
  useEffect(() => {
    setEvaluations((lines[0] ?? '').split('').map(() => ({ status: 'pending' })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live session timer
  useEffect(() => {
    if (sessionStartMs === null || isFinished || activeTab !== 'trainer' || tutorialOpen) {
      return;
    }
    const timer = window.setInterval(() => {
      const now = Date.now();
      const elapsed = now - sessionStartMs;
      setElapsedMs(elapsed);

      if (settings.durationSeconds > 0 && elapsed >= settings.durationSeconds * 1000) {
        setIsFinished(true);
        const finalWpm = computeSessionWpm(roundCorrect, settings.durationSeconds * 1000);
        setActiveProgress((prev) => {
          const nextBest = Math.max(prev.bestSessionWpm, finalWpm);
          const nextSessionHistory = [
            ...(prev.sessionHistory ?? []),
            {
              t: now,
              wpm: finalWpm,
              bestWpm: nextBest,
              totalKeys: prev.totalCorrect + prev.totalErrors,
              playingMs: prev.totalPlayingMs ?? elapsed,
            },
          ].slice(-60);
          return {
            ...prev,
            bestSessionWpm: nextBest,
            sessionsCompleted: prev.sessionsCompleted + 1,
            sessionHistory: nextSessionHistory,
          };
        });
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [
    sessionStartMs,
    isFinished,
    activeTab,
    tutorialOpen,
    settings.durationSeconds,
    roundCorrect,
    setActiveProgress,
  ]);

  const handleUpdateSettings = useCallback(
    (patch: Partial<KeyzenSettings>) => {
      const next = { ...settings, ...patch };
      setSettings(next);

      if (patch.layoutVariant !== undefined && patch.layoutVariant !== settings.layoutVariant) {
        const nextLayout = patch.layoutVariant;
        const nextLayoutProgress =
          progressByLayout[nextLayout] ??
          createInitialProgressState(1, next.consecutiveTarget, nextLayout);

        if (!progressByLayout[nextLayout]) {
          setProgressByLayout((prev) => ({
            ...prev,
            [nextLayout]: nextLayoutProgress,
          }));
        }

        const def = getLayoutDefinition(nextLayout);
        setLevelUpBanner(
          `Layout: ${def.name}${def.language === 'de' ? ' (German)' : ''}`
        );
        if (bannerTimeoutRef.current) window.clearTimeout(bannerTimeoutRef.current);
        bannerTimeoutRef.current = window.setTimeout(() => setLevelUpBanner(null), 2800);

        resetRound(nextLayoutProgress, next);
        return;
      }

      if (
        patch.mode !== undefined ||
        patch.wordLength !== undefined ||
        patch.durationSeconds !== undefined ||
        patch.consecutiveTarget !== undefined
      ) {
        resetRound(progress, next);
      }
    },
    [settings, progress, progressByLayout, resetRound]
  );

  const handleJumpToLevel = useCallback(
    (lvl: number) => {
      const chars = getProgressionChars(settings.layoutVariant);
      const updated = setProgressLevel(
        progress,
        lvl,
        settings.consecutiveTarget,
        settings.layoutVariant
      );
      setActiveProgress(updated);
      setLevelUpBanner(
        `Jumped to Level ${updated.level}: "${
          chars[updated.level] === ' ' ? 'Space' : chars[updated.level]
        }"`
      );
      if (bannerTimeoutRef.current) window.clearTimeout(bannerTimeoutRef.current);
      bannerTimeoutRef.current = window.setTimeout(() => setLevelUpBanner(null), 3000);
      resetRound(updated, settings);
      setActiveTab('trainer');
    },
    [progress, settings, setActiveProgress, resetRound]
  );

  const handleResetProgress = useCallback(() => {
    const fresh = createInitialProgressState(
      1,
      settings.consecutiveTarget,
      settings.layoutVariant
    );
    setActiveProgress(fresh);
    resetRound(fresh, settings);
  }, [settings, setActiveProgress, resetRound]);

  const processCharacter = useCallback(
    (typedChar: string) => {
      if (activeTab !== 'trainer' || isFinished || tutorialOpen) return;
      const activeLine = lines[0] ?? '';
      if (cursorPos >= activeLine.length) return;

      const now = Date.now();
      const startMs = sessionStartMs ?? now;
      if (sessionStartMs === null) {
        setSessionStartMs(now);
      }

      const latencyMs = lastKeystrokeMs !== null ? now - lastKeystrokeMs : null;
      setLastKeystrokeMs(now);

      const step = resolveTypingStep(
        activeLine,
        cursorPos,
        typedChar,
        awaitingOptionalNewlineSpace
      );

      const expectedChar = step.effectiveExpectedChar;
      const result = applyKeystroke(
        progress,
        expectedChar,
        typedChar,
        latencyMs,
        settings,
        now
      );

      setActiveProgress(result.nextState);
      setLastPressedChar(typedChar);
      setLastOutcome(result.outcome);
      setAwaitingOptionalNewlineSpace(step.nextAwaitingOptionalNewlineSpace);

      if (pressTimeoutRef.current) window.clearTimeout(pressTimeoutRef.current);
      pressTimeoutRef.current = window.setTimeout(() => {
        setLastPressedChar(null);
        setLastOutcome(null);
      }, 150);

      if (result.outcome === 'error') {
        if (settings.soundEnabled) playKeyClackErrorSound();
        setRoundErrors((e) => e + 1);
        setRoundMissCounts((prev) => ({
          ...prev,
          [expectedChar]: (prev[expectedChar] ?? 0) + 1,
        }));
      } else {
        if (settings.soundEnabled) playKeyClickSound();
        setRoundCorrect((c) => c + 1);
      }

      if (result.leveledUp && result.unlockedChar) {
        if (settings.soundEnabled) playLevelUpChime();
        const label = result.unlockedChar === ' ' ? 'Space' : result.unlockedChar;
        setLevelUpBanner(`Level ${result.newLevel} unlocked: "${label}"`);
        if (bannerTimeoutRef.current) window.clearTimeout(bannerTimeoutRef.current);
        bannerTimeoutRef.current = window.setTimeout(() => setLevelUpBanner(null), 3500);
      }

      if (!step.advanceCursor) {
        return;
      }

      // Advance caret and preserve completed inputs above the middle Zen line
      const nextEvaluations = [...evaluations];
      nextEvaluations[cursorPos] = { status: result.outcome, typed: typedChar };

      if (step.wrappedLine) {
        const nextLine2 = lines[1] ?? generatePracticeLine(result.nextState, settings, 42);
        const nextLine3 = lines[2] ?? generatePracticeLine(result.nextState, settings, 42);
        const generatedLine = generatePracticeLine(result.nextState, settings, 42);
        setPreviousLine({
          expected: activeLine,
          evaluations: nextEvaluations,
        });
        setLines([nextLine2, nextLine3, generatedLine]);
        setCursorPos(0);
        setEvaluations(nextLine2.split('').map(() => ({ status: 'pending' })));
      } else {
        setEvaluations(nextEvaluations);
        setCursorPos(cursorPos + 1);
      }
    },
    [
      activeTab,
      isFinished,
      lines,
      cursorPos,
      sessionStartMs,
      lastKeystrokeMs,
      progress,
      settings,
      evaluations,
      awaitingOptionalNewlineSpace,
      tutorialOpen,
      setActiveProgress,
    ]
  );

  // Global physical keyboard capture on Trainer screen (with optional scancode layout emulation)
  useEffect(() => {
    const PURE_MODIFIER_CODES = new Set([
      'ShiftLeft',
      'ShiftRight',
      'ControlLeft',
      'ControlRight',
      'AltLeft',
      'AltRight',
      'MetaLeft',
      'MetaRight',
      'CapsLock',
    ]);

    const handleKeyDown = (e: KeyboardEvent) => {
      heldScancodesRef.current.add(e.code);

      if (activeTab !== 'trainer' || isFinished || tutorialOpen) return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        target !== hiddenInputRef.current &&
        (target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA' ||
          (target.tagName === 'INPUT' && (target as HTMLInputElement).type !== 'text'))
      ) {
        return;
      }

      if (e.key === 'Tab') return;

      const isAltGraph =
        e.getModifierState?.('AltGraph') ||
        heldScancodesRef.current.has('AltRight') ||
        (e.ctrlKey && e.altKey);

      if (settings.emulateLayout) {
        if (e.metaKey || (e.ctrlKey && !e.altKey)) return;
        if (e.altKey && !isAltGraph) return;

        // Prevent OS CapsLock toggle when holding Neo2 Mod3 left key
        if (settings.layoutVariant === 'neo2' && (e.code === 'CapsLock' || e.code === 'Backslash')) {
          e.preventDefault();
          return;
        }

        if (PURE_MODIFIER_CODES.has(e.code)) return;

        const mod3Active =
          settings.layoutVariant === 'neo2' &&
          (heldScancodesRef.current.has('CapsLock') ||
            heldScancodesRef.current.has('Backslash'));
        const layer3Active = isAltGraph || mod3Active;

        const emulatedChar = translateScancodeToLayoutChar(
          e.code,
          e.shiftKey,
          layer3Active,
          settings.layoutVariant
        );
        if (emulatedChar) {
          e.preventDefault();
          processCharacter(emulatedChar);
          return;
        }
      }

      // Standard native OS layout capture (allow AltGr chords cleanly)
      if (e.metaKey || ((e.ctrlKey || e.altKey) && !isAltGraph)) return;

      if (e.key === ' ' || e.key.length === 1) {
        e.preventDefault();
        processCharacter(e.key);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      heldScancodesRef.current.delete(e.code);
    };

    const handleWindowBlur = () => {
      heldScancodesRef.current.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [
    activeTab,
    isFinished,
    tutorialOpen,
    settings.emulateLayout,
    settings.layoutVariant,
    processCharacter,
  ]);

  const markTutorialDone = useCallback(() => {
    try {
      localStorage.setItem(TUTORIAL_STORAGE_KEY, '1');
    } catch {
      // Ignore quota issues
    }
  }, []);

  const handleOpenTutorial = useCallback(() => {
    setTutorialStepIndex(0);
    setActiveTab(TUTORIAL_STEPS[0]?.tab ?? 'trainer');
    setTutorialOpen(true);
  }, []);

  const handleTutorialStep = useCallback((nextIndex: number) => {
    const clamped = clampTutorialStepIndex(nextIndex);
    setTutorialStepIndex(clamped);
    const step = TUTORIAL_STEPS[clamped];
    if (step) {
      setActiveTab(step.tab);
    }
  }, []);

  const handleCloseTutorial = useCallback(() => {
    markTutorialDone();
    setTutorialOpen(false);
    setActiveTab('trainer');
    window.setTimeout(() => focusTypingStage(), 0);
  }, [markTutorialDone, focusTypingStage]);

  const activeLine = lines[0] ?? '';
  const targetChar = !isFinished ? activeLine[cursorPos] : undefined;

  const liveWpm = computeSessionWpm(roundCorrect, elapsedMs);
  const liveAccuracy = computeSessionAccuracy(roundCorrect, roundErrors);

  const timeLeft =
    settings.durationSeconds > 0
      ? Math.max(0, settings.durationSeconds - Math.floor(elapsedMs / 1000))
      : null;

  const trainingChars = useMemo(
    () =>
      getTrainingChars(
        progress.level,
        progress.inARow,
        settings.consecutiveTarget,
        settings.layoutVariant
      ),
    [progress.level, progress.inARow, settings.consecutiveTarget, settings.layoutVariant]
  );

  // Progress bar: timed test shows time progress; Keyzen Zen shows current level mastery %
  const progressPercent = useMemo(() => {
    if (settings.durationSeconds > 0) {
      if (sessionStartMs === null) return 0;
      return Math.min(100, (elapsedMs / (settings.durationSeconds * 1000)) * 100);
    }
    if (trainingChars.length === 0) return 100;
    const minStreak = Math.min(
      ...trainingChars.map((ch) => progress.inARow[ch] ?? 0)
    );
    return Math.min(100, (minStreak / settings.consecutiveTarget) * 100);
  }, [
    settings.durationSeconds,
    settings.consecutiveTarget,
    sessionStartMs,
    elapsedMs,
    trainingChars,
    progress.inARow,
  ]);

  const weakestCharInRound = useMemo(() => {
    let worst: string | null = null;
    let maxMiss = 0;
    for (const [ch, count] of Object.entries(roundMissCounts)) {
      if (count > maxMiss) {
        maxMiss = count;
        worst = ch;
      }
    }
    return worst;
  }, [roundMissCounts]);

  const handlePracticeWeakest = useCallback(() => {
    if (!weakestCharInRound) return;
    const idx = getProgressionChars(settings.layoutVariant).indexOf(weakestCharInRound);
    if (idx >= 1) {
      handleJumpToLevel(idx);
    } else {
      resetRound();
    }
  }, [weakestCharInRound, settings.layoutVariant, handleJumpToLevel, resetRound]);

  return (
    <div className="min-h-screen bg-[#0e1015] text-slate-100 flex flex-col">
      {/* Hidden input for mobile touch keyboard support */}
      <input
        ref={hiddenInputRef}
        type="text"
        value=""
        aria-label="Typing input"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        onFocus={() => setIsStageFocused(true)}
        onBlur={() => setIsStageFocused(false)}
        onChange={(e) => {
          const val = e.target.value;
          if (val.length > 0) {
            processCharacter(val[val.length - 1]);
          }
        }}
        className="sr-only"
      />

      {/* Minimalist Flat Top Bar */}
      <header className="border-b border-white/[0.06]">
        <div className="mx-auto flex max-w-[960px] items-center justify-between gap-3 sm:gap-8 px-4 sm:px-6 py-3.5">
          <a
            href="#trainer"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('trainer');
            }}
            className="text-base font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Keyflow
          </a>

          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-4 sm:gap-7 text-xs sm:text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setActiveTab('trainer')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                activeTab === 'trainer'
                  ? 'text-white'
                  : 'text-slate-500 hover:text-slate-200'
              }`}
            >
              Trainer
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('mastery')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                activeTab === 'mastery'
                  ? 'text-white'
                  : 'text-slate-500 hover:text-slate-200'
              }`}
            >
              Key Mastery
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                activeTab === 'settings'
                  ? 'text-white'
                  : 'text-slate-500 hover:text-slate-200'
              }`}
            >
              Settings
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              data-testid="open-tutorial-btn"
              aria-label="Open Tutorial"
              onClick={handleOpenTutorial}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-white/25 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Tutorial</span>
            </button>
            <button
              type="button"
              aria-label="New Round"
              onClick={() => {
                setActiveTab('trainer');
                resetRound();
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-white/25 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">New Round</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'trainer' && (
          <div className="mx-auto w-full max-w-[920px] space-y-7">
            {/* Flat Workspace Toolbar with Crisp Bordered Interactive Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label="Practice mode"
                  data-tutorial-target="practice-mode"
                  className="inline-flex items-center gap-0.5 rounded-md border border-white/10 p-0.5"
                >
                  {(
                    [
                      { id: 'drills', label: 'Drills' },
                      { id: 'words', label: 'Words' },
                      { id: 'speedtest', label: 'Speed Test' },
                    ] as { id: PracticeMode; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        handleUpdateSettings({ mode: m.id });
                        focusTypingStage();
                      }}
                      className={`rounded px-2.5 py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        settings.mode === m.id
                          ? 'bg-sky-500 text-slate-950 font-semibold'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <select
                  data-testid="layout-select"
                  aria-label="Keyboard layout"
                  value={settings.layoutVariant}
                  onChange={(e) => {
                    if (isValidLayoutVariant(e.target.value)) {
                      handleUpdateSettings({ layoutVariant: e.target.value });
                      focusTypingStage();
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

                <button
                  type="button"
                  data-testid="toggle-emulate-btn"
                  aria-pressed={settings.emulateLayout}
                  onClick={() => {
                    handleUpdateSettings({ emulateLayout: !settings.emulateLayout });
                    focusTypingStage();
                  }}
                  title={
                    settings.emulateLayout
                      ? 'Physical Key Emulation is ON: hardware scancodes map to the selected layout'
                      : 'Enable Physical Key Emulation to type the selected layout from a QWERTY keyboard'
                  }
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    settings.emulateLayout
                      ? 'border-sky-400/40 bg-sky-500/10 text-sky-300 hover:border-sky-400/60'
                      : 'border-white/10 text-slate-400 hover:border-white/25 hover:text-slate-200'
                  }`}
                >
                  <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Emulate</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  data-tutorial-target="speed-timer-controls"
                  className="flex flex-wrap items-center gap-2.5"
                >
                  {/* Target Speed Stepper */}
                  <div className="inline-flex items-center gap-1 rounded-md border border-white/10 p-0.5 pl-2.5">
                    <span className="text-slate-400 whitespace-nowrap mr-0.5">Target</span>
                    <button
                      type="button"
                      aria-label="Decrease target WPM"
                      onClick={() => {
                        handleUpdateSettings({
                          targetWpm: Math.max(0, settings.targetWpm - 5),
                        });
                        focusTypingStage();
                      }}
                      className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                    >
                      −
                    </button>
                    <span
                      data-testid="toolbar-target-wpm"
                      className="min-w-[46px] text-center font-mono-typing tabular-nums text-slate-100 font-medium"
                    >
                      {settings.targetWpm === 0 ? 'Free' : `${settings.targetWpm} wpm`}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase target WPM"
                      onClick={() => {
                        handleUpdateSettings({
                          targetWpm: Math.min(120, settings.targetWpm + 5),
                        });
                        focusTypingStage();
                      }}
                      className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  {/* Timer Selector */}
                  <div
                    role="group"
                    aria-label="Round duration"
                    className="inline-flex items-center gap-0.5 rounded-md border border-white/10 p-0.5 font-mono-typing"
                  >
                    {[
                      { label: 'Zen', value: 0 },
                      { label: '30s', value: 30 },
                      { label: '60s', value: 60 },
                    ].map((d) => (
                      <button
                        key={d.value}
                        type="button"
                        onClick={() => {
                          handleUpdateSettings({ durationSeconds: d.value });
                          focusTypingStage();
                        }}
                        className={`rounded px-2 py-1 transition-colors cursor-pointer ${
                          settings.durationSeconds === d.value
                            ? 'bg-white/10 text-white font-medium'
                            : 'text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* On-Screen Keyboard Toggle */}
                <button
                  type="button"
                  data-testid="toggle-keyboard-btn"
                  data-tutorial-target="toggle-keyboard-btn"
                  aria-pressed={settings.showKeyboard}
                  onClick={() => {
                    handleUpdateSettings({ showKeyboard: !settings.showKeyboard });
                    focusTypingStage();
                  }}
                  aria-label={settings.showKeyboard ? 'Hide keyboard' : 'Show keyboard'}
                  title={settings.showKeyboard ? 'Hide keyboard' : 'Show keyboard'}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    settings.showKeyboard
                      ? 'border-sky-400/40 bg-sky-500/10 text-sky-300 hover:border-sky-400/60'
                      : 'border-white/10 text-slate-400 hover:border-white/25 hover:text-slate-200'
                  }`}
                >
                  <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Keyboard</span>
                </button>

                {/* Sound Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    handleUpdateSettings({ soundEnabled: !settings.soundEnabled });
                    focusTypingStage();
                  }}
                  aria-label={settings.soundEnabled ? 'Mute key sounds' : 'Enable key sounds'}
                  className={`inline-flex items-center justify-center rounded-md border p-1.5 transition-colors cursor-pointer ${
                    settings.soundEnabled
                      ? 'border-white/15 text-slate-200 hover:border-white/30'
                      : 'border-white/10 text-slate-500 hover:border-white/25 hover:text-slate-300'
                  }`}
                >
                  {settings.soundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Flat Typing Stage */}
            <TypingStage
              lines={lines}
              previousLine={previousLine}
              cursorPos={cursorPos}
              evaluations={evaluations}
              wpm={liveWpm}
              accuracy={liveAccuracy}
              errors={roundErrors}
              timeLeft={timeLeft}
              progressPercent={progressPercent}
              isFinished={isFinished}
              isFocused={isStageFocused}
              isActiveTyping={sessionStartMs !== null}
              level={progress.level}
              trainingChars={trainingChars}
              levelUpBanner={levelUpBanner}
              settings={settings}
              weakestCharInRound={weakestCharInRound}
              onFocusRequest={focusTypingStage}
              onRestartRound={() => resetRound()}
              onPracticeWeakest={handlePracticeWeakest}
            />

            {/* Optional Flat Keyboard + Translucent Hands */}
            {(settings.showKeyboard ||
              (tutorialOpen &&
                TUTORIAL_STEPS[tutorialStepIndex]?.id === 'keyboard-and-hands')) && (
              <div data-tutorial-target="keyboard-guide">
                <KeyboardView
                  variant={settings.layoutVariant}
                  targetChar={targetChar}
                  lastPressedChar={lastPressedChar}
                  lastOutcome={lastOutcome}
                  showHands={
                    settings.showHands ||
                    (tutorialOpen &&
                      TUTORIAL_STEPS[tutorialStepIndex]?.id === 'keyboard-and-hands')
                  }
                />
              </div>
            )}

            {/* Flat Character Progression Strip */}
            <KeyzenProgressionStrip
              progress={progress}
              settings={settings}
              onSelectLevel={handleJumpToLevel}
            />
          </div>
        )}

        {activeTab === 'mastery' && (
          <KeyMasteryView
            progress={progress}
            settings={settings}
            onJumpToLevel={handleJumpToLevel}
            onResetProgress={handleResetProgress}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onBackToTrainer={() => {
              setActiveTab('trainer');
              focusTypingStage();
            }}
          />
        )}
      </main>

      <TutorialOverlay
        isOpen={tutorialOpen}
        steps={TUTORIAL_STEPS}
        stepIndex={tutorialStepIndex}
        onNext={() => handleTutorialStep(tutorialStepIndex + 1)}
        onBack={() => handleTutorialStep(tutorialStepIndex - 1)}
        onSkip={handleCloseTutorial}
        onFinish={handleCloseTutorial}
      />

      <OfflineIndicator />
    </div>
  );
}
