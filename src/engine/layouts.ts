import type { VocabularyLanguage } from './words';

export type FingerId =
  | 'LP' // Left Pinky
  | 'LR' // Left Ring
  | 'LM' // Left Middle
  | 'LI' // Left Index
  | 'LT' // Left Thumb
  | 'RT' // Right Thumb
  | 'RI' // Right Index
  | 'RM' // Right Middle
  | 'RR' // Right Ring
  | 'RP'; // Right Pinky

export type LayoutVariant =
  | 'colemak'
  | 'colemak-dh'
  | 'qwerty'
  | 'qwertz'
  | 'dvorak'
  | 'workman'
  | 'graphite'
  | 'gallium'
  | 'neo2';

export type LayoutFormFactor = 'ansi' | 'iso';

export type LayoutGroup =
  | 'Standard & Regional'
  | 'Classic Ergonomic'
  | 'Modern Optimized';

export interface RawKeySpec {
  id: string;
  scancode?: string;
  primary: string;
  shift?: string;
  altGr?: string;
  widthU?: number;
  finger: FingerId;
  isHome?: boolean;
  isModifier?: boolean;
  modifierRole?: 'lshift' | 'rshift' | 'altgr' | 'mod3l' | 'mod3r';
}

export interface KeyDefinition extends RawKeySpec {
  widthU: number;
  /** Center X in keyboard U-units (total width = 15U) */
  cx: number;
  /** Center Y in keyboard row units (0.5 .. 4.5) */
  cy: number;
}

export interface LayoutDefinition {
  id: LayoutVariant;
  name: string;
  shortName: string;
  group: LayoutGroup;
  formFactor: LayoutFormFactor;
  language: VocabularyLanguage;
  description: string;
  progressionOrder: string;
  rows: KeyDefinition[][];
}

function buildRows(rawRows: RawKeySpec[][]): KeyDefinition[][] {
  return rawRows.map((row, rowIndex) => {
    const totalRowU = row.reduce((acc, k) => acc + (k.widthU ?? 1), 0);
    // Center the bottom space row within the 15U grid
    let xCursor = rowIndex === 4 ? (15 - totalRowU) / 2 : 0;
    return row.map((spec) => {
      const widthU = spec.widthU ?? 1;
      const key: KeyDefinition = {
        ...spec,
        widthU,
        cx: xCursor + widthU / 2,
        cy: rowIndex + 0.5,
      };
      xCursor += widthU;
      return key;
    });
  });
}

const NUMBER_ROW_ANSI: RawKeySpec[] = [
  { id: 'backquote', scancode: 'Backquote', primary: '`', shift: '~', finger: 'LP' },
  { id: 'digit1', scancode: 'Digit1', primary: '1', shift: '!', finger: 'LP' },
  { id: 'digit2', scancode: 'Digit2', primary: '2', shift: '@', finger: 'LR' },
  { id: 'digit3', scancode: 'Digit3', primary: '3', shift: '#', finger: 'LM' },
  { id: 'digit4', scancode: 'Digit4', primary: '4', shift: '$', finger: 'LI' },
  { id: 'digit5', scancode: 'Digit5', primary: '5', shift: '%', finger: 'LI' },
  { id: 'digit6', scancode: 'Digit6', primary: '6', shift: '^', finger: 'RI' },
  { id: 'digit7', scancode: 'Digit7', primary: '7', shift: '&', finger: 'RI' },
  { id: 'digit8', scancode: 'Digit8', primary: '8', shift: '*', finger: 'RM' },
  { id: 'digit9', scancode: 'Digit9', primary: '9', shift: '(', finger: 'RR' },
  { id: 'digit0', scancode: 'Digit0', primary: '0', shift: ')', finger: 'RP' },
  { id: 'minus', scancode: 'Minus', primary: '-', shift: '_', finger: 'RP' },
  { id: 'equal', scancode: 'Equal', primary: '=', shift: '+', finger: 'RP' },
  { id: 'backspace', scancode: 'Backspace', primary: 'Backspace', widthU: 2, finger: 'RP', isModifier: true },
];

const NUMBER_ROW_DVORAK: RawKeySpec[] = [
  ...NUMBER_ROW_ANSI.slice(0, 11),
  { id: 'minus', scancode: 'Minus', primary: '[', shift: '{', finger: 'RP' },
  { id: 'equal', scancode: 'Equal', primary: ']', shift: '}', finger: 'RP' },
  NUMBER_ROW_ANSI[13],
];

const NUMBER_ROW_GRAPHITE: RawKeySpec[] = [
  ...NUMBER_ROW_ANSI.slice(0, 11),
  { id: 'minus', scancode: 'Minus', primary: '[', shift: '{', finger: 'RP' },
  { id: 'equal', scancode: 'Equal', primary: ']', shift: '}', finger: 'RP' },
  NUMBER_ROW_ANSI[13],
];

const NUMBER_ROW_QWERTZ_ISO: RawKeySpec[] = [
  { id: 'backquote', scancode: 'Backquote', primary: '^', shift: '°', finger: 'LP' },
  { id: 'digit1', scancode: 'Digit1', primary: '1', shift: '!', finger: 'LP' },
  { id: 'digit2', scancode: 'Digit2', primary: '2', shift: '"', altGr: '²', finger: 'LR' },
  { id: 'digit3', scancode: 'Digit3', primary: '3', shift: '§', altGr: '³', finger: 'LM' },
  { id: 'digit4', scancode: 'Digit4', primary: '4', shift: '$', finger: 'LI' },
  { id: 'digit5', scancode: 'Digit5', primary: '5', shift: '%', finger: 'LI' },
  { id: 'digit6', scancode: 'Digit6', primary: '6', shift: '&', finger: 'RI' },
  { id: 'digit7', scancode: 'Digit7', primary: '7', shift: '/', altGr: '{', finger: 'RI' },
  { id: 'digit8', scancode: 'Digit8', primary: '8', shift: '(', altGr: '[', finger: 'RM' },
  { id: 'digit9', scancode: 'Digit9', primary: '9', shift: ')', altGr: ']', finger: 'RR' },
  { id: 'digit0', scancode: 'Digit0', primary: '0', shift: '=', altGr: '}', finger: 'RP' },
  { id: 'minus', scancode: 'Minus', primary: 'ß', shift: '?', altGr: '\\', finger: 'RP' },
  { id: 'equal', scancode: 'Equal', primary: '´', shift: '`', finger: 'RP' },
  { id: 'backspace', scancode: 'Backspace', primary: 'Backspace', widthU: 2, finger: 'RP', isModifier: true },
];

const NUMBER_ROW_NEO2_ISO: RawKeySpec[] = [
  { id: 'backquote', scancode: 'Backquote', primary: '^', shift: 'ˇ', finger: 'LP' },
  { id: 'digit1', scancode: 'Digit1', primary: '1', shift: '°', finger: 'LP' },
  { id: 'digit2', scancode: 'Digit2', primary: '2', shift: '§', finger: 'LR' },
  { id: 'digit3', scancode: 'Digit3', primary: '3', shift: 'ℓ', finger: 'LM' },
  { id: 'digit4', scancode: 'Digit4', primary: '4', shift: '»', finger: 'LI' },
  { id: 'digit5', scancode: 'Digit5', primary: '5', shift: '«', finger: 'LI' },
  { id: 'digit6', scancode: 'Digit6', primary: '6', shift: '$', finger: 'RI' },
  { id: 'digit7', scancode: 'Digit7', primary: '7', shift: '€', finger: 'RI' },
  { id: 'digit8', scancode: 'Digit8', primary: '8', shift: '„', finger: 'RM' },
  { id: 'digit9', scancode: 'Digit9', primary: '9', shift: '“', finger: 'RR' },
  { id: 'digit0', scancode: 'Digit0', primary: '0', shift: '”', finger: 'RP' },
  { id: 'minus', scancode: 'Minus', primary: '-', shift: '—', finger: 'RP' },
  { id: 'equal', scancode: 'Equal', primary: '¸', shift: '´', finger: 'RP' },
  { id: 'backspace', scancode: 'Backspace', primary: 'Backspace', widthU: 2, finger: 'RP', isModifier: true },
];

const SPACE_ROW_ANSI: RawKeySpec[] = [
  { id: 'lctrl', scancode: 'ControlLeft', primary: 'Ctrl', widthU: 1.5, finger: 'LP', isModifier: true },
  { id: 'lalt', scancode: 'AltLeft', primary: 'Alt', widthU: 1.5, finger: 'LT', isModifier: true },
  { id: 'space', scancode: 'Space', primary: ' ', widthU: 7.5, finger: 'RT' },
  { id: 'ralt', scancode: 'AltRight', primary: 'Alt', widthU: 1.5, finger: 'RT', isModifier: true },
  { id: 'rctrl', scancode: 'ControlRight', primary: 'Ctrl', widthU: 1.5, finger: 'RP', isModifier: true },
];

const SPACE_ROW_ISO: RawKeySpec[] = [
  { id: 'lctrl', scancode: 'ControlLeft', primary: 'Ctrl', widthU: 1.5, finger: 'LP', isModifier: true },
  { id: 'lalt', scancode: 'AltLeft', primary: 'Alt', widthU: 1.5, finger: 'LT', isModifier: true },
  { id: 'space', scancode: 'Space', primary: ' ', widthU: 7.5, finger: 'RT' },
  { id: 'ralt', scancode: 'AltRight', primary: 'AltGr', widthU: 1.5, finger: 'RT', isModifier: true, modifierRole: 'altgr' },
  { id: 'rctrl', scancode: 'ControlRight', primary: 'Ctrl', widthU: 1.5, finger: 'RP', isModifier: true },
];

// Colemak Standard
const COLEMAK_ROWS = buildRows([
  NUMBER_ROW_ANSI,
  [
    { id: 'tab', scancode: 'Tab', primary: 'Tab', widthU: 1.5, finger: 'LP', isModifier: true },
    { id: 'q', scancode: 'KeyQ', primary: 'Q', finger: 'LP' },
    { id: 'w', scancode: 'KeyW', primary: 'W', finger: 'LR' },
    { id: 'f', scancode: 'KeyE', primary: 'F', finger: 'LM' },
    { id: 'p', scancode: 'KeyR', primary: 'P', finger: 'LI' },
    { id: 'g', scancode: 'KeyT', primary: 'G', finger: 'LI' },
    { id: 'j', scancode: 'KeyY', primary: 'J', finger: 'RI' },
    { id: 'l', scancode: 'KeyU', primary: 'L', finger: 'RI' },
    { id: 'u', scancode: 'KeyI', primary: 'U', finger: 'RM' },
    { id: 'y', scancode: 'KeyO', primary: 'Y', finger: 'RR' },
    { id: 'semicolon', scancode: 'KeyP', primary: ';', shift: ':', finger: 'RP' },
    { id: 'bracketleft', scancode: 'BracketLeft', primary: '[', shift: '{', finger: 'RP' },
    { id: 'bracketright', scancode: 'BracketRight', primary: ']', shift: '}', finger: 'RP' },
    { id: 'backslash', scancode: 'Backslash', primary: '\\', shift: '|', widthU: 1.5, finger: 'RP' },
  ],
  [
    { id: 'caps', scancode: 'CapsLock', primary: 'Caps', widthU: 1.75, finger: 'LP', isModifier: true },
    { id: 'a', scancode: 'KeyA', primary: 'A', finger: 'LP' },
    { id: 'r', scancode: 'KeyS', primary: 'R', finger: 'LR' },
    { id: 's', scancode: 'KeyD', primary: 'S', finger: 'LM' },
    { id: 't', scancode: 'KeyF', primary: 'T', finger: 'LI', isHome: true },
    { id: 'd', scancode: 'KeyG', primary: 'D', finger: 'LI' },
    { id: 'h', scancode: 'KeyH', primary: 'H', finger: 'RI' },
    { id: 'n', scancode: 'KeyJ', primary: 'N', finger: 'RI', isHome: true },
    { id: 'e', scancode: 'KeyK', primary: 'E', finger: 'RM' },
    { id: 'i', scancode: 'KeyL', primary: 'I', finger: 'RR' },
    { id: 'o', scancode: 'Semicolon', primary: 'O', finger: 'RP' },
    { id: 'quote', scancode: 'Quote', primary: "'", shift: '"', finger: 'RP' },
    { id: 'enter', scancode: 'Enter', primary: 'Enter', widthU: 2.25, finger: 'RP', isModifier: true },
  ],
  [
    { id: 'lshift', scancode: 'ShiftLeft', primary: 'Shift', widthU: 2.25, finger: 'LP', isModifier: true, modifierRole: 'lshift' },
    { id: 'z', scancode: 'KeyZ', primary: 'Z', finger: 'LP' },
    { id: 'x', scancode: 'KeyX', primary: 'X', finger: 'LR' },
    { id: 'c', scancode: 'KeyC', primary: 'C', finger: 'LM' },
    { id: 'v', scancode: 'KeyV', primary: 'V', finger: 'LI' },
    { id: 'b', scancode: 'KeyB', primary: 'B', finger: 'LI' },
    { id: 'k', scancode: 'KeyN', primary: 'K', finger: 'RI' },
    { id: 'm', scancode: 'KeyM', primary: 'M', finger: 'RI' },
    { id: 'comma', scancode: 'Comma', primary: ',', shift: '<', finger: 'RM' },
    { id: 'period', scancode: 'Period', primary: '.', shift: '>', finger: 'RR' },
    { id: 'slash', scancode: 'Slash', primary: '/', shift: '?', finger: 'RP' },
    { id: 'rshift', scancode: 'ShiftRight', primary: 'Shift', widthU: 2.75, finger: 'RP', isModifier: true, modifierRole: 'rshift' },
  ],
  SPACE_ROW_ANSI,
]);

// Colemak Mod-DH
const COLEMAK_DH_ROWS = buildRows([
  NUMBER_ROW_ANSI,
  [
    { id: 'tab', scancode: 'Tab', primary: 'Tab', widthU: 1.5, finger: 'LP', isModifier: true },
    { id: 'q', scancode: 'KeyQ', primary: 'Q', finger: 'LP' },
    { id: 'w', scancode: 'KeyW', primary: 'W', finger: 'LR' },
    { id: 'f', scancode: 'KeyE', primary: 'F', finger: 'LM' },
    { id: 'p', scancode: 'KeyR', primary: 'P', finger: 'LI' },
    { id: 'b', scancode: 'KeyT', primary: 'B', finger: 'LI' },
    { id: 'j', scancode: 'KeyY', primary: 'J', finger: 'RI' },
    { id: 'l', scancode: 'KeyU', primary: 'L', finger: 'RI' },
    { id: 'u', scancode: 'KeyI', primary: 'U', finger: 'RM' },
    { id: 'y', scancode: 'KeyO', primary: 'Y', finger: 'RR' },
    { id: 'semicolon', scancode: 'KeyP', primary: ';', shift: ':', finger: 'RP' },
    { id: 'bracketleft', scancode: 'BracketLeft', primary: '[', shift: '{', finger: 'RP' },
    { id: 'bracketright', scancode: 'BracketRight', primary: ']', shift: '}', finger: 'RP' },
    { id: 'backslash', scancode: 'Backslash', primary: '\\', shift: '|', widthU: 1.5, finger: 'RP' },
  ],
  [
    { id: 'caps', scancode: 'CapsLock', primary: 'Caps', widthU: 1.75, finger: 'LP', isModifier: true },
    { id: 'a', scancode: 'KeyA', primary: 'A', finger: 'LP' },
    { id: 'r', scancode: 'KeyS', primary: 'R', finger: 'LR' },
    { id: 's', scancode: 'KeyD', primary: 'S', finger: 'LM' },
    { id: 't', scancode: 'KeyF', primary: 'T', finger: 'LI', isHome: true },
    { id: 'g', scancode: 'KeyG', primary: 'G', finger: 'LI' },
    { id: 'm', scancode: 'KeyH', primary: 'M', finger: 'RI' },
    { id: 'n', scancode: 'KeyJ', primary: 'N', finger: 'RI', isHome: true },
    { id: 'e', scancode: 'KeyK', primary: 'E', finger: 'RM' },
    { id: 'i', scancode: 'KeyL', primary: 'I', finger: 'RR' },
    { id: 'o', scancode: 'Semicolon', primary: 'O', finger: 'RP' },
    { id: 'quote', scancode: 'Quote', primary: "'", shift: '"', finger: 'RP' },
    { id: 'enter', scancode: 'Enter', primary: 'Enter', widthU: 2.25, finger: 'RP', isModifier: true },
  ],
  [
    { id: 'lshift', scancode: 'ShiftLeft', primary: 'Shift', widthU: 2.25, finger: 'LP', isModifier: true, modifierRole: 'lshift' },
    { id: 'x', scancode: 'KeyZ', primary: 'X', finger: 'LP' },
    { id: 'c', scancode: 'KeyX', primary: 'C', finger: 'LR' },
    { id: 'd', scancode: 'KeyC', primary: 'D', finger: 'LM' },
    { id: 'v', scancode: 'KeyV', primary: 'V', finger: 'LI' },
    { id: 'z', scancode: 'KeyB', primary: 'Z', finger: 'LI' },
    { id: 'k', scancode: 'KeyN', primary: 'K', finger: 'RI' },
    { id: 'h', scancode: 'KeyM', primary: 'H', finger: 'RI' },
    { id: 'comma', scancode: 'Comma', primary: ',', shift: '<', finger: 'RM' },
    { id: 'period', scancode: 'Period', primary: '.', shift: '>', finger: 'RR' },
    { id: 'slash', scancode: 'Slash', primary: '/', shift: '?', finger: 'RP' },
    { id: 'rshift', scancode: 'ShiftRight', primary: 'Shift', widthU: 2.75, finger: 'RP', isModifier: true, modifierRole: 'rshift' },
  ],
  SPACE_ROW_ANSI,
]);

// US QWERTY
const QWERTY_ROWS = buildRows([
  NUMBER_ROW_ANSI,
  [
    { id: 'tab', scancode: 'Tab', primary: 'Tab', widthU: 1.5, finger: 'LP', isModifier: true },
    { id: 'q', scancode: 'KeyQ', primary: 'Q', finger: 'LP' },
    { id: 'w', scancode: 'KeyW', primary: 'W', finger: 'LR' },
    { id: 'e', scancode: 'KeyE', primary: 'E', finger: 'LM' },
    { id: 'r', scancode: 'KeyR', primary: 'R', finger: 'LI' },
    { id: 't', scancode: 'KeyT', primary: 'T', finger: 'LI' },
    { id: 'y', scancode: 'KeyY', primary: 'Y', finger: 'RI' },
    { id: 'u', scancode: 'KeyU', primary: 'U', finger: 'RI' },
    { id: 'i', scancode: 'KeyI', primary: 'I', finger: 'RM' },
    { id: 'o', scancode: 'KeyO', primary: 'O', finger: 'RR' },
    { id: 'p', scancode: 'KeyP', primary: 'P', finger: 'RP' },
    { id: 'bracketleft', scancode: 'BracketLeft', primary: '[', shift: '{', finger: 'RP' },
    { id: 'bracketright', scancode: 'BracketRight', primary: ']', shift: '}', finger: 'RP' },
    { id: 'backslash', scancode: 'Backslash', primary: '\\', shift: '|', widthU: 1.5, finger: 'RP' },
  ],
  [
    { id: 'caps', scancode: 'CapsLock', primary: 'Caps', widthU: 1.75, finger: 'LP', isModifier: true },
    { id: 'a', scancode: 'KeyA', primary: 'A', finger: 'LP' },
    { id: 's', scancode: 'KeyS', primary: 'S', finger: 'LR' },
    { id: 'd', scancode: 'KeyD', primary: 'D', finger: 'LM' },
    { id: 'f', scancode: 'KeyF', primary: 'F', finger: 'LI', isHome: true },
    { id: 'g', scancode: 'KeyG', primary: 'G', finger: 'LI' },
    { id: 'h', scancode: 'KeyH', primary: 'H', finger: 'RI' },
    { id: 'j', scancode: 'KeyJ', primary: 'J', finger: 'RI', isHome: true },
    { id: 'k', scancode: 'KeyK', primary: 'K', finger: 'RM' },
    { id: 'l', scancode: 'KeyL', primary: 'L', finger: 'RR' },
    { id: 'semicolon', scancode: 'Semicolon', primary: ';', shift: ':', finger: 'RP' },
    { id: 'quote', scancode: 'Quote', primary: "'", shift: '"', finger: 'RP' },
    { id: 'enter', scancode: 'Enter', primary: 'Enter', widthU: 2.25, finger: 'RP', isModifier: true },
  ],
  [
    { id: 'lshift', scancode: 'ShiftLeft', primary: 'Shift', widthU: 2.25, finger: 'LP', isModifier: true, modifierRole: 'lshift' },
    { id: 'z', scancode: 'KeyZ', primary: 'Z', finger: 'LP' },
    { id: 'x', scancode: 'KeyX', primary: 'X', finger: 'LR' },
    { id: 'c', scancode: 'KeyC', primary: 'C', finger: 'LM' },
    { id: 'v', scancode: 'KeyV', primary: 'V', finger: 'LI' },
    { id: 'b', scancode: 'KeyB', primary: 'B', finger: 'LI' },
    { id: 'n', scancode: 'KeyN', primary: 'N', finger: 'RI' },
    { id: 'm', scancode: 'KeyM', primary: 'M', finger: 'RI' },
    { id: 'comma', scancode: 'Comma', primary: ',', shift: '<', finger: 'RM' },
    { id: 'period', scancode: 'Period', primary: '.', shift: '>', finger: 'RR' },
    { id: 'slash', scancode: 'Slash', primary: '/', shift: '?', finger: 'RP' },
    { id: 'rshift', scancode: 'ShiftRight', primary: 'Shift', widthU: 2.75, finger: 'RP', isModifier: true, modifierRole: 'rshift' },
  ],
  SPACE_ROW_ANSI,
]);

// German QWERTZ (ISO)
const QWERTZ_ROWS = buildRows([
  NUMBER_ROW_QWERTZ_ISO,
  [
    { id: 'tab', scancode: 'Tab', primary: 'Tab', widthU: 1.5, finger: 'LP', isModifier: true },
    { id: 'q', scancode: 'KeyQ', primary: 'Q', altGr: '@', finger: 'LP' },
    { id: 'w', scancode: 'KeyW', primary: 'W', finger: 'LR' },
    { id: 'e', scancode: 'KeyE', primary: 'E', altGr: '€', finger: 'LM' },
    { id: 'r', scancode: 'KeyR', primary: 'R', finger: 'LI' },
    { id: 't', scancode: 'KeyT', primary: 'T', finger: 'LI' },
    { id: 'z', scancode: 'KeyY', primary: 'Z', finger: 'RI' },
    { id: 'u', scancode: 'KeyU', primary: 'U', finger: 'RI' },
    { id: 'i', scancode: 'KeyI', primary: 'I', finger: 'RM' },
    { id: 'o', scancode: 'KeyO', primary: 'O', finger: 'RR' },
    { id: 'p', scancode: 'KeyP', primary: 'P', finger: 'RP' },
    { id: 'udieresis', scancode: 'BracketLeft', primary: 'Ü', finger: 'RP' },
    { id: 'plus', scancode: 'BracketRight', primary: '+', shift: '*', altGr: '~', finger: 'RP' },
    { id: 'enter-top', scancode: 'EnterTopVisual', primary: 'Enter', widthU: 1.5, finger: 'RP', isModifier: true },
  ],
  [
    { id: 'caps', scancode: 'CapsLock', primary: 'Caps', widthU: 1.75, finger: 'LP', isModifier: true },
    { id: 'a', scancode: 'KeyA', primary: 'A', finger: 'LP' },
    { id: 's', scancode: 'KeyS', primary: 'S', finger: 'LR' },
    { id: 'd', scancode: 'KeyD', primary: 'D', finger: 'LM' },
    { id: 'f', scancode: 'KeyF', primary: 'F', finger: 'LI', isHome: true },
    { id: 'g', scancode: 'KeyG', primary: 'G', finger: 'LI' },
    { id: 'h', scancode: 'KeyH', primary: 'H', finger: 'RI' },
    { id: 'j', scancode: 'KeyJ', primary: 'J', finger: 'RI', isHome: true },
    { id: 'k', scancode: 'KeyK', primary: 'K', finger: 'RM' },
    { id: 'l', scancode: 'KeyL', primary: 'L', finger: 'RR' },
    { id: 'odieresis', scancode: 'Semicolon', primary: 'Ö', finger: 'RP' },
    { id: 'adieresis', scancode: 'Quote', primary: 'Ä', finger: 'RP' },
    { id: 'numbersign', scancode: 'Backslash', primary: '#', shift: "'", finger: 'RP' },
    { id: 'enter', scancode: 'Enter', primary: '↵', widthU: 1.25, finger: 'RP', isModifier: true },
  ],
  [
    { id: 'lshift', scancode: 'ShiftLeft', primary: 'Shift', widthU: 1.25, finger: 'LP', isModifier: true, modifierRole: 'lshift' },
    { id: 'iso-lt', scancode: 'IntlBackslash', primary: '<', shift: '>', altGr: '|', finger: 'LP' },
    { id: 'y', scancode: 'KeyZ', primary: 'Y', finger: 'LP' },
    { id: 'x', scancode: 'KeyX', primary: 'X', finger: 'LR' },
    { id: 'c', scancode: 'KeyC', primary: 'C', finger: 'LM' },
    { id: 'v', scancode: 'KeyV', primary: 'V', finger: 'LI' },
    { id: 'b', scancode: 'KeyB', primary: 'B', finger: 'LI' },
    { id: 'n', scancode: 'KeyN', primary: 'N', finger: 'RI' },
    { id: 'm', scancode: 'KeyM', primary: 'M', altGr: 'µ', finger: 'RI' },
    { id: 'comma', scancode: 'Comma', primary: ',', shift: ';', finger: 'RM' },
    { id: 'period', scancode: 'Period', primary: '.', shift: ':', finger: 'RR' },
    { id: 'minus-de', scancode: 'Slash', primary: '-', shift: '_', finger: 'RP' },
    { id: 'rshift', scancode: 'ShiftRight', primary: 'Shift', widthU: 2.75, finger: 'RP', isModifier: true, modifierRole: 'rshift' },
  ],
  SPACE_ROW_ISO,
]);

// US Dvorak
const DVORAK_ROWS = buildRows([
  NUMBER_ROW_DVORAK,
  [
    { id: 'tab', scancode: 'Tab', primary: 'Tab', widthU: 1.5, finger: 'LP', isModifier: true },
    { id: 'quote', scancode: 'KeyQ', primary: "'", shift: '"', finger: 'LP' },
    { id: 'comma', scancode: 'KeyW', primary: ',', shift: '<', finger: 'LR' },
    { id: 'period', scancode: 'KeyE', primary: '.', shift: '>', finger: 'LM' },
    { id: 'p', scancode: 'KeyR', primary: 'P', finger: 'LI' },
    { id: 'y', scancode: 'KeyT', primary: 'Y', finger: 'LI' },
    { id: 'f', scancode: 'KeyY', primary: 'F', finger: 'RI' },
    { id: 'g', scancode: 'KeyU', primary: 'G', finger: 'RI' },
    { id: 'c', scancode: 'KeyI', primary: 'C', finger: 'RM' },
    { id: 'r', scancode: 'KeyO', primary: 'R', finger: 'RR' },
    { id: 'l', scancode: 'KeyP', primary: 'L', finger: 'RP' },
    { id: 'slash', scancode: 'BracketLeft', primary: '/', shift: '?', finger: 'RP' },
    { id: 'equal', scancode: 'BracketRight', primary: '=', shift: '+', finger: 'RP' },
    { id: 'backslash', scancode: 'Backslash', primary: '\\', shift: '|', widthU: 1.5, finger: 'RP' },
  ],
  [
    { id: 'caps', scancode: 'CapsLock', primary: 'Caps', widthU: 1.75, finger: 'LP', isModifier: true },
    { id: 'a', scancode: 'KeyA', primary: 'A', finger: 'LP' },
    { id: 'o', scancode: 'KeyS', primary: 'O', finger: 'LR' },
    { id: 'e', scancode: 'KeyD', primary: 'E', finger: 'LM' },
    { id: 'u', scancode: 'KeyF', primary: 'U', finger: 'LI', isHome: true },
    { id: 'i', scancode: 'KeyG', primary: 'I', finger: 'LI' },
    { id: 'd', scancode: 'KeyH', primary: 'D', finger: 'RI' },
    { id: 'h', scancode: 'KeyJ', primary: 'H', finger: 'RI', isHome: true },
    { id: 't', scancode: 'KeyK', primary: 'T', finger: 'RM' },
    { id: 'n', scancode: 'KeyL', primary: 'N', finger: 'RR' },
    { id: 's', scancode: 'Semicolon', primary: 'S', finger: 'RP' },
    { id: 'minus', scancode: 'Quote', primary: '-', shift: '_', finger: 'RP' },
    { id: 'enter', scancode: 'Enter', primary: 'Enter', widthU: 2.25, finger: 'RP', isModifier: true },
  ],
  [
    { id: 'lshift', scancode: 'ShiftLeft', primary: 'Shift', widthU: 2.25, finger: 'LP', isModifier: true, modifierRole: 'lshift' },
    { id: 'semicolon', scancode: 'KeyZ', primary: ';', shift: ':', finger: 'LP' },
    { id: 'q', scancode: 'KeyX', primary: 'Q', finger: 'LR' },
    { id: 'j', scancode: 'KeyC', primary: 'J', finger: 'LM' },
    { id: 'k', scancode: 'KeyV', primary: 'K', finger: 'LI' },
    { id: 'x', scancode: 'KeyB', primary: 'X', finger: 'LI' },
    { id: 'b', scancode: 'KeyN', primary: 'B', finger: 'RI' },
    { id: 'm', scancode: 'KeyM', primary: 'M', finger: 'RI' },
    { id: 'w', scancode: 'Comma', primary: 'W', finger: 'RM' },
    { id: 'v', scancode: 'Period', primary: 'V', finger: 'RR' },
    { id: 'z', scancode: 'Slash', primary: 'Z', finger: 'RP' },
    { id: 'rshift', scancode: 'ShiftRight', primary: 'Shift', widthU: 2.75, finger: 'RP', isModifier: true, modifierRole: 'rshift' },
  ],
  SPACE_ROW_ANSI,
]);

// Workman
const WORKMAN_ROWS = buildRows([
  NUMBER_ROW_ANSI,
  [
    { id: 'tab', scancode: 'Tab', primary: 'Tab', widthU: 1.5, finger: 'LP', isModifier: true },
    { id: 'q', scancode: 'KeyQ', primary: 'Q', finger: 'LP' },
    { id: 'd', scancode: 'KeyW', primary: 'D', finger: 'LR' },
    { id: 'r', scancode: 'KeyE', primary: 'R', finger: 'LM' },
    { id: 'w', scancode: 'KeyR', primary: 'W', finger: 'LI' },
    { id: 'b', scancode: 'KeyT', primary: 'B', finger: 'LI' },
    { id: 'j', scancode: 'KeyY', primary: 'J', finger: 'RI' },
    { id: 'f', scancode: 'KeyU', primary: 'F', finger: 'RI' },
    { id: 'u', scancode: 'KeyI', primary: 'U', finger: 'RM' },
    { id: 'p', scancode: 'KeyO', primary: 'P', finger: 'RR' },
    { id: 'semicolon', scancode: 'KeyP', primary: ';', shift: ':', finger: 'RP' },
    { id: 'bracketleft', scancode: 'BracketLeft', primary: '[', shift: '{', finger: 'RP' },
    { id: 'bracketright', scancode: 'BracketRight', primary: ']', shift: '}', finger: 'RP' },
    { id: 'backslash', scancode: 'Backslash', primary: '\\', shift: '|', widthU: 1.5, finger: 'RP' },
  ],
  [
    { id: 'caps', scancode: 'CapsLock', primary: 'Caps', widthU: 1.75, finger: 'LP', isModifier: true },
    { id: 'a', scancode: 'KeyA', primary: 'A', finger: 'LP' },
    { id: 's', scancode: 'KeyS', primary: 'S', finger: 'LR' },
    { id: 'h', scancode: 'KeyD', primary: 'H', finger: 'LM' },
    { id: 't', scancode: 'KeyF', primary: 'T', finger: 'LI', isHome: true },
    { id: 'g', scancode: 'KeyG', primary: 'G', finger: 'LI' },
    { id: 'y', scancode: 'KeyH', primary: 'Y', finger: 'RI' },
    { id: 'n', scancode: 'KeyJ', primary: 'N', finger: 'RI', isHome: true },
    { id: 'e', scancode: 'KeyK', primary: 'E', finger: 'RM' },
    { id: 'o', scancode: 'KeyL', primary: 'O', finger: 'RR' },
    { id: 'i', scancode: 'Semicolon', primary: 'I', finger: 'RP' },
    { id: 'quote', scancode: 'Quote', primary: "'", shift: '"', finger: 'RP' },
    { id: 'enter', scancode: 'Enter', primary: 'Enter', widthU: 2.25, finger: 'RP', isModifier: true },
  ],
  [
    { id: 'lshift', scancode: 'ShiftLeft', primary: 'Shift', widthU: 2.25, finger: 'LP', isModifier: true, modifierRole: 'lshift' },
    { id: 'z', scancode: 'KeyZ', primary: 'Z', finger: 'LP' },
    { id: 'x', scancode: 'KeyX', primary: 'X', finger: 'LR' },
    { id: 'm', scancode: 'KeyC', primary: 'M', finger: 'LM' },
    { id: 'c', scancode: 'KeyV', primary: 'C', finger: 'LI' },
    { id: 'v', scancode: 'KeyB', primary: 'V', finger: 'LI' },
    { id: 'k', scancode: 'KeyN', primary: 'K', finger: 'RI' },
    { id: 'l', scancode: 'KeyM', primary: 'L', finger: 'RI' },
    { id: 'comma', scancode: 'Comma', primary: ',', shift: '<', finger: 'RM' },
    { id: 'period', scancode: 'Period', primary: '.', shift: '>', finger: 'RR' },
    { id: 'slash', scancode: 'Slash', primary: '/', shift: '?', finger: 'RP' },
    { id: 'rshift', scancode: 'ShiftRight', primary: 'Shift', widthU: 2.75, finger: 'RP', isModifier: true, modifierRole: 'rshift' },
  ],
  SPACE_ROW_ANSI,
]);

// Graphite
const GRAPHITE_ROWS = buildRows([
  NUMBER_ROW_GRAPHITE,
  [
    { id: 'tab', scancode: 'Tab', primary: 'Tab', widthU: 1.5, finger: 'LP', isModifier: true },
    { id: 'b', scancode: 'KeyQ', primary: 'B', finger: 'LP' },
    { id: 'l', scancode: 'KeyW', primary: 'L', finger: 'LR' },
    { id: 'd', scancode: 'KeyE', primary: 'D', finger: 'LM' },
    { id: 'w', scancode: 'KeyR', primary: 'W', finger: 'LI' },
    { id: 'z', scancode: 'KeyT', primary: 'Z', finger: 'LI' },
    { id: 'quote', scancode: 'KeyY', primary: "'", shift: '_', finger: 'RI' },
    { id: 'f', scancode: 'KeyU', primary: 'F', finger: 'RI' },
    { id: 'o', scancode: 'KeyI', primary: 'O', finger: 'RM' },
    { id: 'u', scancode: 'KeyO', primary: 'U', finger: 'RR' },
    { id: 'j', scancode: 'KeyP', primary: 'J', finger: 'RP' },
    { id: 'semicolon', scancode: 'BracketLeft', primary: ';', shift: ':', finger: 'RP' },
    { id: 'equal', scancode: 'BracketRight', primary: '=', shift: '+', finger: 'RP' },
    { id: 'backslash', scancode: 'Backslash', primary: '\\', shift: '|', widthU: 1.5, finger: 'RP' },
  ],
  [
    { id: 'caps', scancode: 'CapsLock', primary: 'Caps', widthU: 1.75, finger: 'LP', isModifier: true },
    { id: 'n', scancode: 'KeyA', primary: 'N', finger: 'LP' },
    { id: 'r', scancode: 'KeyS', primary: 'R', finger: 'LR' },
    { id: 't', scancode: 'KeyD', primary: 'T', finger: 'LM' },
    { id: 's', scancode: 'KeyF', primary: 'S', finger: 'LI', isHome: true },
    { id: 'g', scancode: 'KeyG', primary: 'G', finger: 'LI' },
    { id: 'y', scancode: 'KeyH', primary: 'Y', finger: 'RI' },
    { id: 'h', scancode: 'KeyJ', primary: 'H', finger: 'RI', isHome: true },
    { id: 'a', scancode: 'KeyK', primary: 'A', finger: 'RM' },
    { id: 'e', scancode: 'KeyL', primary: 'E', finger: 'RR' },
    { id: 'i', scancode: 'Semicolon', primary: 'I', finger: 'RP' },
    { id: 'comma', scancode: 'Quote', primary: ',', shift: '?', finger: 'RP' },
    { id: 'enter', scancode: 'Enter', primary: 'Enter', widthU: 2.25, finger: 'RP', isModifier: true },
  ],
  [
    { id: 'lshift', scancode: 'ShiftLeft', primary: 'Shift', widthU: 2.25, finger: 'LP', isModifier: true, modifierRole: 'lshift' },
    { id: 'q', scancode: 'KeyZ', primary: 'Q', finger: 'LP' },
    { id: 'x', scancode: 'KeyX', primary: 'X', finger: 'LR' },
    { id: 'm', scancode: 'KeyC', primary: 'M', finger: 'LM' },
    { id: 'c', scancode: 'KeyV', primary: 'C', finger: 'LI' },
    { id: 'v', scancode: 'KeyB', primary: 'V', finger: 'LI' },
    { id: 'k', scancode: 'KeyN', primary: 'K', finger: 'RI' },
    { id: 'p', scancode: 'KeyM', primary: 'P', finger: 'RI' },
    { id: 'period', scancode: 'Comma', primary: '.', shift: '>', finger: 'RM' },
    { id: 'minus', scancode: 'Period', primary: '-', shift: '"', finger: 'RR' },
    { id: 'slash', scancode: 'Slash', primary: '/', shift: '<', finger: 'RP' },
    { id: 'rshift', scancode: 'ShiftRight', primary: 'Shift', widthU: 2.75, finger: 'RP', isModifier: true, modifierRole: 'rshift' },
  ],
  SPACE_ROW_ANSI,
]);

// Gallium (Rowstag v2)
const GALLIUM_ROWS = buildRows([
  NUMBER_ROW_ANSI,
  [
    { id: 'tab', scancode: 'Tab', primary: 'Tab', widthU: 1.5, finger: 'LP', isModifier: true },
    { id: 'b', scancode: 'KeyQ', primary: 'B', finger: 'LP' },
    { id: 'l', scancode: 'KeyW', primary: 'L', finger: 'LR' },
    { id: 'd', scancode: 'KeyE', primary: 'D', finger: 'LM' },
    { id: 'c', scancode: 'KeyR', primary: 'C', finger: 'LI' },
    { id: 'v', scancode: 'KeyT', primary: 'V', finger: 'LI' },
    { id: 'j', scancode: 'KeyY', primary: 'J', finger: 'RI' },
    { id: 'f', scancode: 'KeyU', primary: 'F', finger: 'RI' },
    { id: 'o', scancode: 'KeyI', primary: 'O', finger: 'RM' },
    { id: 'u', scancode: 'KeyO', primary: 'U', finger: 'RR' },
    { id: 'comma', scancode: 'KeyP', primary: ',', shift: '<', finger: 'RP' },
    { id: 'bracketleft', scancode: 'BracketLeft', primary: '[', shift: '{', finger: 'RP' },
    { id: 'bracketright', scancode: 'BracketRight', primary: ']', shift: '}', finger: 'RP' },
    { id: 'backslash', scancode: 'Backslash', primary: '\\', shift: '|', widthU: 1.5, finger: 'RP' },
  ],
  [
    { id: 'caps', scancode: 'CapsLock', primary: 'Caps', widthU: 1.75, finger: 'LP', isModifier: true },
    { id: 'n', scancode: 'KeyA', primary: 'N', finger: 'LP' },
    { id: 'r', scancode: 'KeyS', primary: 'R', finger: 'LR' },
    { id: 't', scancode: 'KeyD', primary: 'T', finger: 'LM' },
    { id: 's', scancode: 'KeyF', primary: 'S', finger: 'LI', isHome: true },
    { id: 'g', scancode: 'KeyG', primary: 'G', finger: 'LI' },
    { id: 'y', scancode: 'KeyH', primary: 'Y', finger: 'RI' },
    { id: 'h', scancode: 'KeyJ', primary: 'H', finger: 'RI', isHome: true },
    { id: 'a', scancode: 'KeyK', primary: 'A', finger: 'RM' },
    { id: 'e', scancode: 'KeyL', primary: 'E', finger: 'RR' },
    { id: 'i', scancode: 'Semicolon', primary: 'I', finger: 'RP' },
    { id: 'slash', scancode: 'Quote', primary: '/', shift: '?', finger: 'RP' },
    { id: 'enter', scancode: 'Enter', primary: 'Enter', widthU: 2.25, finger: 'RP', isModifier: true },
  ],
  [
    { id: 'lshift', scancode: 'ShiftLeft', primary: 'Shift', widthU: 2.25, finger: 'LP', isModifier: true, modifierRole: 'lshift' },
    { id: 'x', scancode: 'KeyZ', primary: 'X', finger: 'LP' },
    { id: 'q', scancode: 'KeyX', primary: 'Q', finger: 'LR' },
    { id: 'm', scancode: 'KeyC', primary: 'M', finger: 'LM' },
    { id: 'w', scancode: 'KeyV', primary: 'W', finger: 'LI' },
    { id: 'z', scancode: 'KeyB', primary: 'Z', finger: 'LI' },
    { id: 'k', scancode: 'KeyN', primary: 'K', finger: 'RI' },
    { id: 'p', scancode: 'KeyM', primary: 'P', finger: 'RI' },
    { id: 'quote', scancode: 'Comma', primary: "'", shift: '"', finger: 'RM' },
    { id: 'semicolon', scancode: 'Period', primary: ';', shift: ':', finger: 'RR' },
    { id: 'period', scancode: 'Slash', primary: '.', shift: '>', finger: 'RP' },
    { id: 'rshift', scancode: 'ShiftRight', primary: 'Shift', widthU: 2.75, finger: 'RP', isModifier: true, modifierRole: 'rshift' },
  ],
  SPACE_ROW_ANSI,
]);

// Neo2 (ISO + Layer 3 Mod3 symbols)
const NEO2_ROWS = buildRows([
  NUMBER_ROW_NEO2_ISO,
  [
    { id: 'tab', scancode: 'Tab', primary: 'Tab', widthU: 1.5, finger: 'LP', isModifier: true },
    { id: 'x', scancode: 'KeyQ', primary: 'X', altGr: '…', finger: 'LP' },
    { id: 'v', scancode: 'KeyW', primary: 'V', altGr: '_', finger: 'LR' },
    { id: 'l', scancode: 'KeyE', primary: 'L', altGr: '[', finger: 'LM' },
    { id: 'c', scancode: 'KeyR', primary: 'C', altGr: ']', finger: 'LI' },
    { id: 'w', scancode: 'KeyT', primary: 'W', altGr: '^', finger: 'LI' },
    { id: 'k', scancode: 'KeyY', primary: 'K', altGr: '!', finger: 'RI' },
    { id: 'h', scancode: 'KeyU', primary: 'H', altGr: '<', finger: 'RI' },
    { id: 'g', scancode: 'KeyI', primary: 'G', altGr: '>', finger: 'RM' },
    { id: 'f', scancode: 'KeyO', primary: 'F', altGr: '=', finger: 'RR' },
    { id: 'q', scancode: 'KeyP', primary: 'Q', altGr: '&', finger: 'RP' },
    { id: 'ssharp', scancode: 'BracketLeft', primary: 'ß', finger: 'RP' },
    { id: 'acute-neo', scancode: 'BracketRight', primary: '´', shift: '~', altGr: 'ſ', finger: 'RP' },
    { id: 'enter-top', scancode: 'EnterTopVisual', primary: 'Enter', widthU: 1.5, finger: 'RP', isModifier: true },
  ],
  [
    { id: 'mod3l', scancode: 'CapsLock', primary: 'Mod3', widthU: 1.75, finger: 'LP', isModifier: true, modifierRole: 'mod3l' },
    { id: 'u', scancode: 'KeyA', primary: 'U', altGr: '\\', finger: 'LP' },
    { id: 'i', scancode: 'KeyS', primary: 'I', altGr: '/', finger: 'LR' },
    { id: 'a', scancode: 'KeyD', primary: 'A', altGr: '{', finger: 'LM' },
    { id: 'e', scancode: 'KeyF', primary: 'E', altGr: '}', finger: 'LI', isHome: true },
    { id: 'o', scancode: 'KeyG', primary: 'O', altGr: '*', finger: 'LI' },
    { id: 's', scancode: 'KeyH', primary: 'S', altGr: '?', finger: 'RI' },
    { id: 'n', scancode: 'KeyJ', primary: 'N', altGr: '(', finger: 'RI', isHome: true },
    { id: 'r', scancode: 'KeyK', primary: 'R', altGr: ')', finger: 'RM' },
    { id: 't', scancode: 'KeyL', primary: 'T', altGr: '-', finger: 'RR' },
    { id: 'd', scancode: 'Semicolon', primary: 'D', altGr: ':', finger: 'RP' },
    { id: 'y', scancode: 'Quote', primary: 'Y', altGr: '@', finger: 'RP' },
    { id: 'mod3r', scancode: 'Backslash', primary: 'Mod3', widthU: 1, finger: 'RP', isModifier: true, modifierRole: 'mod3r' },
    { id: 'enter', scancode: 'Enter', primary: '↵', widthU: 1.25, finger: 'RP', isModifier: true },
  ],
  [
    { id: 'lshift', scancode: 'ShiftLeft', primary: 'Shift', widthU: 1.25, finger: 'LP', isModifier: true, modifierRole: 'lshift' },
    { id: 'mod4', scancode: 'IntlBackslash', primary: 'Mod4', finger: 'LP', isModifier: true },
    { id: 'udieresis', scancode: 'KeyZ', primary: 'Ü', altGr: '#', finger: 'LP' },
    { id: 'odieresis', scancode: 'KeyX', primary: 'Ö', altGr: '$', finger: 'LR' },
    { id: 'adieresis', scancode: 'KeyC', primary: 'Ä', altGr: '|', finger: 'LM' },
    { id: 'p', scancode: 'KeyV', primary: 'P', altGr: '~', finger: 'LI' },
    { id: 'z', scancode: 'KeyB', primary: 'Z', altGr: '`', finger: 'LI' },
    { id: 'b', scancode: 'KeyN', primary: 'B', altGr: '+', finger: 'RI' },
    { id: 'm', scancode: 'KeyM', primary: 'M', altGr: '%', finger: 'RI' },
    { id: 'comma', scancode: 'Comma', primary: ',', shift: '–', altGr: '"', finger: 'RM' },
    { id: 'period', scancode: 'Period', primary: '.', shift: '•', altGr: "'", finger: 'RR' },
    { id: 'j', scancode: 'Slash', primary: 'J', altGr: ';', finger: 'RP' },
    { id: 'rshift', scancode: 'ShiftRight', primary: 'Shift', widthU: 2.75, finger: 'RP', isModifier: true, modifierRole: 'rshift' },
  ],
  SPACE_ROW_ISO,
]);

export const KEYZEN_COLEMAK_CHARS =
  " ntesiroahdjglpufywqbkvmcxz1234567890'\",.!?:;/@$%&#*()_ABCDEFGHIJKLMNOPQRSTUVWXYZ~+-={}|^<>`[]\\";

export const LAYOUT_REGISTRY: Record<LayoutVariant, LayoutDefinition> = {
  colemak: {
    id: 'colemak',
    name: 'Colemak Standard',
    shortName: 'Colemak',
    group: 'Classic Ergonomic',
    formFactor: 'ansi',
    language: 'en',
    description: 'Places the 10 most frequent English letters on the home row while keeping common shortcuts.',
    progressionOrder: KEYZEN_COLEMAK_CHARS,
    rows: COLEMAK_ROWS,
  },
  'colemak-dh': {
    id: 'colemak-dh',
    name: 'Colemak Mod-DH',
    shortName: 'Colemak-DH',
    group: 'Classic Ergonomic',
    formFactor: 'ansi',
    language: 'en',
    description: 'Ergonomic Colemak modification reducing lateral index-finger stretches on D and H.',
    progressionOrder:
      " ntesiroagmhdjlpufywqbkvczx1234567890'\",.!?:;/@$%&#*()_ABCDEFGHIJKLMNOPQRSTUVWXYZ~+-={}|^<>`[]\\",
    rows: COLEMAK_DH_ROWS,
  },
  qwerty: {
    id: 'qwerty',
    name: 'US QWERTY',
    shortName: 'QWERTY',
    group: 'Standard & Regional',
    formFactor: 'ansi',
    language: 'en',
    description: 'Universal US ANSI touch-typing standard starting from ASDF and JKL; home keys.',
    progressionOrder:
      " jfdkslaeitrohnugcmpywbvxqz1234567890'\",.!?:;/@$%&#*()_ABCDEFGHIJKLMNOPQRSTUVWXYZ~+-={}|^<>`[]\\",
    rows: QWERTY_ROWS,
  },
  qwertz: {
    id: 'qwertz',
    name: 'German QWERTZ',
    shortName: 'QWERTZ (DE)',
    group: 'Standard & Regional',
    formFactor: 'iso',
    language: 'de',
    description: 'Standard German ISO layout featuring dedicated Ä, Ö, Ü, and ß keys plus AltGr symbols.',
    progressionOrder:
      " fjdkslaenirtughocmbwpzyvxqüäöß1234567890,.-;:?!\"'()/@$%&*+=_#<>\\[]{}|~^`§°´€ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ",
    rows: QWERTZ_ROWS,
  },
  dvorak: {
    id: 'dvorak',
    name: 'Dvorak',
    shortName: 'Dvorak',
    group: 'Classic Ergonomic',
    formFactor: 'ansi',
    language: 'en',
    description: 'Vowels on the left home row and high-frequency consonants on the right for rapid alternation.',
    progressionOrder:
      " uhetonasidcrlyfgpwbkmvxqjz1234567890'\",.!?:;/@$%&#*()_ABCDEFGHIJKLMNOPQRSTUVWXYZ~+-={}|^<>`[]\\",
    rows: DVORAK_ROWS,
  },
  workman: {
    id: 'workman',
    name: 'Workman',
    shortName: 'Workman',
    group: 'Classic Ergonomic',
    formFactor: 'ansi',
    language: 'en',
    description: 'Ergonomic layout minimizing lateral finger travel with high vertical column comfort.',
    progressionOrder:
      " tnhesoaigyrudlcmfpwbkvzxqj1234567890'\",.!?:;/@$%&#*()_ABCDEFGHIJKLMNOPQRSTUVWXYZ~+-={}|^<>`[]\\",
    rows: WORKMAN_ROWS,
  },
  graphite: {
    id: 'graphite',
    name: 'Graphite',
    shortName: 'Graphite',
    group: 'Modern Optimized',
    formFactor: 'ansi',
    language: 'en',
    description: 'Modern algorithmic English layout tuned for balanced alternation, low same-finger bigrams, and fluid rolls.',
    progressionOrder:
      " thsareniogydlcupfmwbkvxzqj1234567890'\",.!?:;/@$%&#*()_ABCDEFGHIJKLMNOPQRSTUVWXYZ~+-={}|^<>`[]\\",
    rows: GRAPHITE_ROWS,
  },
  gallium: {
    id: 'gallium',
    name: 'Gallium',
    shortName: 'Gallium',
    group: 'Modern Optimized',
    formFactor: 'ansi',
    language: 'en',
    description: 'Algorithmically balanced layout optimizing inward rolls and minimal pinky/ring strain.',
    progressionOrder:
      " thsarenigyolducmfpbvwkqxzj1234567890'\",.!?:;/@$%&#*()_ABCDEFGHIJKLMNOPQRSTUVWXYZ~+-={}|^<>`[]\\",
    rows: GALLIUM_ROWS,
  },
  neo2: {
    id: 'neo2',
    name: 'Neo2 (ISO)',
    shortName: 'Neo2 (DE)',
    group: 'Modern Optimized',
    formFactor: 'iso',
    language: 'de',
    description: 'German layered ergonomic layout putting high-frequency letters on home row and code symbols on Layer 3.',
    progressionOrder:
      " enarisutodlhcgmbpwkvfyzxqüäöß1234567890,.-;:?!\"'()[]{}/\\=_+*@#$%&~^<>|`§°€ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ",
    rows: NEO2_ROWS,
  },
};

export const LAYOUT_ORDER: LayoutVariant[] = [
  'colemak',
  'colemak-dh',
  'qwerty',
  'qwertz',
  'dvorak',
  'workman',
  'graphite',
  'gallium',
  'neo2',
];

export const LAYOUT_GROUPS: LayoutGroup[] = [
  'Standard & Regional',
  'Classic Ergonomic',
  'Modern Optimized',
];

export function isValidLayoutVariant(value: unknown): value is LayoutVariant {
  return typeof value === 'string' && value in LAYOUT_REGISTRY;
}

export function getLayoutDefinition(variant: LayoutVariant): LayoutDefinition {
  return LAYOUT_REGISTRY[variant] ?? LAYOUT_REGISTRY.colemak;
}

export function getProgressionChars(variant: LayoutVariant): string {
  return getLayoutDefinition(variant).progressionOrder;
}

/**
 * Translates a physical hardware key (KeyboardEvent.code + modifier state)
 * into the typed character for the chosen layout when physical key emulation is active.
 */
export function translateScancodeToLayoutChar(
  code: string,
  shiftKey: boolean,
  layer3Key: boolean,
  variant: LayoutVariant
): string | null {
  if (code === 'Space') return ' ';

  const def = getLayoutDefinition(variant);
  const allKeys = def.rows.flat();

  // In Neo2, pressing the physical ANSI Backslash key on non-ISO keyboards can optionally mirror Key#'s slot,
  // but strictly matches exact scancode first.
  const key = allKeys.find((k) => k.scancode === code && !k.isModifier);
  if (!key) return null;

  if (layer3Key && key.altGr) {
    return key.altGr;
  }

  if (shiftKey) {
    if (key.shift) return key.shift;
    if (key.primary.length === 1) {
      return key.primary === 'ß' || key.primary === 'ẞ' ? 'ẞ' : key.primary.toUpperCase();
    }
    return null;
  }

  if (key.primary.length === 1) {
    return key.primary.toLowerCase();
  }
  return null;
}
