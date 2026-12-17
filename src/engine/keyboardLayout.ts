import type { LayoutVariant } from './keyzen';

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

export interface KeyDefinition {
  id: string;
  primary: string;
  shift?: string;
  widthU: number;
  finger: FingerId;
  isHome?: boolean;
  isModifier?: boolean;
  /** Center X in keyboard U-units (total width = 15U) */
  cx: number;
  /** Center Y in keyboard row units (0.5 .. 4.5) */
  cy: number;
}

export interface TargetKeyResolution {
  primaryKey: KeyDefinition | null;
  shiftKey: KeyDefinition | null;
  activeFinger: FingerId | null;
  shiftFinger: FingerId | null;
}

interface RawKeySpec {
  id: string;
  primary: string;
  shift?: string;
  widthU?: number;
  finger: FingerId;
  isHome?: boolean;
  isModifier?: boolean;
}

const NUMBER_ROW: RawKeySpec[] = [
  { id: 'backquote', primary: '`', shift: '~', finger: 'LP' },
  { id: 'digit1', primary: '1', shift: '!', finger: 'LP' },
  { id: 'digit2', primary: '2', shift: '@', finger: 'LR' },
  { id: 'digit3', primary: '3', shift: '#', finger: 'LM' },
  { id: 'digit4', primary: '4', shift: '$', finger: 'LI' },
  { id: 'digit5', primary: '5', shift: '%', finger: 'LI' },
  { id: 'digit6', primary: '6', shift: '^', finger: 'RI' },
  { id: 'digit7', primary: '7', shift: '&', finger: 'RI' },
  { id: 'digit8', primary: '8', shift: '*', finger: 'RM' },
  { id: 'digit9', primary: '9', shift: '(', finger: 'RR' },
  { id: 'digit0', primary: '0', shift: ')', finger: 'RP' },
  { id: 'minus', primary: '-', shift: '_', finger: 'RP' },
  { id: 'equal', primary: '=', shift: '+', finger: 'RP' },
  { id: 'backspace', primary: 'Backspace', widthU: 2, finger: 'RP', isModifier: true },
];

const TOP_ROW_COLEMAK: RawKeySpec[] = [
  { id: 'tab', primary: 'Tab', widthU: 1.5, finger: 'LP', isModifier: true },
  { id: 'q', primary: 'Q', finger: 'LP' },
  { id: 'w', primary: 'W', finger: 'LR' },
  { id: 'f', primary: 'F', finger: 'LM' },
  { id: 'p', primary: 'P', finger: 'LI' },
  { id: 'g', primary: 'G', finger: 'LI' },
  { id: 'j', primary: 'J', finger: 'RI' },
  { id: 'l', primary: 'L', finger: 'RI' },
  { id: 'u', primary: 'U', finger: 'RM' },
  { id: 'y', primary: 'Y', finger: 'RR' },
  { id: 'semicolon', primary: ';', shift: ':', finger: 'RP' },
  { id: 'bracketleft', primary: '[', shift: '{', finger: 'RP' },
  { id: 'bracketright', primary: ']', shift: '}', finger: 'RP' },
  { id: 'backslash', primary: '\\', shift: '|', widthU: 1.5, finger: 'RP' },
];

const TOP_ROW_COLEMAK_DH: RawKeySpec[] = [
  { id: 'tab', primary: 'Tab', widthU: 1.5, finger: 'LP', isModifier: true },
  { id: 'q', primary: 'Q', finger: 'LP' },
  { id: 'w', primary: 'W', finger: 'LR' },
  { id: 'f', primary: 'F', finger: 'LM' },
  { id: 'p', primary: 'P', finger: 'LI' },
  { id: 'b', primary: 'B', finger: 'LI' },
  { id: 'j', primary: 'J', finger: 'RI' },
  { id: 'l', primary: 'L', finger: 'RI' },
  { id: 'u', primary: 'U', finger: 'RM' },
  { id: 'y', primary: 'Y', finger: 'RR' },
  { id: 'semicolon', primary: ';', shift: ':', finger: 'RP' },
  { id: 'bracketleft', primary: '[', shift: '{', finger: 'RP' },
  { id: 'bracketright', primary: ']', shift: '}', finger: 'RP' },
  { id: 'backslash', primary: '\\', shift: '|', widthU: 1.5, finger: 'RP' },
];

const HOME_ROW_COLEMAK: RawKeySpec[] = [
  { id: 'caps', primary: 'Caps', widthU: 1.75, finger: 'LP', isModifier: true },
  { id: 'a', primary: 'A', finger: 'LP' },
  { id: 'r', primary: 'R', finger: 'LR' },
  { id: 's', primary: 'S', finger: 'LM' },
  { id: 't', primary: 'T', finger: 'LI', isHome: true },
  { id: 'd', primary: 'D', finger: 'LI' },
  { id: 'h', primary: 'H', finger: 'RI' },
  { id: 'n', primary: 'N', finger: 'RI', isHome: true },
  { id: 'e', primary: 'E', finger: 'RM' },
  { id: 'i', primary: 'I', finger: 'RR' },
  { id: 'o', primary: 'O', finger: 'RP' },
  { id: 'quote', primary: "'", shift: '"', finger: 'RP' },
  { id: 'enter', primary: 'Enter', widthU: 2.25, finger: 'RP', isModifier: true },
];

const HOME_ROW_COLEMAK_DH: RawKeySpec[] = [
  { id: 'caps', primary: 'Caps', widthU: 1.75, finger: 'LP', isModifier: true },
  { id: 'a', primary: 'A', finger: 'LP' },
  { id: 'r', primary: 'R', finger: 'LR' },
  { id: 's', primary: 'S', finger: 'LM' },
  { id: 't', primary: 'T', finger: 'LI', isHome: true },
  { id: 'g', primary: 'G', finger: 'LI' },
  { id: 'm', primary: 'M', finger: 'RI' },
  { id: 'n', primary: 'N', finger: 'RI', isHome: true },
  { id: 'e', primary: 'E', finger: 'RM' },
  { id: 'i', primary: 'I', finger: 'RR' },
  { id: 'o', primary: 'O', finger: 'RP' },
  { id: 'quote', primary: "'", shift: '"', finger: 'RP' },
  { id: 'enter', primary: 'Enter', widthU: 2.25, finger: 'RP', isModifier: true },
];

const BOTTOM_ROW_COLEMAK: RawKeySpec[] = [
  { id: 'lshift', primary: 'Shift', widthU: 2.25, finger: 'LP', isModifier: true },
  { id: 'z', primary: 'Z', finger: 'LP' },
  { id: 'x', primary: 'X', finger: 'LR' },
  { id: 'c', primary: 'C', finger: 'LM' },
  { id: 'v', primary: 'V', finger: 'LI' },
  { id: 'b', primary: 'B', finger: 'LI' },
  { id: 'k', primary: 'K', finger: 'RI' },
  { id: 'm', primary: 'M', finger: 'RI' },
  { id: 'comma', primary: ',', shift: '<', finger: 'RM' },
  { id: 'period', primary: '.', shift: '>', finger: 'RR' },
  { id: 'slash', primary: '/', shift: '?', finger: 'RP' },
  { id: 'rshift', primary: 'Shift', widthU: 2.75, finger: 'RP', isModifier: true },
];

const BOTTOM_ROW_COLEMAK_DH: RawKeySpec[] = [
  { id: 'lshift', primary: 'Shift', widthU: 2.25, finger: 'LP', isModifier: true },
  { id: 'x', primary: 'X', finger: 'LP' },
  { id: 'c', primary: 'C', finger: 'LR' },
  { id: 'd', primary: 'D', finger: 'LM' },
  { id: 'v', primary: 'V', finger: 'LI' },
  { id: 'z', primary: 'Z', finger: 'LI' },
  { id: 'k', primary: 'K', finger: 'RI' },
  { id: 'h', primary: 'H', finger: 'RI' },
  { id: 'comma', primary: ',', shift: '<', finger: 'RM' },
  { id: 'period', primary: '.', shift: '>', finger: 'RR' },
  { id: 'slash', primary: '/', shift: '?', finger: 'RP' },
  { id: 'rshift', primary: 'Shift', widthU: 2.75, finger: 'RP', isModifier: true },
];

const SPACE_ROW: RawKeySpec[] = [
  { id: 'lctrl', primary: 'Ctrl', widthU: 1.5, finger: 'LP', isModifier: true },
  { id: 'lalt', primary: 'Alt', widthU: 1.5, finger: 'LT', isModifier: true },
  { id: 'space', primary: ' ', widthU: 7.5, finger: 'RT' },
  { id: 'ralt', primary: 'Alt', widthU: 1.5, finger: 'RT', isModifier: true },
  { id: 'rctrl', primary: 'Ctrl', widthU: 1.5, finger: 'RP', isModifier: true },
];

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

export const COLEMAK_ROWS = buildRows([
  NUMBER_ROW,
  TOP_ROW_COLEMAK,
  HOME_ROW_COLEMAK,
  BOTTOM_ROW_COLEMAK,
  SPACE_ROW,
]);

export const COLEMAK_DH_ROWS = buildRows([
  NUMBER_ROW,
  TOP_ROW_COLEMAK_DH,
  HOME_ROW_COLEMAK_DH,
  BOTTOM_ROW_COLEMAK_DH,
  SPACE_ROW,
]);

export function getKeyboardRows(variant: LayoutVariant): KeyDefinition[][] {
  return variant === 'colemak-dh' ? COLEMAK_DH_ROWS : COLEMAK_ROWS;
}

export function resolveTargetKeys(
  char: string | undefined,
  variant: LayoutVariant
): TargetKeyResolution {
  if (!char) {
    return { primaryKey: null, shiftKey: null, activeFinger: null, shiftFinger: null };
  }

  const rows = getKeyboardRows(variant);
  const allKeys = rows.flat();
  const lshift = allKeys.find((k) => k.id === 'lshift') ?? null;
  const rshift = allKeys.find((k) => k.id === 'rshift') ?? null;

  if (char === ' ') {
    const space = allKeys.find((k) => k.id === 'space') ?? null;
    return {
      primaryKey: space,
      shiftKey: null,
      activeFinger: 'RT',
      shiftFinger: null,
    };
  }

  // Exact primary match (lowercase letters, digits, unshifted symbols)
  for (const k of allKeys) {
    if (k.isModifier) continue;
    if (k.primary.length === 1 && k.primary.toLowerCase() === char && char === char.toLowerCase()) {
      return {
        primaryKey: k,
        shiftKey: null,
        activeFinger: k.finger,
        shiftFinger: null,
      };
    }
  }

  // Shifted match (uppercase letters or shifted symbols like ! @ ? :)
  for (const k of allKeys) {
    if (k.isModifier) continue;
    const isUpperMatch =
      k.primary.length === 1 &&
      /[A-Z]/.test(char) &&
      k.primary.toUpperCase() === char;
    const isShiftSymbolMatch = k.shift === char;

    if (isUpperMatch || isShiftSymbolMatch) {
      const isLeftHandKey = k.finger.startsWith('L');
      const shiftKey = isLeftHandKey ? rshift : lshift;
      const shiftFinger: FingerId = isLeftHandKey ? 'RP' : 'LP';
      return {
        primaryKey: k,
        shiftKey,
        activeFinger: k.finger,
        shiftFinger,
      };
    }
  }

  return { primaryKey: null, shiftKey: null, activeFinger: null, shiftFinger: null };
}

/**
 * Finger-zone keycap colors matching the TypingCat screenshot:
 * muted burgundy, bronze, olive, emerald-teal, cobalt, indigo, plum, wine.
 */
export const FINGER_ZONE_COLORS: Record<FingerId, { bg: string; border: string; label: string }> = {
  LP: { bg: '#452433', border: '#5e3246', label: 'Left Pinky' },
  LR: { bg: '#473329', border: '#614638', label: 'Left Ring' },
  LM: { bg: '#473c27', border: '#635336', label: 'Left Middle' },
  LI: { bg: '#214039', border: '#2e584f', label: 'Left Index' },
  LT: { bg: '#303b52', border: '#425170', label: 'Left Thumb' },
  RT: { bg: '#303b52', border: '#425170', label: 'Right Thumb' },
  RI: { bg: '#243459', border: '#32487a', label: 'Right Index' },
  RM: { bg: '#372a57', border: '#4d3b78', label: 'Right Middle' },
  RR: { bg: '#472748', border: '#633764', label: 'Right Ring' },
  RP: { bg: '#472333', border: '#633147', label: 'Right Pinky' },
};
