export type TutorialTab = 'trainer' | 'mastery' | 'settings';

export type TutorialPlacement = 'top' | 'bottom' | 'center';

export interface TutorialStep {
  id: string;
  tab: TutorialTab;
  tabLabel: string;
  targetId: string;
  fallbackTargetId?: string;
  placement: TutorialPlacement;
  title: string;
  summary: string;
}

export const TUTORIAL_STORAGE_KEY = 'keyflow_tutorial_completed_v1';

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'what-you-learn',
    tab: 'trainer',
    tabLabel: 'Trainer',
    targetId: 'typing-stage',
    placement: 'bottom',
    title: 'Typing Area',
    summary:
      'Type the middle line without looking at your hands. Your last line stays above to show mistakes, and the next line waits below.',
  },
  {
    id: 'practice-modes',
    tab: 'trainer',
    tabLabel: 'Trainer',
    targetId: 'practice-mode',
    placement: 'bottom',
    title: 'Practice Modes',
    summary:
      'Drills focus on weak keys. Words uses only unlocked keys, and Speed Test uses full words.',
  },
  {
    id: 'speed-and-timer',
    tab: 'trainer',
    tabLabel: 'Trainer',
    targetId: 'speed-timer-controls',
    placement: 'bottom',
    title: 'Target Speed & Timer',
    summary:
      'Set a target WPM or pick Free. Choose Zen for no time limit, or 30s and 60s rounds.',
  },
  {
    id: 'keyboard-and-hands',
    tab: 'trainer',
    tabLabel: 'Trainer',
    targetId: 'keyboard-guide',
    fallbackTargetId: 'toggle-keyboard-btn',
    placement: 'top',
    title: 'Animated Keyboard',
    summary:
      'Lit keys and animated hands show which finger presses the next key from the home row. Toggle Keyboard off whenever you want.',
  },
  {
    id: 'adaptive-progression',
    tab: 'trainer',
    tabLabel: 'Trainer',
    targetId: 'progression-strip',
    placement: 'top',
    title: 'Key Progression',
    summary:
      'Hit active keys cleanly in a row to unlock the next key. Mistakes reset streaks, or click any key here to jump to its level.',
  },
  {
    id: 'mastery-metrics',
    tab: 'mastery',
    tabLabel: 'Key Mastery',
    targetId: 'mastery-links',
    placement: 'bottom',
    title: 'Mastery Metrics',
    summary:
      'See your level, mastered keys, lifetime accuracy, and Best WPM. Click any stat to plot its speed and error history over time.',
  },
  {
    id: 'mastery-heatmap',
    tab: 'mastery',
    tabLabel: 'Key Mastery',
    targetId: 'mastery-heatmap',
    placement: 'bottom',
    title: 'Key Heatmap',
    summary:
      'Green keys are mastered, amber keys are in progress, and rose keys need work. Click a key to graph its speed and error rate by total keys or time playing.',
  },
  {
    id: 'mastery-table',
    tab: 'mastery',
    tabLabel: 'Key Mastery',
    targetId: 'mastery-table',
    placement: 'top',
    title: 'Key List & Filters',
    summary:
      'Filter unlocked, weak, or mastered keys and sort by accuracy, WPM, or streak. Click any row to open its chart or drill it.',
  },
  {
    id: 'settings-speed-timer',
    tab: 'settings',
    tabLabel: 'Settings',
    targetId: 'settings-speed-timer',
    placement: 'bottom',
    title: 'Speed & Timer',
    summary:
      'Set your target WPM, choose whether slow hits pause your streak, and pick the round duration.',
  },
  {
    id: 'settings-progression',
    tab: 'settings',
    tabLabel: 'Settings',
    targetId: 'settings-progression',
    placement: 'top',
    title: 'Keyflow Progression',
    summary:
      'Pick your default mode, how many hits in a row master a key, and how long drill chunks are.',
  },
  {
    id: 'settings-keyboard',
    tab: 'settings',
    tabLabel: 'Settings',
    targetId: 'settings-keyboard',
    placement: 'top',
    title: 'Keyboard & Guidance',
    summary:
      'Choose from 9 keyboard layouts (Colemak, QWERTZ, Dvorak, Graphite, Neo2, and more), toggle Physical Key Emulation, or configure guidance.',
  },
];

export function clampTutorialStepIndex(index: number): number {
  if (TUTORIAL_STEPS.length === 0) return 0;
  return Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, Math.floor(index)));
}

export function shouldAutoStartTutorial(
  search: string,
  completedFlag: string | null
): boolean {
  const normalized = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(normalized);
  if (params.get('autostart') === '1') {
    return false;
  }
  return completedFlag !== '1';
}
