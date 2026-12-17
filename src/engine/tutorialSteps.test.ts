import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS } from './keyzen';
import {
  TUTORIAL_STEPS,
  clampTutorialStepIndex,
  shouldAutoStartTutorial,
} from './tutorialSteps';

test('DEFAULT_SETTINGS enables keyboard and animated hands by default', () => {
  assert.equal(DEFAULT_SETTINGS.showKeyboard, true);
  assert.equal(DEFAULT_SETTINGS.showHands, true);
});

test('TUTORIAL_STEPS covers Trainer, Key Mastery metrics/heatmap/table, and all Settings sections', () => {
  const ids = TUTORIAL_STEPS.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes('keyboard-and-hands'));
  assert.ok(ids.includes('mastery-metrics'));
  assert.ok(ids.includes('mastery-heatmap'));
  assert.ok(ids.includes('mastery-table'));
  assert.ok(ids.includes('settings-speed-timer'));
  assert.ok(ids.includes('settings-progression'));
  assert.ok(ids.includes('settings-keyboard'));

  for (const step of TUTORIAL_STEPS) {
    assert.ok(step.title.length > 0);
    assert.ok(step.summary.length > 0 && step.summary.length <= 180);
    assert.equal(step.summary.includes('—'), false);
    assert.ok(step.targetId.length > 0);
  }
});

test('clampTutorialStepIndex clamps out-of-bounds indices safely', () => {
  assert.equal(clampTutorialStepIndex(-4), 0);
  assert.equal(clampTutorialStepIndex(2.7), 2);
  assert.equal(clampTutorialStepIndex(999), TUTORIAL_STEPS.length - 1);
});

test('shouldAutoStartTutorial opens on first visit and honors skip flag or ?autostart=1', () => {
  assert.equal(shouldAutoStartTutorial('', null), true);
  assert.equal(shouldAutoStartTutorial('?foo=bar', null), true);
  assert.equal(shouldAutoStartTutorial('', '1'), false);
  assert.equal(shouldAutoStartTutorial('?autostart=1', null), false);
});
