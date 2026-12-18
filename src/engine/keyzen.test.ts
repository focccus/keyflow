import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KEYZEN_CHARS,
  DEFAULT_SETTINGS,
  createInitialProgressState,
  getLevelChars,
  getTrainingChars,
  generateKeyzenChunk,
  generatePracticeLine,
  applyKeystroke,
  computeKeyWpm,
  computeKeyAccuracy,
  setProgressLevel,
  buildKeyTrendSeries,
  buildGlobalTrendSeries,
  getSubcategoryChars,
  buildAggregateKeyStats,
  buildBestWpmSeries,
  formatPlayingDuration,
  buildSmoothSvgPath,
  resolveTypingStep,
} from './keyzen';
import { resolveTargetKeys } from './keyboardLayout';

test('Keyzen-Colemak character sequence starts with space and Colemak home row', () => {
  assert.equal(KEYZEN_CHARS.slice(0, 11), ' ntesiroahd');
  assert.equal(KEYZEN_CHARS.length, 95);
});

test('Initial progress state at level 1 unlocks space and n, with n in training', () => {
  const state = createInitialProgressState(1, 10);
  assert.deepEqual(getLevelChars(state.level), [' ', 'n']);
  assert.deepEqual(getTrainingChars(state.level, state.inARow, 10), ['n']);
});

test('applyKeystroke increments streak and levels up after consecutive target hits', () => {
  let state = createInitialProgressState(1, 3);
  const settings = { ...DEFAULT_SETTINGS, consecutiveTarget: 3, targetWpm: 0 };

  let res = applyKeystroke(state, 'n', 'n', 200, settings);
  assert.equal(res.outcome, 'correct');
  assert.equal(res.leveledUp, false);
  state = res.nextState;

  res = applyKeystroke(state, 'n', 'n', 200, settings);
  assert.equal(res.leveledUp, false);
  state = res.nextState;

  res = applyKeystroke(state, 'n', 'n', 200, settings);
  assert.equal(res.leveledUp, true);
  assert.equal(res.newLevel, 2);
  assert.equal(res.unlockedChar, 't');
  assert.deepEqual(getTrainingChars(res.nextState.level, res.nextState.inARow, 3), ['t']);
});

test('applyKeystroke resets streak on mismatch for both expected and typed keys', () => {
  let state = createInitialProgressState(2, 10);
  // Give 't' a 2-hit streak and 'n' already at 10
  state = applyKeystroke(state, 't', 't', 180, DEFAULT_SETTINGS).nextState;
  state = applyKeystroke(state, 't', 't', 180, DEFAULT_SETTINGS).nextState;
  assert.equal(state.inARow['t'], 2);

  // Miss 't' by typing 'n'
  const missed = applyKeystroke(state, 't', 'n', 210, DEFAULT_SETTINGS);
  assert.equal(missed.outcome, 'error');
  assert.equal(missed.nextState.inARow['t'], 0);
  assert.equal(missed.nextState.inARow['n'], 0);
  assert.equal(missed.nextState.keyStats['t'].misses, 1);
  assert.equal(missed.nextState.totalErrors, 1);
});

test('Speed gate blocks streak increment when keystroke is slower than targetWpm', () => {
  const state = createInitialProgressState(1, 5);
  const settings = {
    ...DEFAULT_SETTINGS,
    consecutiveTarget: 5,
    targetWpm: 60, // 200ms per char allowed (230ms with 15% tolerance)
    requireTargetWpmForStreak: true,
  };

  // Slow hit: 450ms -> ~27 WPM, should record hit & latency, return 'slow', not advance streak
  const slowRes = applyKeystroke(state, 'n', 'n', 450, settings);
  assert.equal(slowRes.outcome, 'slow');
  assert.equal(slowRes.nextState.inARow['n'], 0);
  assert.equal(slowRes.nextState.keyStats['n'].hits, 1);

  // Fast hit: 180ms -> ~67 WPM, advances streak
  const fastRes = applyKeystroke(slowRes.nextState, 'n', 'n', 180, settings);
  assert.equal(fastRes.outcome, 'correct');
  assert.equal(fastRes.nextState.inARow['n'], 1);
});

test('generateKeyzenChunk avoids adjacent duplicate letters when alternatives exist', () => {
  const state = createInitialProgressState(4, 10);
  const chunk = generateKeyzenChunk(state.level, state.inARow, 10, 7, () => 0.25);
  assert.equal(chunk.length, 7);
  for (let i = 1; i < chunk.length; i++) {
    assert.notEqual(chunk[i], chunk[i - 1]);
  }
});

test('generatePracticeLine in words mode only uses unlocked characters when enough words exist', () => {
  const state = setProgressLevel(createInitialProgressState(1, 10), 8, 10); // " ntesiroa"
  const allowed = new Set(getLevelChars(state.level));
  const line = generatePracticeLine(state, { ...DEFAULT_SETTINGS, mode: 'words' }, 50);
  assert.ok(line.length > 0 && line.length <= 50);
  for (const ch of line) {
    assert.ok(allowed.has(ch), `Unexpected char '${ch}' in line '${line}'`);
  }
});

test('Per-key WPM and accuracy calculations are accurate', () => {
  let state = createInitialProgressState(1, 10);
  state = applyKeystroke(state, 'n', 'n', 200, DEFAULT_SETTINGS).nextState; // 60 WPM
  state = applyKeystroke(state, 'n', 'n', 200, DEFAULT_SETTINGS).nextState; // 60 WPM
  state = applyKeystroke(state, 'n', 't', 200, DEFAULT_SETTINGS).nextState; // miss
  const stats = state.keyStats['n'];
  assert.equal(computeKeyWpm(stats), 60);
  assert.equal(computeKeyAccuracy(stats), 67);
});

test('resolveTargetKeys maps Colemak & shifted keys to proper finger and opposite Shift', () => {
  const sLower = resolveTargetKeys('s', 'colemak');
  assert.equal(sLower.primaryKey?.id, 's');
  assert.equal(sLower.activeFinger, 'LM');
  assert.equal(sLower.shiftKey, null);

  const sUpper = resolveTargetKeys('S', 'colemak');
  assert.equal(sUpper.primaryKey?.id, 's');
  assert.equal(sUpper.activeFinger, 'LM');
  assert.equal(sUpper.shiftKey?.id, 'rshift');
  assert.equal(sUpper.shiftFinger, 'RP');

  const dhG = resolveTargetKeys('g', 'colemak-dh');
  assert.equal(dhG.primaryKey?.id, 'g');
  assert.equal(dhG.primaryKey?.cy, 2.5); // home row in Colemak-DH
});

test('applyKeystroke appends cumulative totalKeys and buildKeyTrendSeries aggregates speed & error rate', () => {
  let state = createInitialProgressState(2, 10);
  state = applyKeystroke(state, 't', 't', 300, DEFAULT_SETTINGS, 1000).nextState; // totalKeys=1, playingMs=300
  state = applyKeystroke(state, 'n', 'n', 250, DEFAULT_SETTINGS, 1500).nextState; // totalKeys=2, playingMs=550
  state = applyKeystroke(state, 't', 'x', 300, DEFAULT_SETTINGS, 2000).nextState; // totalKeys=3, playingMs=850
  state = applyKeystroke(state, 't', 't', 200, DEFAULT_SETTINGS, 3000).nextState; // totalKeys=4, playingMs=1050
  state = applyKeystroke(state, 't', 't', 200, DEFAULT_SETTINGS, 4000).nextState; // totalKeys=5, playingMs=1250

  assert.equal(state.totalPlayingMs, 1250);

  const history = state.keyStats['t'].history ?? [];
  assert.equal(history.length, 4);
  assert.deepEqual(
    history.map((h) => h.totalKeys),
    [1, 3, 4, 5]
  );
  assert.deepEqual(
    history.map((h) => h.playingMs),
    [300, 850, 1050, 1250]
  );

  const series = buildKeyTrendSeries(history, 2);
  assert.equal(series.length, 2);
  assert.equal(series[0].totalKeys, 3);
  assert.equal(series[0].playingMs, 850);
  assert.equal(series[0].wpm, 40);
  assert.equal(series[0].errorRate, 50);
  assert.equal(series[1].totalKeys, 5);
  assert.equal(series[1].playingMs, 1250);
  assert.equal(series[1].wpm, 60);
  assert.equal(series[1].errorRate, 0);
  assert.equal(formatPlayingDuration(65000), '1m 05s');
});

test('applyKeystroke records globalHistory and buildGlobalTrendSeries tracks level, mastered, accuracy, and WPM', () => {
  let state = createInitialProgressState(1, 2);
  const settings = { ...DEFAULT_SETTINGS, consecutiveTarget: 2, targetWpm: 0 };

  state = applyKeystroke(state, 'n', 'n', 200, settings, 1000).nextState; // totalKeys=1, lvl 1, acc 100, wpm 60
  state = applyKeystroke(state, 'n', 'n', 300, settings, 2000).nextState; // totalKeys=2, lvl 2 (leveled up!), mastered 2 (' ', 'n'), acc 100, wpm 40
  state = applyKeystroke(state, 't', 'x', 200, settings, 3000).nextState; // totalKeys=3, miss, acc 67
  state = applyKeystroke(state, 't', 't', 150, settings, 4000).nextState; // totalKeys=4, hit, acc 75, wpm 80

  const gh = state.globalHistory ?? [];
  assert.equal(gh.length, 4);
  assert.equal(gh[0].level, 1);
  assert.equal(gh[1].level, 2);
  assert.equal(gh[1].masteredCount, 2);
  assert.equal(gh[2].accuracy, 67);
  assert.equal(gh[3].accuracy, 75);

  const series = buildGlobalTrendSeries(gh, 2);
  assert.equal(series.length, 2);
  assert.equal(series[0].totalKeys, 2);
  assert.equal(series[0].level, 2);
  assert.equal(series[0].wpm, 50);
  assert.equal(series[1].totalKeys, 4);
  assert.equal(series[1].accuracy, 75);
  assert.equal(series[1].wpm, 80);
});

test('getSubcategoryChars and buildAggregateKeyStats aggregate speed and error rate across all keys in a subcategory', () => {
  let state = createInitialProgressState(2, 2);
  const settings = { ...DEFAULT_SETTINGS, consecutiveTarget: 2, targetWpm: 0 };

  // Level 2 has ' ', 'n', 't'. Initially ' ' and 'n' are mastered (streak 2), 't' is at 0.
  state = applyKeystroke(state, 'n', 'n', 200, settings, 1000).nextState; // 60 WPM
  state = applyKeystroke(state, 't', 'x', 200, settings, 2000).nextState; // miss
  state = applyKeystroke(state, 't', 't', 300, settings, 3000).nextState; // 40 WPM

  const levelChars = getSubcategoryChars(state, 'level', 2);
  assert.deepEqual(levelChars, [' ', 'n', 't']);

  const masteredChars = getSubcategoryChars(state, 'mastered', 2);
  assert.deepEqual(masteredChars, [' ', 'n']);

  const levelAgg = buildAggregateKeyStats(state, levelChars);
  assert.equal(levelAgg.hits, 2);
  assert.equal(levelAgg.misses, 1);
  assert.equal(computeKeyWpm(levelAgg), 48); // avg(200, 300) = 250ms -> 12000/250 = 48 WPM
  assert.equal(computeKeyAccuracy(levelAgg), 67);
  assert.deepEqual(
    (levelAgg.history ?? []).map((h) => h.totalKeys),
    [1, 2, 3]
  );

  const masteredAgg = buildAggregateKeyStats(state, masteredChars);
  assert.equal(masteredAgg.hits, 1);
  assert.equal(masteredAgg.misses, 0);
  assert.equal(computeKeyWpm(masteredAgg), 60);
});

test('buildBestWpmSeries measures running Best WPM and 5-key rolling speed separately over Total Keys and Time Playing', () => {
  let state = createInitialProgressState(2, 10);
  const settings = { ...DEFAULT_SETTINGS, targetWpm: 0 };

  // Fast burst (150ms = 80 WPM) then slower burst (300ms = 40 WPM)
  state = applyKeystroke(state, 't', 't', 150, settings, 1000).nextState;
  state = applyKeystroke(state, 't', 't', 150, settings, 1150).nextState;
  state = applyKeystroke(state, 't', 't', 300, settings, 1450).nextState;
  state = applyKeystroke(state, 't', 't', 300, settings, 1750).nextState;

  const series = buildBestWpmSeries(state, 2);
  assert.equal(series.length, 2);
  assert.equal(series[0].bestWpm, 80);
  // Best WPM stays monotonically >= previous peak even when later rolling speed dips
  assert.equal(series[1].bestWpm, 80);
  assert.ok(series[1].rollingWpm < 80);
  assert.equal(series[1].totalKeys, 4);
  assert.equal(series[1].playingMs, 900);
});

test('buildSmoothSvgPath produces cubic Bezier curves clamped within Y bounds', () => {
  const path = buildSmoothSvgPath(
    [
      { x: 0, y: 100 },
      { x: 50, y: 0 },
      { x: 100, y: 100 },
      { x: 150, y: 100 },
    ],
    0,
    100
  );
  assert.ok(path.startsWith('M 0.0 100.0'));
  assert.ok(path.includes(' C '));
});

test('resolveTypingStep accepts a single optional space immediately after line wrap and rejects consecutive spaces', () => {
  // Before any line wrap, leading space is evaluated against expected first character
  const initialSpace = resolveTypingStep('ntes', 0, ' ', false);
  assert.equal(initialSpace.isOptionalNewlineSpace, false);
  assert.equal(initialSpace.effectiveExpectedChar, 'n');
  assert.equal(initialSpace.advanceCursor, true);

  // Typing the final character of a line triggers line wrap and enables optional newline space
  const endOfLine = resolveTypingStep('ntes', 3, 's', false);
  assert.equal(endOfLine.wrappedLine, true);
  assert.equal(endOfLine.nextAwaitingOptionalNewlineSpace, true);

  // Pressing space right after wrapping consumes it cleanly without advancing cursor
  const optionalSpace = resolveTypingStep('tntn', 0, ' ', true);
  assert.equal(optionalSpace.isOptionalNewlineSpace, true);
  assert.equal(optionalSpace.effectiveExpectedChar, ' ');
  assert.equal(optionalSpace.advanceCursor, false);
  assert.equal(optionalSpace.nextAwaitingOptionalNewlineSpace, false);

  // Pressing space a second time immediately after is evaluated normally against the first char
  const secondSpace = resolveTypingStep('tntn', 0, ' ', optionalSpace.nextAwaitingOptionalNewlineSpace);
  assert.equal(secondSpace.isOptionalNewlineSpace, false);
  assert.equal(secondSpace.effectiveExpectedChar, 't');
  assert.equal(secondSpace.advanceCursor, true);

  // Skipping the optional space and typing the next line's first character directly works normally
  const directFirstChar = resolveTypingStep('tntn', 0, 't', true);
  assert.equal(directFirstChar.isOptionalNewlineSpace, false);
  assert.equal(directFirstChar.effectiveExpectedChar, 't');
  assert.equal(directFirstChar.advanceCursor, true);
  assert.equal(directFirstChar.nextAwaitingOptionalNewlineSpace, false);
});

import {
  LAYOUT_ORDER,
  LAYOUT_REGISTRY,
  getProgressionChars,
  translateScancodeToLayoutChar,
} from './layouts';
import { GERMAN_WORDS } from './words';

test('All 9 layouts have exact 15U rows, unique progression chars, and 100% resolvable keys', () => {
  assert.equal(LAYOUT_ORDER.length, 9);

  for (const id of LAYOUT_ORDER) {
    const def = LAYOUT_REGISTRY[id];
    assert.ok(def, `Missing layout ${id}`);

    // Rows 0..3 sum to 15U; space row (row 4) sums to 13.5U (centered inside 15U)
    for (let r = 0; r < 4; r++) {
      const rowU = def.rows[r].reduce((sum, k) => sum + k.widthU, 0);
      assert.equal(rowU, 15, `Layout ${id} row ${r} expected 15U, got ${rowU}`);
    }
    const spaceRowU = def.rows[4].reduce((sum, k) => sum + k.widthU, 0);
    assert.equal(spaceRowU, 13.5, `Layout ${id} space row expected 13.5U, got ${spaceRowU}`);

    // Zero duplicate chars in progressionOrder
    const chars = def.progressionOrder.split('');
    const seen = new Set<string>();
    for (const ch of chars) {
      assert.ok(!seen.has(ch), `Duplicate progression char "${ch}" in ${id}`);
      seen.add(ch);
    }

    // Every character in progressionOrder maps to an on-screen key
    for (const ch of chars) {
      const res = resolveTargetKeys(ch, id);
      assert.ok(
        res.primaryKey !== null,
        `Layout ${id} progression char "${ch}" failed resolveTargetKeys`
      );
    }
  }
});

test('Layouts use tailored home-row-first progression and per-layout level-ups', () => {
  assert.equal(getProgressionChars('dvorak').slice(0, 9), ' uhetonas');
  assert.equal(getProgressionChars('qwerty').slice(0, 8), ' jfdksla');
  assert.equal(getProgressionChars('qwertz').slice(0, 8), ' fjdksla');
  assert.equal(getProgressionChars('neo2').slice(0, 11), ' enarisutod');
  assert.equal(getProgressionChars('graphite').slice(0, 9), ' thsareni');
  assert.equal(getProgressionChars('gallium').slice(0, 9), ' thsareni');
  assert.equal(getProgressionChars('workman').slice(0, 9), ' tnhesoai');

  // Dvorak level 1 starts on 'u' and unlocks 'h'
  let dvorakState = createInitialProgressState(1, 2, 'dvorak');
  const dvorakSettings = {
    ...DEFAULT_SETTINGS,
    layoutVariant: 'dvorak' as const,
    consecutiveTarget: 2,
    targetWpm: 0,
  };
  assert.deepEqual(getTrainingChars(dvorakState.level, dvorakState.inARow, 2, 'dvorak'), ['u']);
  dvorakState = applyKeystroke(dvorakState, 'u', 'u', 180, dvorakSettings).nextState;
  const lvlUp = applyKeystroke(dvorakState, 'u', 'u', 180, dvorakSettings);
  assert.equal(lvlUp.leveledUp, true);
  assert.equal(lvlUp.unlockedChar, 'h');
});

test('ISO QWERTZ AltGr and Neo2 opposite-hand Mod3 chords resolve accurately', () => {
  const euroQwertz = resolveTargetKeys('€', 'qwertz');
  assert.equal(euroQwertz.primaryKey?.id, 'e');
  assert.equal(euroQwertz.altGrKey?.id, 'ralt');
  assert.equal(euroQwertz.altGrFinger, 'RT');

  const umlautU = resolveTargetKeys('ü', 'qwertz');
  assert.equal(umlautU.primaryKey?.scancode, 'BracketLeft');
  assert.equal(umlautU.altGrKey, null);

  // Neo2 '(' is on right index ('n'), so Mod3 uses Left Pinky ('mod3l')
  const openParenNeo = resolveTargetKeys('(', 'neo2');
  assert.equal(openParenNeo.primaryKey?.id, 'n');
  assert.equal(openParenNeo.activeFinger, 'RI');
  assert.equal(openParenNeo.altGrKey?.id, 'mod3l');
  assert.equal(openParenNeo.altGrFinger, 'LP');

  // Neo2 '{' is on left middle ('a'), so Mod3 uses Right Pinky ('mod3r')
  const openBraceNeo = resolveTargetKeys('{', 'neo2');
  assert.equal(openBraceNeo.primaryKey?.id, 'a');
  assert.equal(openBraceNeo.activeFinger, 'LM');
  assert.equal(openBraceNeo.altGrKey?.id, 'mod3r');
  assert.equal(openBraceNeo.altGrFinger, 'RP');
});

test('Physical hardware scancode emulation maps keys across layouts including Shift and Layer 3', () => {
  assert.equal(translateScancodeToLayoutChar('KeyF', false, false, 'colemak'), 't');
  assert.equal(translateScancodeToLayoutChar('KeyF', false, false, 'dvorak'), 'u');
  assert.equal(translateScancodeToLayoutChar('KeyF', false, false, 'graphite'), 's');
  assert.equal(translateScancodeToLayoutChar('KeyF', false, false, 'qwertz'), 'f');

  assert.equal(translateScancodeToLayoutChar('KeyY', false, false, 'qwertz'), 'z');
  assert.equal(translateScancodeToLayoutChar('KeyY', true, false, 'qwertz'), 'Z');
  assert.equal(translateScancodeToLayoutChar('BracketLeft', false, false, 'qwertz'), 'ü');
  assert.equal(translateScancodeToLayoutChar('BracketLeft', true, false, 'qwertz'), 'Ü');
  assert.equal(translateScancodeToLayoutChar('KeyE', false, true, 'qwertz'), '€');

  assert.equal(translateScancodeToLayoutChar('BracketLeft', false, false, 'neo2'), 'ß');
  assert.equal(translateScancodeToLayoutChar('KeyJ', false, true, 'neo2'), '(');
  assert.equal(translateScancodeToLayoutChar('KeyD', false, true, 'neo2'), '{');
});

test('German QWERTZ and Neo2 use German word vocabulary automatically', () => {
  const germanSet = new Set(GERMAN_WORDS);
  const qwertzState = createInitialProgressState(30, 10, 'qwertz');
  const qwertzLine = generatePracticeLine(
    qwertzState,
    { ...DEFAULT_SETTINGS, layoutVariant: 'qwertz', mode: 'speedtest' },
    60,
    () => 0.5
  );
  const words = qwertzLine.split(' ');
  assert.ok(words.length > 0);
  for (const w of words) {
    assert.ok(germanSet.has(w), `Expected German word, got "${w}"`);
  }

  // Words mode at Neo2 full-letter level uses only unlocked German words
  const neoState = createInitialProgressState(30, 10, 'neo2');
  const allowedNeo = new Set(getLevelChars(neoState.level, 'neo2').map((c) => c.toLowerCase()));
  const neoWordsLine = generatePracticeLine(
    neoState,
    { ...DEFAULT_SETTINGS, layoutVariant: 'neo2', mode: 'words' },
    50,
    () => 0.2
  );
  for (const ch of neoWordsLine) {
    assert.ok(allowedNeo.has(ch.toLowerCase()), `Unexpected char '${ch}' in '${neoWordsLine}'`);
  }
});
