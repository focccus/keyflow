import React from 'react';
import type { FingerId, KeyDefinition } from '../engine/keyboardLayout';

interface AnimatedHandsProps {
  primaryKey: KeyDefinition | null;
  shiftKey: KeyDefinition | null;
  activeFinger: FingerId | null;
  shiftFinger: FingerId | null;
  isPressing: boolean;
  isErrorFlash: boolean;
}

interface FingerRestSpec {
  id: FingerId;
  hand: 'L' | 'R';
  rx: number;
  ry: number;
  kx: number;
  ky: number;
  width: number;
}

const FINGER_SPECS: Record<FingerId, FingerRestSpec> = {
  LP: { id: 'LP', hand: 'L', rx: 225, ry: 250, kx: 242, ky: 432, width: 42 },
  LR: { id: 'LR', hand: 'L', rx: 325, ry: 250, kx: 322, ky: 416, width: 46 },
  LM: { id: 'LM', hand: 'L', rx: 425, ry: 250, kx: 408, ky: 408, width: 48 },
  LI: { id: 'LI', hand: 'L', rx: 525, ry: 250, kx: 492, ky: 418, width: 48 },
  LT: { id: 'LT', hand: 'L', rx: 605, ry: 446, kx: 515, ky: 522, width: 52 },

  RT: { id: 'RT', hand: 'R', rx: 855, ry: 446, kx: 965, ky: 522, width: 52 },
  RI: { id: 'RI', hand: 'R', rx: 825, ry: 250, kx: 970, ky: 418, width: 48 },
  RM: { id: 'RM', hand: 'R', rx: 925, ry: 250, kx: 1055, ky: 408, width: 48 },
  RR: { id: 'RR', hand: 'R', rx: 1025, ry: 250, kx: 1140, ky: 416, width: 46 },
  RP: { id: 'RP', hand: 'R', rx: 1125, ry: 250, kx: 1220, ky: 432, width: 42 },
};

function buildSmoothFingerPath(spec: FingerRestSpec, dx: number, dy: number): string {
  const tx = spec.rx + dx;
  const ty = spec.ry + dy;
  const bx = spec.kx + dx * 0.18;
  const by = spec.ky + dy * 0.18;

  const angle = Math.atan2(ty - by, tx - bx);
  const nx = -Math.sin(angle);
  const ny = Math.cos(angle);

  const rTip = spec.width * 0.42;
  const rMid = spec.width * 0.46;
  const rBase = spec.width * 0.54;

  const mx = (bx + tx) * 0.5;
  const my = (by + ty) * 0.5;

  const p1x = bx + nx * rBase;
  const p1y = by + ny * rBase;
  const m1x = mx + nx * rMid;
  const m1y = my + ny * rMid;
  const p2x = tx + nx * rTip;
  const p2y = ty + ny * rTip;

  const p3x = tx - nx * rTip;
  const p3y = ty - ny * rTip;
  const m2x = mx - nx * rMid;
  const m2y = my - ny * rMid;
  const p4x = bx - nx * rBase;
  const p4y = by - ny * rBase;

  const tipLeadX = tx + Math.cos(angle) * (rTip * 1.3);
  const tipLeadY = ty + Math.sin(angle) * (rTip * 1.3);
  const baseLeadX = bx - Math.cos(angle) * (rBase * 0.55);
  const baseLeadY = by - Math.sin(angle) * (rBase * 0.55);

  return [
    `M ${p1x.toFixed(1)} ${p1y.toFixed(1)}`,
    `Q ${m1x.toFixed(1)} ${m1y.toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)}`,
    `Q ${tipLeadX.toFixed(1)} ${tipLeadY.toFixed(1)} ${p3x.toFixed(1)} ${p3y.toFixed(1)}`,
    `Q ${m2x.toFixed(1)} ${m2y.toFixed(1)} ${p4x.toFixed(1)} ${p4y.toFixed(1)}`,
    `Q ${baseLeadX.toFixed(1)} ${baseLeadY.toFixed(1)} ${p1x.toFixed(1)} ${p1y.toFixed(1)}`,
    `Z`,
  ].join(' ');
}

export const AnimatedHands: React.FC<AnimatedHandsProps> = ({
  primaryKey,
  shiftKey,
  activeFinger,
  shiftFinger,
  isPressing,
  isErrorFlash,
}) => {
  const getFingerState = (fid: FingerId) => {
    const isPrimary = activeFinger === fid && primaryKey !== null;
    const isShift = shiftFinger === fid && shiftKey !== null;
    const target = isPrimary ? primaryKey : isShift ? shiftKey : null;
    const spec = FINGER_SPECS[fid];

    let dx = 0;
    let dy = 0;
    if (target) {
      dx = target.cx * 100 - spec.rx;
      dy = target.cy * 100 - spec.ry;
      if (isPressing) {
        dy += 6;
      }
    }

    return {
      isActive: isPrimary || isShift,
      dx,
      dy,
      tx: spec.rx + dx,
      ty: spec.ry + dy,
    };
  };

  const leftPrimary =
    activeFinger && activeFinger.startsWith('L') && primaryKey
      ? getFingerState(activeFinger)
      : shiftFinger && shiftFinger.startsWith('L') && shiftKey
      ? getFingerState(shiftFinger)
      : null;

  const rightPrimary =
    activeFinger && activeFinger.startsWith('R') && primaryKey
      ? getFingerState(activeFinger)
      : shiftFinger && shiftFinger.startsWith('R') && shiftKey
      ? getFingerState(shiftFinger)
      : null;

  const leftPalmShiftX = leftPrimary ? leftPrimary.dx * 0.1 : 0;
  const leftPalmShiftY = leftPrimary ? leftPrimary.dy * 0.12 : 0;
  const rightPalmShiftX = rightPrimary ? rightPrimary.dx * 0.1 : 0;
  const rightPalmShiftY = rightPrimary ? rightPrimary.dy * 0.12 : 0;

  const fingerOrder: FingerId[] = ['LP', 'LR', 'LM', 'LI', 'LT', 'RT', 'RI', 'RM', 'RR', 'RP'];

  return (
    <svg
      viewBox="0 0 1500 500"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full select-none overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="handFrost" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d7e5ff" stopOpacity="0.44" />
          <stop offset="65%" stopColor="#9ab2e6" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#657db3" stopOpacity="0.18" />
        </linearGradient>

        <linearGradient id="fingerFrost" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e6efff" stopOpacity="0.54" />
          <stop offset="55%" stopColor="#a7bef0" stopOpacity="0.36" />
          <stop offset="100%" stopColor="#7289bd" stopOpacity="0.2" />
        </linearGradient>

        <linearGradient id="fingerActive" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fcd34d" stopOpacity="0.9" />
          <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.68" />
          <stop offset="100%" stopColor="#d97706" stopOpacity="0.22" />
        </linearGradient>

        <linearGradient id="fingerError" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fda4af" stopOpacity="0.9" />
          <stop offset="55%" stopColor="#e11d48" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#be123c" stopOpacity="0.2" />
        </linearGradient>

        <filter id="amberGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Left Palm & Wrist Silhouette */}
      <g
        style={{
          transform: `translate3d(${leftPalmShiftX.toFixed(1)}px, ${leftPalmShiftY.toFixed(1)}px, 0)`,
          transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <path
          d="M 216 426 C 228 386, 488 384, 514 422 C 538 460, 540 520, 516 566 L 238 566 C 212 522, 206 462, 216 426 Z"
          fill="url(#handFrost)"
          stroke="rgba(226, 238, 255, 0.28)"
          strokeWidth="1.75"
        />
      </g>

      {/* Right Palm & Wrist Silhouette */}
      <g
        style={{
          transform: `translate3d(${rightPalmShiftX.toFixed(1)}px, ${rightPalmShiftY.toFixed(1)}px, 0)`,
          transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <path
          d="M 950 422 C 976 384, 1236 386, 1248 426 C 1258 462, 1252 522, 1226 566 L 948 566 C 924 520, 926 460, 950 422 Z"
          fill="url(#handFrost)"
          stroke="rgba(226, 238, 255, 0.28)"
          strokeWidth="1.75"
        />
      </g>

      {/* Articulated Fingers */}
      {fingerOrder.map((fid) => {
        const spec = FINGER_SPECS[fid];
        const fState = getFingerState(fid);
        const path = buildSmoothFingerPath(spec, fState.dx, fState.dy);

        const fillUrl =
          fState.isActive && isErrorFlash
            ? 'url(#fingerError)'
            : fState.isActive
            ? 'url(#fingerActive)'
            : 'url(#fingerFrost)';

        const strokeCol =
          fState.isActive && isErrorFlash
            ? 'rgba(253, 164, 175, 0.85)'
            : fState.isActive
            ? 'rgba(253, 224, 71, 0.85)'
            : 'rgba(226, 238, 255, 0.28)';

        return (
          <g
            key={fid}
            filter={fState.isActive ? 'url(#amberGlow)' : undefined}
            style={{
              transition: 'all 135ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <path
              d={path}
              fill={fillUrl}
              stroke={strokeCol}
              strokeWidth={fState.isActive ? '2.2' : '1.5'}
            />
            <circle
              cx={fState.tx}
              cy={fState.ty}
              r={fState.isActive ? 13 : 9}
              fill={
                fState.isActive && isErrorFlash
                  ? 'rgba(251, 113, 133, 0.42)'
                  : fState.isActive
                  ? 'rgba(254, 240, 138, 0.45)'
                  : 'rgba(226, 238, 255, 0.16)'
              }
            />
          </g>
        );
      })}
    </svg>
  );
};
