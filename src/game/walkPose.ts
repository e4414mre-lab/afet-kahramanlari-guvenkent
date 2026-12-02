/**
 * Pure walk-cycle kinematics for Çağrı's jointed rig (no Phaser import, so it is unit-testable).
 * Units are world pixels; the rig stands on y = 0 and is about 99 px tall.
 * Rotations are Phaser radians (positive = clockwise). The rig faces +x; forward swing is negative.
 * Index 0 = far side (−x, drawn behind the torso), index 1 = near side (+x, drawn in front).
 */
export const RIG = {
  hipY: -46.5,
  hipX: [-4.6, 4.6],
  thigh: 21,
  shin: 20.5,
  sole: 5,
  shoulderY: -71,
  shoulderX: [-10.6, 10.6],
  upperArm: 12.5,
  forearm: 11,
  /** World distance covered by one full cycle (two steps). */
  cycle: 104,
} as const;

export interface LegPose {
  hip: number;
  knee: number;
  foot: number;
}
export interface ArmPose {
  shoulder: number;
  elbow: number;
}
export interface WalkPose {
  /** Vertical body offset that keeps the lowest sole on the ground. */
  bodyY: number;
  lean: number;
  legs: [LegPose, LegPose];
  arms: [ArmPose, ArmPose];
}

const THIGH_SWING = 0.5;
const KNEE_BEND = 0.85;
const ARM_SWING = 0.48;

function leg(phase: number, amount: number): LegPose {
  const hip = -THIGH_SWING * Math.sin(phase) * amount;
  // The knee folds while the leg swings forward (cos > 0) and straightens for the stance.
  const knee = (KNEE_BEND * Math.max(0, Math.cos(phase)) + 0.05) * amount;
  return { hip, knee, foot: -(hip + knee) * 0.85 };
}

function arm(phase: number, amount: number, rest: number): ArmPose {
  const shoulder = rest + ARM_SWING * Math.sin(phase) * amount;
  const forward = Math.max(0, -Math.sin(phase));
  return { shoulder, elbow: -(0.16 + 0.42 * forward * amount) };
}

/** Lowest point of a leg's sole, relative to the hip, for a given pose. */
export function soleDepth(p: LegPose) {
  return (
    RIG.thigh * Math.cos(p.hip) +
    RIG.shin * Math.cos(p.hip + p.knee) +
    RIG.sole
  );
}

/**
 * @param phase cycle angle in radians (advances with distance walked)
 * @param amount 0 = standing, 1 = full walking stride
 */
export function walkPose(phase: number, amount: number): WalkPose {
  const a = Math.max(0, Math.min(1, amount));
  const legs: [LegPose, LegPose] = [leg(phase + Math.PI, a), leg(phase, a)];
  // Each arm swings opposite to the leg on the same side.
  const arms: [ArmPose, ArmPose] = [
    arm(phase + Math.PI, a, 0.07),
    arm(phase, a, -0.07),
  ];
  const lowest = Math.max(soleDepth(legs[0]), soleDepth(legs[1]));
  return { bodyY: -(RIG.hipY + lowest), lean: 0.05 * a, legs, arms };
}

/** Advances the cycle by the distance moved this frame. */
export function advancePhase(phase: number, distance: number) {
  return (phase + (distance / RIG.cycle) * Math.PI * 2) % (Math.PI * 2);
}
