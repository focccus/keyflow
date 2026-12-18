import React, { useId } from 'react';
import type { FingerId, KeyDefinition } from '../engine/keyboardLayout';
import {
  buildActiveFingerFillPath,
  buildActiveFingerRimPath,
  buildHandCreasePaths,
  buildUnifiedHandPath,
  solveAllHandPoses,
  type FingerPose,
} from '../engine/handGeometry';

interface AnimatedHandsProps {
  primaryKey: KeyDefinition | null;
  shiftKey: KeyDefinition | null;
  activeFinger: FingerId | null;
  shiftFinger: FingerId | null;
  isPressing: boolean;
  isErrorFlash: boolean;
}

const ALL_FINGERS: FingerId[] = ['LP', 'LR', 'LM', 'LI', 'LT', 'RT', 'RI', 'RM', 'RR', 'RP'];

export const AnimatedHands: React.FC<AnimatedHandsProps> = ({
  primaryKey,
  shiftKey,
  activeFinger,
  shiftFinger,
  isPressing,
  isErrorFlash,
}) => {
  const uid = useId().replace(/:/g, '');

  const { poses, left, right } = solveAllHandPoses(
    primaryKey,
    shiftKey,
    activeFinger,
    shiftFinger,
    isPressing
  );

  const leftHandPath = buildUnifiedHandPath(
    'L',
    poses,
    left.palmShiftX,
    left.palmShiftY,
    left.palmTiltRad
  );
  const rightHandPath = buildUnifiedHandPath(
    'R',
    poses,
    right.palmShiftX,
    right.palmShiftY,
    right.palmTiltRad
  );

  const pathTransition = 'd 140ms cubic-bezier(0.22, 1, 0.36, 1)';

  const renderSoftSculpting = (pose: FingerPose) => {
    const isThumb = pose.spec.indexInHand === 4;
    const ridgeEnd: PointTuple = [
      pose.kx + (pose.tx - pose.kx) * 0.86,
      pose.ky + (pose.ty - pose.ky) * 0.86,
    ];
    const ridgeStart: PointTuple = [
      pose.kx + pose.ux * (isThumb ? 12 : 4),
      pose.ky + pose.uy * (isThumb ? 12 : 4),
    ];

    const tipGlowCx = pose.tx + pose.ux * (pose.rTip * 0.12);
    const tipGlowCy = pose.ty + pose.uy * (pose.rTip * 0.12);
    const angleDeg = (Math.atan2(pose.uy, pose.ux) * 180) / Math.PI + 90;

    return (
      <g key={`sculpt-${pose.spec.id}`}>
        {/* Soft cylindrical dorsal highlight along finger center */}
        <line
          x1={ridgeStart[0].toFixed(1)}
          y1={ridgeStart[1].toFixed(1)}
          x2={ridgeEnd[0].toFixed(1)}
          y2={ridgeEnd[1].toFixed(1)}
          stroke={
            pose.isActive
              ? isErrorFlash
                ? 'rgba(254, 205, 211, 0.22)'
                : 'rgba(254, 243, 199, 0.28)'
              : 'rgba(244, 248, 255, 0.16)'
          }
          strokeWidth={(pose.rMid * 0.72).toFixed(1)}
          strokeLinecap="round"
          filter={`url(#${uid}-softRidge)`}
        />

        {/* Soft translucent fingertip pad sheen (zero outline stroke) */}
        <ellipse
          cx={tipGlowCx}
          cy={tipGlowCy}
          rx={pose.rTip * 0.50}
          ry={pose.rTip * 0.68}
          transform={`rotate(${angleDeg.toFixed(1)} ${tipGlowCx.toFixed(1)} ${tipGlowCy.toFixed(1)})`}
          fill={
            pose.isActive
              ? isErrorFlash
                ? 'rgba(254, 226, 226, 0.22)'
                : 'rgba(254, 249, 195, 0.24)'
              : 'rgba(244, 248, 255, 0.11)'
          }
          style={{ transition: 'all 140ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </g>
    );
  };

  const renderHand = (
    hand: 'L' | 'R',
    handPath: string,
    shiftX: number,
    shiftY: number,
    tiltRad: number
  ) => {
    const clipId = `${uid}-clip-${hand}`;
    const maskId = `${uid}-wristFade-${hand}`;
    const maskGradId = `${uid}-wristFadeGrad-${hand}`;
    const wristFadeEnd = Math.min(608, Math.max(572, 592 + shiftY * 0.35));
    const wristFadeStart = wristFadeEnd - 64;
    const fadeTop = -120;
    const fadeSpan = Math.max(1, wristFadeEnd - fadeTop);
    const fadeStartPct = Math.max(0, Math.min(98, ((wristFadeStart - fadeTop) / fadeSpan) * 100));
    const fadeMidPct = fadeStartPct + (100 - fadeStartPct) * 0.58;
    const handPoses = ALL_FINGERS.map((f) => poses[f]).filter((p) => p.spec.hand === hand);
    const activeHandPoses = handPoses.filter((p) => p.isActive);
    const creases = buildHandCreasePaths(hand, poses, shiftX, shiftY, tiltRad);

    return (
      <g key={hand} mask={`url(#${maskId})`}>
        <defs>
          <clipPath id={clipId}>
            <path d={handPath} style={{ transition: pathTransition }} />
          </clipPath>

          <linearGradient
            id={maskGradId}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1={fadeTop}
            x2="0"
            y2={wristFadeEnd}
          >
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset={`${fadeStartPct.toFixed(1)}%`} stopColor="white" stopOpacity="1" />
            <stop offset={`${fadeMidPct.toFixed(1)}%`} stopColor="white" stopOpacity="0.42" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <mask id={maskId} maskUnits="userSpaceOnUse" x="-100" y="-120" width="1700" height="820">
            <rect
              x="-100"
              y="-120"
              width="1700"
              height="820"
              fill={`url(#${maskGradId})`}
            />
          </mask>
        </defs>

        {/* Soft volumetric frosted hand silhouette */}
        <path
          d={handPath}
          fill={`url(#${uid}-handFrost)`}
          style={{ transition: pathTransition }}
        />

        {/* Interior soft 3D sculpting, edge bevel shadow, and active finger glow clipped inside hand */}
        <g clipPath={`url(#${clipId})`}>
          {/* Soft ambient edge shading inside contour for 3D depth without harsh outlines */}
          <path
            d={handPath}
            fill="none"
            stroke="rgba(116, 138, 196, 0.34)"
            strokeWidth="7"
            strokeLinejoin="round"
            filter={`url(#${uid}-innerShade)`}
            style={{ transition: pathTransition }}
          />

          {/* Active finger warm amber/rose inner illumination */}
          {activeHandPoses.map((pose) => {
            const gradId = `${uid}-activeGrad-${pose.spec.id}`;
            const fillPath = buildActiveFingerFillPath(pose);
            const rimPath = buildActiveFingerRimPath(pose);
            const baseRgb = isErrorFlash ? '244, 63, 94' : '245, 158, 11';
            const tipRgb = isErrorFlash ? '253, 164, 175' : '251, 191, 36';

            return (
              <g key={pose.spec.id} filter={`url(#${uid}-activeGlow)`}>
                <defs>
                  <linearGradient
                    id={gradId}
                    gradientUnits="userSpaceOnUse"
                    x1={pose.tx}
                    y1={pose.ty}
                    x2={pose.kx - pose.ux * 26}
                    y2={pose.ky - pose.uy * 26}
                  >
                    <stop offset="0%" stopColor={`rgb(${tipRgb})`} stopOpacity="0.82" />
                    <stop offset="56%" stopColor={`rgb(${baseRgb})`} stopOpacity="0.46" />
                    <stop offset="100%" stopColor={`rgb(${baseRgb})`} stopOpacity="0" />
                  </linearGradient>
                </defs>

                <path
                  d={fillPath}
                  fill={`url(#${gradId})`}
                  style={{ transition: pathTransition }}
                />
                <path
                  d={rimPath}
                  fill="none"
                  stroke={`rgba(${tipRgb}, 0.38)`}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ transition: pathTransition }}
                />
              </g>
            );
          })}

          {handPoses.map(renderSoftSculpting)}

          {/* Ultra-subtle anatomical joint & palmar depth hints matching 3D frosted reference */}
          {creases.fingerCreases.map((d, idx) => (
            <path
              key={`fc-${hand}-${idx}`}
              d={d}
              fill="none"
              stroke="rgba(128, 148, 208, 0.14)"
              strokeWidth="1.2"
              strokeLinecap="round"
              style={{ transition: pathTransition }}
            />
          ))}
          {creases.palmCreases.map((d, idx) => (
            <path
              key={`pc-${hand}-${idx}`}
              d={d}
              fill="none"
              stroke="rgba(120, 142, 204, 0.12)"
              strokeWidth="1.3"
              strokeLinecap="round"
              style={{ transition: pathTransition }}
            />
          ))}
        </g>

        {/* Ultra-soft frosted rim (no cartoon border) */}
        <path
          d={handPath}
          fill="none"
          stroke="rgba(228, 238, 255, 0.14)"
          strokeWidth="1"
          strokeLinejoin="round"
          style={{ transition: pathTransition }}
        />
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 1500 500"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full select-none overflow-visible"
      aria-hidden="true"
    >
      <defs>
        {/* Frosted cool periwinkle-white 3D translucent gradient */}
        <linearGradient id={`${uid}-handFrost`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#eff4ff" stopOpacity="0.62" />
          <stop offset="48%" stopColor="#c5d5fb" stopOpacity="0.50" />
          <stop offset="100%" stopColor="#92a7df" stopOpacity="0.39" />
        </linearGradient>

        <filter id={`${uid}-innerShade`} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="4.5" />
        </filter>

        <filter id={`${uid}-softRidge`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5.5" />
        </filter>

        <filter id={`${uid}-activeGlow`} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="7" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {renderHand('L', leftHandPath, left.palmShiftX, left.palmShiftY, left.palmTiltRad)}
      {renderHand('R', rightHandPath, right.palmShiftX, right.palmShiftY, right.palmTiltRad)}
    </svg>
  );
};

type PointTuple = [number, number];
