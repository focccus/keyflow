import {
  getLayoutDefinition,
  type FingerId,
  type KeyDefinition,
  type LayoutVariant,
} from './layouts';

export type { FingerId, KeyDefinition, LayoutVariant };

export interface TargetKeyResolution {
  primaryKey: KeyDefinition | null;
  shiftKey: KeyDefinition | null;
  altGrKey: KeyDefinition | null;
  activeFinger: FingerId | null;
  shiftFinger: FingerId | null;
  altGrFinger: FingerId | null;
}

export function getKeyboardRows(variant: LayoutVariant): KeyDefinition[][] {
  return getLayoutDefinition(variant).rows;
}

const EMPTY_RESOLUTION: TargetKeyResolution = {
  primaryKey: null,
  shiftKey: null,
  altGrKey: null,
  activeFinger: null,
  shiftFinger: null,
  altGrFinger: null,
};

export function resolveTargetKeys(
  char: string | undefined,
  variant: LayoutVariant
): TargetKeyResolution {
  if (!char) return EMPTY_RESOLUTION;

  const rows = getKeyboardRows(variant);
  const allKeys = rows.flat();
  const lshift =
    allKeys.find((k) => k.modifierRole === 'lshift' || k.id === 'lshift') ?? null;
  const rshift =
    allKeys.find((k) => k.modifierRole === 'rshift' || k.id === 'rshift') ?? null;
  const mod3l = allKeys.find((k) => k.modifierRole === 'mod3l') ?? null;
  const mod3r = allKeys.find((k) => k.modifierRole === 'mod3r') ?? null;
  const altGr =
    allKeys.find((k) => k.modifierRole === 'altgr' || k.id === 'ralt') ?? null;

  if (char === ' ') {
    const space = allKeys.find((k) => k.id === 'space') ?? null;
    return {
      primaryKey: space,
      shiftKey: null,
      altGrKey: null,
      activeFinger: 'RT',
      shiftFinger: null,
      altGrFinger: null,
    };
  }

  // Pass 1: Exact primary match (lowercase letters including ä/ö/ü/ß, digits, unshifted symbols)
  for (const k of allKeys) {
    if (k.isModifier) continue;
    if (
      k.primary.length === 1 &&
      char === char.toLowerCase() &&
      k.primary.toLowerCase() === char
    ) {
      return {
        primaryKey: k,
        shiftKey: null,
        altGrKey: null,
        activeFinger: k.finger,
        shiftFinger: null,
        altGrFinger: null,
      };
    }
  }

  // Pass 2: Shifted match (uppercase letters A-Z / ÄÖÜ or shifted symbols)
  for (const k of allKeys) {
    if (k.isModifier) continue;
    const isUpperMatch =
      k.primary.length === 1 &&
      /[A-ZÄÖÜ]/.test(char) &&
      k.primary.toUpperCase() === char;
    const isShiftSymbolMatch = k.shift === char;

    if (isUpperMatch || isShiftSymbolMatch) {
      const isLeftHandKey = k.finger.startsWith('L');
      const shiftKey = isLeftHandKey ? rshift : lshift;
      const shiftFinger: FingerId = isLeftHandKey ? 'RP' : 'LP';
      return {
        primaryKey: k,
        shiftKey,
        altGrKey: null,
        activeFinger: k.finger,
        shiftFinger,
        altGrFinger: null,
      };
    }
  }

  // Pass 3: Layer 3 match (AltGr on German QWERTZ, Mod3 on Neo2)
  for (const k of allKeys) {
    if (k.isModifier) continue;
    if (k.altGr === char) {
      const isLeftHandKey = k.finger.startsWith('L');
      const layer3Key = mod3l && mod3r ? (isLeftHandKey ? mod3r : mod3l) : altGr;
      return {
        primaryKey: k,
        shiftKey: null,
        altGrKey: layer3Key,
        activeFinger: k.finger,
        shiftFinger: null,
        altGrFinger: layer3Key?.finger ?? null,
      };
    }
  }

  return EMPTY_RESOLUTION;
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
