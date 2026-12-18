import type { FingerId, KeyDefinition } from './keyboardLayout';

export interface Point {
  x: number;
  y: number;
}

export interface FingerRestSpec {
  id: FingerId;
  hand: 'L' | 'R';
  rx: number;
  ry: number;
  kx: number;
  ky: number;
  width: number;
  indexInHand: number; // 0=pinky .. 3=index, 4=thumb
}

export interface FingerPose {
  spec: FingerRestSpec;
  isActive: boolean;
  dx: number;
  dy: number;
  curlFactor: number; // 0 = extended/rest, 1 = curled down onto bottom row
  tx: number;
  ty: number;
  kx: number;
  ky: number;
  ux: number;
  uy: number;
  leftNx: number;
  leftNy: number;
  rightNx: number;
  rightNy: number;
  rTip: number;
  rDip: number;
  rPip: number;
  rMid: number;
  rBase: number;
  tipLeft: Point;
  tipApex: Point;
  tipRight: Point;
  dipLeft: Point;
  dipRight: Point;
  pipLeft: Point;
  pipRight: Point;
  midLeft: Point;
  midRight: Point;
  baseLeft: Point;
  baseRight: Point;
  pipCenter: Point;
  dipCenter: Point;
}

export interface SingleHandKinematics {
  palmShiftX: number;
  palmShiftY: number;
  palmTiltRad: number;
}

export interface HandSolveResult {
  palmShiftX: number;
  palmShiftY: number;
  palmTiltRad: number;
  left: SingleHandKinematics;
  right: SingleHandKinematics;
  poses: Record<FingerId, FingerPose>;
}

const MIRROR_X = 1350;

/**
 * Anatomical typing hand proportions modeled after the reference hand anatomy:
 * - Middle finger is tallest, Ring & Index follow smoothly, Pinky is short & slender
 * - Knuckle arch slopes downward toward the Pinky (LI/LM highest -> LR -> LP lowest)
 * - Thick, grounded thumb angled ~35deg upward from a full thenar pad over Spacebar
 */
export const FINGER_SPECS: Record<FingerId, FingerRestSpec> = {
  LP: { id: 'LP', hand: 'L', rx: 232, ry: 282, kx: 248, ky: 412, width: 44, indexInHand: 0 },
  LR: { id: 'LR', hand: 'L', rx: 316, ry: 230, kx: 320, ky: 404, width: 54, indexInHand: 1 },
  LM: { id: 'LM', hand: 'L', rx: 404, ry: 212, kx: 398, ky: 400, width: 58, indexInHand: 2 },
  LI: { id: 'LI', hand: 'L', rx: 492, ry: 238, kx: 474, ky: 404, width: 56, indexInHand: 3 },
  LT: { id: 'LT', hand: 'L', rx: 566, ry: 436, kx: 538, ky: 496, width: 58, indexInHand: 4 },

  RT: {
    id: 'RT',
    hand: 'R',
    rx: MIRROR_X - 566,
    ry: 436,
    kx: MIRROR_X - 538,
    ky: 496,
    width: 58,
    indexInHand: 4,
  },
  RI: {
    id: 'RI',
    hand: 'R',
    rx: MIRROR_X - 492,
    ry: 238,
    kx: MIRROR_X - 474,
    ky: 404,
    width: 56,
    indexInHand: 3,
  },
  RM: {
    id: 'RM',
    hand: 'R',
    rx: MIRROR_X - 404,
    ry: 212,
    kx: MIRROR_X - 398,
    ky: 400,
    width: 58,
    indexInHand: 2,
  },
  RR: {
    id: 'RR',
    hand: 'R',
    rx: MIRROR_X - 316,
    ry: 230,
    kx: MIRROR_X - 320,
    ky: 404,
    width: 54,
    indexInHand: 1,
  },
  RP: {
    id: 'RP',
    hand: 'R',
    rx: MIRROR_X - 232,
    ry: 282,
    kx: MIRROR_X - 248,
    ky: 412,
    width: 44,
    indexInHand: 0,
  },
};

const LEFT_FINGERS: FingerId[] = ['LP', 'LR', 'LM', 'LI', 'LT'];
const RIGHT_FINGERS: FingerId[] = ['RT', 'RI', 'RM', 'RR', 'RP'];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function fmt(n: number): string {
  return n.toFixed(1);
}

function pt(p: Point): string {
  return `${fmt(p.x)} ${fmt(p.y)}`;
}

function rotateAround(p: Point, origin: Point, rad: number): Point {
  if (Math.abs(rad) < 0.0001) return p;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const vx = p.x - origin.x;
  const vy = p.y - origin.y;
  return {
    x: origin.x + vx * c - vy * s,
    y: origin.y + vx * s + vy * c,
  };
}

function buildFingerPose(
  spec: FingerRestSpec,
  tx: number,
  ty: number,
  kx: number,
  ky: number,
  dx: number,
  dy: number,
  isActive: boolean,
  curlFactor: number
): FingerPose {
  const rawDx = tx - kx;
  const rawDy = ty - ky;
  const len = Math.max(24, Math.hypot(rawDx, rawDy));
  const ux = rawDx / len;
  const uy = rawDy / len;

  // For upward finger (0, -1): leftNx = -1, rightNx = +1
  const leftNx = uy;
  const leftNy = -ux;
  const rightNx = -uy;
  const rightNy = ux;

  // Full, rounded 3D finger proportions matching reference hand silhouette
  const isThumb = spec.indexInHand === 4;
  const rBase = spec.width * (isThumb ? 0.50 : 0.48);
  const rPip = spec.width * (isThumb ? 0.44 : 0.43);
  const rMid = spec.width * (isThumb ? 0.42 : 0.415);
  const rDip = spec.width * (isThumb ? 0.39 : 0.385);
  const rTip = spec.width * (isThumb ? 0.365 : 0.355);

  // Gentle anatomical thumb curve & subtle relaxation along fingers
  const handSign = spec.hand === 'L' ? 1 : -1;
  const bowOffset =
    isThumb
      ? -handSign * 2.2
      : handSign * (curlFactor * 1.6);

  const pipCenter: Point = {
    x: kx + rawDx * 0.44 + leftNx * (bowOffset * 0.85),
    y: ky + rawDy * 0.44 + leftNy * (bowOffset * 0.85),
  };

  const midCenter: Point = {
    x: kx + rawDx * 0.52 + leftNx * bowOffset,
    y: ky + rawDy * 0.52 + leftNy * bowOffset,
  };

  const dipCenter: Point = {
    x: kx + rawDx * 0.74 + leftNx * (bowOffset * 0.55),
    y: ky + rawDy * 0.74 + leftNy * (bowOffset * 0.55),
  };

  return {
    spec,
    isActive,
    dx,
    dy,
    curlFactor,
    tx,
    ty,
    kx,
    ky,
    ux,
    uy,
    leftNx,
    leftNy,
    rightNx,
    rightNy,
    rTip,
    rDip,
    rPip,
    rMid,
    rBase,
    tipLeft: { x: tx + leftNx * rTip, y: ty + leftNy * rTip },
    tipApex: { x: tx + ux * (rTip * 1.25), y: ty + uy * (rTip * 1.25) },
    tipRight: { x: tx + rightNx * rTip, y: ty + rightNy * rTip },
    dipLeft: { x: dipCenter.x + leftNx * rDip, y: dipCenter.y + leftNy * rDip },
    dipRight: { x: dipCenter.x + rightNx * rDip, y: dipCenter.y + rightNy * rDip },
    pipLeft: { x: pipCenter.x + leftNx * rPip, y: pipCenter.y + leftNy * rPip },
    pipRight: { x: pipCenter.x + rightNx * rPip, y: pipCenter.y + rightNy * rPip },
    midLeft: { x: midCenter.x + leftNx * rMid, y: midCenter.y + leftNy * rMid },
    midRight: { x: midCenter.x + rightNx * rMid, y: midCenter.y + rightNy * rMid },
    baseLeft: { x: kx + leftNx * rBase, y: ky + leftNy * rBase },
    baseRight: { x: kx + rightNx * rBase, y: ky + rightNy * rBase },
    pipCenter,
    dipCenter,
  };
}

/**
 * Solves biomechanical whole-hand posture (palm translation, subtle wrist rotation,
 * and sympathetic neighbor finger coupling) so reaching any row looks natural.
 */
export function solveAllHandPoses(
  primaryKey: KeyDefinition | null,
  shiftKey: KeyDefinition | null,
  activeFinger: FingerId | null,
  shiftFinger: FingerId | null,
  isPressing: boolean
): HandSolveResult {
  const solveSingleHand = (hand: 'L' | 'R') => {
    const fids = hand === 'L' ? LEFT_FINGERS : RIGHT_FINGERS;
    const isPrimaryOnHand = activeFinger?.startsWith(hand) && primaryKey !== null;
    const isShiftOnHand = shiftFinger?.startsWith(hand) && shiftKey !== null;

    const handActiveFid = isPrimaryOnHand
      ? activeFinger!
      : isShiftOnHand
      ? shiftFinger!
      : null;
    const handTargetKey = isPrimaryOnHand
      ? primaryKey!
      : isShiftOnHand
      ? shiftKey!
      : null;

    let palmShiftX = 0;
    let palmShiftY = 0;
    let palmTiltRad = 0;

    if (handActiveFid && handTargetKey) {
      const activeSpec = FINGER_SPECS[handActiveFid];
      const targetX = handTargetKey.cx * 100;
      const targetY = handTargetKey.cy * 100 + (isPressing ? 6 : 0);
      const rawDx = targetX - activeSpec.rx;
      const rawDy = targetY - activeSpec.ry;

      if (activeSpec.indexInHand === 4) {
        // Thumb reach onto Spacebar keeps palm steady with soft rotation
        palmShiftX = clamp(rawDx * 0.22, -26, 26);
        palmShiftY = clamp(rawDy * 0.35, -14, 24);
        palmTiltRad = clamp(rawDx * 0.0005, -0.05, 0.05);
      } else {
        // Whole hand glides horizontally and vertically so reaching bottom/number rows
        // preserves realistic finger lengths
        palmShiftX = clamp(rawDx * 0.56, -108, 108);
        palmShiftY =
          rawDy >= 0
            ? clamp(rawDy * 0.80, 0, 108)
            : clamp(rawDy * 0.62, -130, 0);
        palmTiltRad = clamp(rawDx * 0.00075, -0.14, 0.14);
      }
    }

    const wristPivot: Point = {
      x: (hand === 'L' ? 338 : MIRROR_X - 338) + palmShiftX,
      y: 540 + palmShiftY,
    };

    const fingerPoses: Partial<Record<FingerId, FingerPose>> = {};

    const activeIdx = handActiveFid ? FINGER_SPECS[handActiveFid].indexInHand : -1;
    const activeTargetX = handTargetKey ? handTargetKey.cx * 100 : 0;
    const activeTargetY = handTargetKey
      ? handTargetKey.cy * 100 + (isPressing ? 6 : 0)
      : 0;
    const activeRawDy =
      handActiveFid && handTargetKey
        ? activeTargetY - FINGER_SPECS[handActiveFid].ry
        : 0;
    const activeRawDx =
      handActiveFid && handTargetKey
        ? activeTargetX - FINGER_SPECS[handActiveFid].rx
        : 0;

    for (const fid of fids) {
      const spec = FINGER_SPECS[fid];
      const isThisActive = fid === handActiveFid && handTargetKey !== null;

      // Rotate knuckle cleanly around wrist pivot so hand moves as a unified metacarpal arch
      const shiftedKnuckle: Point = {
        x: spec.kx + palmShiftX,
        y: spec.ky + palmShiftY,
      };
      const rotatedKnuckle = rotateAround(shiftedKnuckle, wristPivot, palmTiltRad);

      let tx: number;
      let ty: number;
      let dx: number;
      let dy: number;
      let curlFactor = 0;

      if (isThisActive && handTargetKey) {
        tx = activeTargetX;
        ty = activeTargetY;
        dx = tx - spec.rx;
        dy = ty - spec.ry;
        curlFactor = clamp(dy / 110, 0, 1);
      } else {
        // Resting / neighboring fingers follow the palm + sympathetic tendon coupling
        let sympY = 0;
        let sympX = 0;
        if (handActiveFid && activeIdx < 4 && spec.indexInHand < 4) {
          const dist = Math.abs(spec.indexInHand - activeIdx);
          const weightY =
            activeRawDy >= 0
              ? dist === 1
                ? 0.36
                : dist === 2
                ? 0.16
                : 0.06
              : dist === 1
              ? 0.22
              : dist === 2
              ? 0.08
              : 0.02;
          const weightX = dist === 1 ? 0.18 : 0.06;
          sympY = activeRawDy * weightY;
          sympX = activeRawDx * weightX * 0.35;
        }

        const shiftedRest: Point = {
          x: spec.rx + palmShiftX * 0.8 + sympX,
          y: spec.ry + palmShiftY * 0.78 + sympY + (isPressing ? 2 : 0),
        };
        const rotatedRest = rotateAround(shiftedRest, wristPivot, palmTiltRad);
        tx = rotatedRest.x;
        ty = rotatedRest.y;
        dx = tx - spec.rx;
        dy = ty - spec.ry;
        curlFactor = clamp(sympY / 110, 0, 0.45);
      }

      fingerPoses[fid] = buildFingerPose(
        spec,
        tx,
        ty,
        rotatedKnuckle.x,
        rotatedKnuckle.y,
        dx,
        dy,
        isThisActive,
        curlFactor
      );
    }

    return { palmShiftX, palmShiftY, palmTiltRad, fingerPoses };
  };

  const left = solveSingleHand('L');
  const right = solveSingleHand('R');

  return {
    palmShiftX: left.palmShiftX,
    palmShiftY: left.palmShiftY,
    palmTiltRad: left.palmTiltRad,
    left: {
      palmShiftX: left.palmShiftX,
      palmShiftY: left.palmShiftY,
      palmTiltRad: left.palmTiltRad,
    },
    right: {
      palmShiftX: right.palmShiftX,
      palmShiftY: right.palmShiftY,
      palmTiltRad: right.palmTiltRad,
    },
    poses: {
      ...left.fingerPoses,
      ...right.fingerPoses,
    } as Record<FingerId, FingerPose>,
  };
}

export function computeFingerPose(
  spec: FingerRestSpec,
  target: KeyDefinition | null,
  isActive: boolean,
  isPressing: boolean,
  palmShiftX: number,
  palmShiftY: number
): FingerPose {
  const dx = target ? target.cx * 100 - spec.rx : 0;
  const dy = target ? target.cy * 100 - spec.ry + (isPressing ? 6 : 0) : 0;
  return buildFingerPose(
    spec,
    spec.rx + dx,
    spec.ry + dy,
    spec.kx + palmShiftX + dx * 0.25,
    spec.ky + palmShiftY + dy * 0.25,
    dx,
    dy,
    isActive,
    clamp(dy / 110, 0, 1)
  );
}

function appendTaperedFinger(cmds: string[], f: FingerPose): void {
  const len = Math.max(24, Math.hypot(f.tx - f.kx, f.ty - f.ky));
  const k = 0.552;
  const domeLen = f.rTip * 1.25;
  const c1: Point = {
    x: f.tipLeft.x + f.ux * (domeLen * k),
    y: f.tipLeft.y + f.uy * (domeLen * k),
  };
  const c2: Point = {
    x: f.tipApex.x + f.leftNx * (f.rTip * k),
    y: f.tipApex.y + f.leftNy * (f.rTip * k),
  };
  const c3: Point = {
    x: f.tipApex.x + f.rightNx * (f.rTip * k),
    y: f.tipApex.y + f.rightNy * (f.rTip * k),
  };
  const c4: Point = {
    x: f.tipRight.x + f.ux * (domeLen * k),
    y: f.tipRight.y + f.uy * (domeLen * k),
  };

  // Smooth anatomical articulation: base -> PIP joint -> DIP joint -> rounded fingertip -> DIP -> PIP -> base
  const s1 = len * 0.14;
  const s2 = len * 0.09;
  const s3 = len * 0.08;

  cmds.push(
    `C ${fmt(f.baseLeft.x + f.ux * s1)} ${fmt(f.baseLeft.y + f.uy * s1)}, ${fmt(f.pipLeft.x - f.ux * s1)} ${fmt(f.pipLeft.y - f.uy * s1)}, ${pt(f.pipLeft)}`
  );
  cmds.push(
    `C ${fmt(f.pipLeft.x + f.ux * s2)} ${fmt(f.pipLeft.y + f.uy * s2)}, ${fmt(f.dipLeft.x - f.ux * s2)} ${fmt(f.dipLeft.y - f.uy * s2)}, ${pt(f.dipLeft)}`
  );
  cmds.push(
    `C ${fmt(f.dipLeft.x + f.ux * s3)} ${fmt(f.dipLeft.y + f.uy * s3)}, ${fmt(f.tipLeft.x - f.ux * s3)} ${fmt(f.tipLeft.y - f.uy * s3)}, ${pt(f.tipLeft)}`
  );

  cmds.push(`C ${pt(c1)}, ${pt(c2)}, ${pt(f.tipApex)}`);
  cmds.push(`C ${pt(c3)}, ${pt(c4)}, ${pt(f.tipRight)}`);

  cmds.push(
    `C ${fmt(f.tipRight.x - f.ux * s3)} ${fmt(f.tipRight.y - f.uy * s3)}, ${fmt(f.dipRight.x + f.ux * s3)} ${fmt(f.dipRight.y + f.uy * s3)}, ${pt(f.dipRight)}`
  );
  cmds.push(
    `C ${fmt(f.dipRight.x - f.ux * s2)} ${fmt(f.dipRight.y - f.uy * s2)}, ${fmt(f.pipRight.x + f.ux * s2)} ${fmt(f.pipRight.y + f.uy * s2)}, ${pt(f.pipRight)}`
  );
  cmds.push(
    `C ${fmt(f.pipRight.x - f.ux * s1)} ${fmt(f.pipRight.y - f.uy * s1)}, ${fmt(f.baseRight.x + f.ux * s1)} ${fmt(f.baseRight.y + f.uy * s1)}, ${pt(f.baseRight)}`
  );
}

function blendedPalmwardDir(u: Point): Point {
  const vx = -u.x * 0.45;
  const vy = -u.y * 0.45 + 0.55;
  const len = Math.max(0.001, Math.hypot(vx, vy));
  return { x: vx / len, y: vy / len };
}

function appendRoundedWeb(cmds: string[], fromFinger: FingerPose, toFinger: FingerPose): void {
  const gap = Math.hypot(
    toFinger.baseLeft.x - fromFinger.baseRight.x,
    toFinger.baseLeft.y - fromFinger.baseRight.y
  );
  const pull = clamp(gap * 0.56, 10, 20);
  const d1 = blendedPalmwardDir({ x: fromFinger.ux, y: fromFinger.uy });
  const d2 = blendedPalmwardDir({ x: toFinger.ux, y: toFinger.uy });
  const cp1: Point = {
    x: fromFinger.baseRight.x + d1.x * pull,
    y: fromFinger.baseRight.y + d1.y * pull,
  };
  const cp2: Point = {
    x: toFinger.baseLeft.x + d2.x * pull,
    y: toFinger.baseLeft.y + d2.y * pull,
  };
  cmds.push(`C ${pt(cp1)}, ${pt(cp2)}, ${pt(toFinger.baseLeft)}`);
}

/**
 * Builds a single continuous slender anatomical hand contour path extending into
 * a slimmer diagonal wrist that fades cleanly beneath the keyboard.
 */
export function buildUnifiedHandPath(
  hand: 'L' | 'R',
  poses: Record<FingerId, FingerPose>,
  palmShiftX: number,
  palmShiftY: number,
  palmTiltRad = 0
): string {
  const cmds: string[] = [];

  if (hand === 'L') {
    const [lp, lr, lm, li, lt] = LEFT_FINGERS.map((id) => poses[id]);
    // Smooth, straighter pinky outer palm & substantial wrist aligned with reference
    const wristPivot: Point = { x: 338 + palmShiftX, y: 540 + palmShiftY };
    const wristLeft = rotateAround(
      { x: 204 + palmShiftX, y: 616 + palmShiftY },
      wristPivot,
      palmTiltRad
    );
    const wristRight = rotateAround(
      { x: 482 + palmShiftX, y: 622 + palmShiftY },
      wristPivot,
      palmTiltRad
    );
    const outerCrease = rotateAround(
      { x: 212 + palmShiftX, y: 520 + palmShiftY },
      wristPivot,
      palmTiltRad
    );
    const outerPalm = rotateAround(
      { x: 218 + palmShiftX, y: 462 + palmShiftY },
      wristPivot,
      palmTiltRad
    );

    // Smooth continuous outer edge from wrist -> palm -> Pinky (zero inward pinch or bulge)
    cmds.push(`M ${pt(wristLeft)}`);
    cmds.push(
      `C ${fmt(wristLeft.x + 2)} ${fmt(wristLeft.y - 34)}, ${fmt(outerCrease.x - 2)} ${fmt(outerCrease.y + 34)}, ${pt(outerCrease)}`
    );
    cmds.push(
      `C ${fmt(outerCrease.x + 2)} ${fmt(outerCrease.y - 20)}, ${fmt(outerPalm.x - 2)} ${fmt(outerPalm.y + 20)}, ${pt(outerPalm)}`
    );
    cmds.push(
      `C ${fmt(outerPalm.x + 3)} ${fmt(outerPalm.y - 20)}, ${fmt(lp.baseLeft.x - 3)} ${fmt(lp.baseLeft.y + 20)}, ${pt(lp.baseLeft)}`
    );

    appendTaperedFinger(cmds, lp);
    appendRoundedWeb(cmds, lp, lr);
    appendTaperedFinger(cmds, lr);
    appendRoundedWeb(cmds, lr, lm);
    appendTaperedFinger(cmds, lm);
    appendRoundedWeb(cmds, lm, li);
    appendTaperedFinger(cmds, li);

    // Clean, open purlicue saddle from Index down to Thumb (zero crossing/folding)
    const saddleCp1: Point = {
      x: li.baseRight.x + 2,
      y: li.baseRight.y + 24,
    };
    const saddleCp2: Point = {
      x: lt.baseLeft.x - lt.ux * 10 - 6,
      y: lt.baseLeft.y - lt.uy * 10 - 12,
    };
    cmds.push(`C ${pt(saddleCp1)}, ${pt(saddleCp2)}, ${pt(lt.baseLeft)}`);

    // Thick thumb -> single continuous convex thenar sweep directly into wrist (no bulge/pinch)
    appendTaperedFinger(cmds, lt);
    cmds.push(
      `C ${fmt(lt.baseRight.x - lt.ux * 34 + 6)} ${fmt(lt.baseRight.y - lt.uy * 34)}, ${fmt(wristRight.x + 14)} ${fmt(wristRight.y - 38)}, ${pt(wristRight)}`
    );
    cmds.push(`L ${pt(wristLeft)}`);
    cmds.push('Z');
    return cmds.join(' ');
  }

  const [rt, ri, rm, rr, rp] = RIGHT_FINGERS.map((id) => poses[id]);
  const wristPivot: Point = { x: MIRROR_X - 338 + palmShiftX, y: 540 + palmShiftY };
  const wristLeft = rotateAround(
    { x: MIRROR_X - 482 + palmShiftX, y: 622 + palmShiftY },
    wristPivot,
    palmTiltRad
  );
  const wristRight = rotateAround(
    { x: MIRROR_X - 204 + palmShiftX, y: 616 + palmShiftY },
    wristPivot,
    palmTiltRad
  );
  const outerPalm = rotateAround(
    { x: MIRROR_X - 218 + palmShiftX, y: 462 + palmShiftY },
    wristPivot,
    palmTiltRad
  );
  const outerCrease = rotateAround(
    { x: MIRROR_X - 212 + palmShiftX, y: 520 + palmShiftY },
    wristPivot,
    palmTiltRad
  );

  // Full inner wrist -> single continuous convex thenar sweep directly to Right Thumb
  cmds.push(`M ${pt(wristLeft)}`);
  cmds.push(
    `C ${fmt(wristLeft.x - 14)} ${fmt(wristLeft.y - 38)}, ${fmt(rt.baseLeft.x - rt.ux * 34 - 6)} ${fmt(rt.baseLeft.y - rt.uy * 34)}, ${pt(rt.baseLeft)}`
  );

  appendTaperedFinger(cmds, rt);
  const saddleCp1: Point = {
    x: rt.baseRight.x - rt.ux * 10 + 6,
    y: rt.baseRight.y - rt.uy * 10 - 12,
  };
  const saddleCp2: Point = {
    x: ri.baseLeft.x - 2,
    y: ri.baseLeft.y + 24,
  };
  cmds.push(`C ${pt(saddleCp1)}, ${pt(saddleCp2)}, ${pt(ri.baseLeft)}`);

  appendTaperedFinger(cmds, ri);
  appendRoundedWeb(cmds, ri, rm);
  appendTaperedFinger(cmds, rm);
  appendRoundedWeb(cmds, rm, rr);
  appendTaperedFinger(cmds, rr);
  appendRoundedWeb(cmds, rr, rp);
  appendTaperedFinger(cmds, rp);

  // Smooth continuous outer edge from Pinky -> outer palm -> outer wrist
  cmds.push(
    `C ${fmt(rp.baseRight.x + 3)} ${fmt(rp.baseRight.y + 20)}, ${fmt(outerPalm.x - 3)} ${fmt(outerPalm.y - 20)}, ${pt(outerPalm)}`
  );
  cmds.push(
    `C ${fmt(outerPalm.x + 2)} ${fmt(outerPalm.y + 20)}, ${fmt(outerCrease.x - 2)} ${fmt(outerCrease.y - 20)}, ${pt(outerCrease)}`
  );
  cmds.push(
    `C ${fmt(outerCrease.x + 2)} ${fmt(outerCrease.y + 34)}, ${fmt(wristRight.x - 2)} ${fmt(wristRight.y - 34)}, ${pt(wristRight)}`
  );
  cmds.push(`L ${pt(wristLeft)}`);
  cmds.push('Z');
  return cmds.join(' ');
}

export interface HandCreasePaths {
  fingerCreases: string[];
  palmCreases: string[];
}

function jointCreaseArc(center: Point, pose: FingerPose, spanRadius: number, bowBack: number): string {
  const start: Point = {
    x: center.x + pose.leftNx * spanRadius,
    y: center.y + pose.leftNy * spanRadius,
  };
  const end: Point = {
    x: center.x + pose.rightNx * spanRadius,
    y: center.y + pose.rightNy * spanRadius,
  };
  const ctrl: Point = {
    x: center.x - pose.ux * bowBack,
    y: center.y - pose.uy * bowBack,
  };
  return `M ${pt(start)} Q ${pt(ctrl)}, ${pt(end)}`;
}

/**
 * Generates ultra-faint knuckle joint depth hints without harsh lines across the palm.
 */
export function buildHandCreasePaths(
  hand: 'L' | 'R',
  poses: Record<FingerId, FingerPose>,
  _palmShiftX: number,
  _palmShiftY: number,
  _palmTiltRad = 0
): HandCreasePaths {
  const fids = hand === 'L' ? LEFT_FINGERS : RIGHT_FINGERS;
  const fingerCreases: string[] = [];

  for (const fid of fids) {
    const p = poses[fid];
    if (p.spec.indexInHand === 4) {
      fingerCreases.push(jointCreaseArc(p.pipCenter, p, p.rPip * 0.42, 2.4));
    } else {
      fingerCreases.push(jointCreaseArc(p.pipCenter, p, p.rPip * 0.44, 2.2));
      fingerCreases.push(jointCreaseArc(p.dipCenter, p, p.rDip * 0.38, 1.8));
    }
  }

  return { fingerCreases, palmCreases: [] };
}

export function buildActiveFingerRimPath(f: FingerPose): string {
  const k = 0.552;
  const domeLen = f.rTip * 1.25;
  const c1: Point = {
    x: f.tipLeft.x + f.ux * (domeLen * k),
    y: f.tipLeft.y + f.uy * (domeLen * k),
  };
  const c2: Point = {
    x: f.tipApex.x + f.leftNx * (f.rTip * k),
    y: f.tipApex.y + f.leftNy * (f.rTip * k),
  };
  const c3: Point = {
    x: f.tipApex.x + f.rightNx * (f.rTip * k),
    y: f.tipApex.y + f.rightNy * (f.rTip * k),
  };
  const c4: Point = {
    x: f.tipRight.x + f.ux * (domeLen * k),
    y: f.tipRight.y + f.uy * (domeLen * k),
  };

  return [
    `M ${pt(f.baseLeft)}`,
    `Q ${pt(f.midLeft)}, ${pt(f.tipLeft)}`,
    `C ${pt(c1)}, ${pt(c2)}, ${pt(f.tipApex)}`,
    `C ${pt(c3)}, ${pt(c4)}, ${pt(f.tipRight)}`,
    `Q ${pt(f.midRight)}, ${pt(f.baseRight)}`,
  ].join(' ');
}

export function buildActiveFingerFillPath(f: FingerPose): string {
  const k = 0.552;
  const pad = 4;
  const domeLen = (f.rTip + pad) * 1.25;
  const leftPadTip: Point = { x: f.tx + f.leftNx * (f.rTip + pad), y: f.ty + f.leftNy * (f.rTip + pad) };
  const apexPad: Point = { x: f.tx + f.ux * domeLen, y: f.ty + f.uy * domeLen };
  const rightPadTip: Point = { x: f.tx + f.rightNx * (f.rTip + pad), y: f.ty + f.rightNy * (f.rTip + pad) };
  const leftPadMid: Point = { x: f.midLeft.x + f.leftNx * pad, y: f.midLeft.y + f.leftNy * pad };
  const rightPadMid: Point = { x: f.midRight.x + f.rightNx * pad, y: f.midRight.y + f.rightNy * pad };
  const leftPadBase: Point = { x: f.kx + f.leftNx * (f.rBase + pad), y: f.ky + f.leftNy * (f.rBase + pad) };
  const rightPadBase: Point = { x: f.kx + f.rightNx * (f.rBase + pad), y: f.ky + f.rightNy * (f.rBase + pad) };

  const c1: Point = { x: leftPadTip.x + f.ux * (domeLen * k), y: leftPadTip.y + f.uy * (domeLen * k) };
  const c2: Point = { x: apexPad.x + f.leftNx * ((f.rTip + pad) * k), y: apexPad.y + f.leftNy * ((f.rTip + pad) * k) };
  const c3: Point = { x: apexPad.x + f.rightNx * ((f.rTip + pad) * k), y: apexPad.y + f.rightNy * ((f.rTip + pad) * k) };
  const c4: Point = { x: rightPadTip.x + f.ux * (domeLen * k), y: rightPadTip.y + f.uy * (domeLen * k) };

  return [
    `M ${pt(leftPadBase)}`,
    `Q ${pt(leftPadMid)}, ${pt(leftPadTip)}`,
    `C ${pt(c1)}, ${pt(c2)}, ${pt(apexPad)}`,
    `C ${pt(c3)}, ${pt(c4)}, ${pt(rightPadTip)}`,
    `Q ${pt(rightPadMid)}, ${pt(rightPadBase)}`,
    `Q ${fmt(f.kx - f.ux * 22)} ${fmt(f.ky - f.uy * 22)}, ${pt(leftPadBase)}`,
    'Z',
  ].join(' ');
}
