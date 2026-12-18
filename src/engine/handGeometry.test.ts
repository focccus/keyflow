import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildActiveFingerFillPath,
  buildActiveFingerRimPath,
  buildHandCreasePaths,
  buildUnifiedHandPath,
  computeFingerPose,
  FINGER_SPECS,
  solveAllHandPoses,
  type FingerPose,
} from './handGeometry';
import type { FingerId } from './keyboardLayout';

function createRestingPoses(): Record<FingerId, FingerPose> {
  const entries = (Object.keys(FINGER_SPECS) as FingerId[]).map((fid) => [
    fid,
    computeFingerPose(FINGER_SPECS[fid], null, false, false, 0, 0),
  ]);
  return Object.fromEntries(entries) as Record<FingerId, FingerPose>;
}

test('buildUnifiedHandPath generates single closed non-NaN SVG paths for left and right hands', () => {
  const poses = createRestingPoses();
  const leftPath = buildUnifiedHandPath('L', poses, 0, 0, 0);
  const rightPath = buildUnifiedHandPath('R', poses, 0, 0, 0);

  assert.ok(leftPath.startsWith('M '));
  assert.ok(leftPath.endsWith(' Z'));
  assert.ok(rightPath.startsWith('M '));
  assert.ok(rightPath.endsWith(' Z'));
  assert.equal(leftPath.includes('NaN'), false);
  assert.equal(rightPath.includes('NaN'), false);
  assert.equal(leftPath.match(/Z/g)?.length, 1);
  assert.equal(rightPath.match(/Z/g)?.length, 1);
});

test('solveAllHandPoses glides palm downward and couples neighbor fingers when pressing bottom row C', () => {
  const cKey = {
    id: 'c',
    primary: 'C',
    widthU: 1,
    finger: 'LM' as const,
    cx: 4.5,
    cy: 3.5,
  };
  const solved = solveAllHandPoses(cKey, null, 'LM', null, false);
  const lm = solved.poses.LM;
  const lr = solved.poses.LR;
  const li = solved.poses.LI;

  assert.equal(lm.tx, 450);
  assert.equal(lm.ty, 350);
  // Palm shifts down so Middle finger keeps realistic >125px length instead of crushing to 40px
  const lmLen = Math.hypot(lm.tx - lm.kx, lm.ty - lm.ky);
  assert.ok(lmLen > 120, `Expected realistic curled finger length >120px, got ${lmLen}`);
  // Adjacent fingers curl sympathetically downward with Middle finger
  assert.ok(lr.ty > FINGER_SPECS.LR.ry + 35);
  assert.ok(li.ty > FINGER_SPECS.LI.ry + 35);
});

test('computeFingerPose and active finger overlays stay valid across reaches', () => {
  const nKey = {
    id: 'n',
    primary: 'N',
    widthU: 1,
    finger: 'RI' as const,
    isHome: true,
    cx: 8.25,
    cy: 2.5,
  };
  const riPose = computeFingerPose(FINGER_SPECS.RI, nKey, true, true, 0, 0);
  assert.equal(riPose.tx, 825);
  assert.equal(riPose.ty, 256);

  const rimPath = buildActiveFingerRimPath(riPose);
  const fillPath = buildActiveFingerFillPath(riPose);
  assert.equal(rimPath.endsWith('Z'), false);
  assert.equal(fillPath.endsWith('Z'), true);
});

test('resting finger proportions match realistic human anatomy (Middle > Index/Ring >> Pinky) and thumb rises naturally', () => {
  const poses = createRestingPoses();
  const len = (f: FingerId) => Math.hypot(poses[f].tx - poses[f].kx, poses[f].ty - poses[f].ky);
  const middleLen = len('LM');
  const indexLen = len('LI');
  const ringLen = len('LR');
  const pinkyLen = len('LP');

  assert.ok(middleLen > indexLen && middleLen > ringLen, 'Middle finger must be longest');
  assert.ok(pinkyLen < indexLen * 0.82 && pinkyLen < ringLen * 0.85, 'Pinky must be noticeably shorter');

  const ltAngleDeg = Math.abs((Math.atan2(poses.LT.ty - poses.LT.ky, poses.LT.tx - poses.LT.kx) * 180) / Math.PI);
  assert.ok(ltAngleDeg > 45 && ltAngleDeg < 75, `Expected natural typing thumb angle 45-75deg, got ${ltAngleDeg}`);
  assert.ok(poses.LT.baseLeft.x > poses.LI.baseRight.x, 'Left thumb base must stay outside index base without folding');
  assert.ok(poses.RT.baseRight.x < poses.RI.baseLeft.x, 'Right thumb base must stay outside index base without folding');

  const leftCreases = buildHandCreasePaths('L', poses, 0, 0, 0);
  const rightCreases = buildHandCreasePaths('R', poses, 0, 0, 0);
  assert.equal(leftCreases.fingerCreases.length, 9);
  assert.equal(rightCreases.fingerCreases.length, 9);
  assert.equal(leftCreases.palmCreases.length, 0);
  assert.equal(rightCreases.palmCreases.length, 0);
  assert.equal(leftCreases.fingerCreases.join(' ').includes('NaN'), false);
});
