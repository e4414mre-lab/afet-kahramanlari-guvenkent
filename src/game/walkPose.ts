/**
 * Pure walk-cycle kinematics for Çağrı's jointed rig (no Phaser import, so it is unit-testable).
 * Angles describe the legs and arms in the walking (sagittal) plane: 0 hangs straight down,
 * negative swings forward. The rig projects them onto the screen for side, front and back views.
 * Index 0 = far/left side, index 1 = near/right side.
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
  /**
   * World distance covered by one full cycle (two steps). The game moves fast for a walk,
   * so a long cycle keeps the cadence near a brisk three steps per second.
   */
  cycle: 150,
} as const;

export interface LegPose {
  /** Thigh angle (negative = forward). */
  hip: number;
  /** Knee flexion relative to the thigh. */
  knee: number;
  /** Shoe pitch relative to the ground: negative = toe up (heel strike), positive = heel up (push-off). */
  foot: number;
}
export interface ArmPose {
  shoulder: number;
  elbow: number;
}
export interface WalkPose {
  /** Vertical body offset that keeps the lowest sole on the ground (y grows downward). */
  bodyY: number;
  lean: number;
  /** Sideways pelvis shift toward the supporting leg, in pixels (visible from front/back). */
  sway: number;
  legs: [LegPose, LegPose];
  arms: [ArmPose, ArmPose];
}

const THIGH_FORWARD = 0.46;
const THIGH_BACK = 0.38;
const KNEE_SWING = 0.95;
const KNEE_STANCE = 0.12;
const ARM_SWING = 0.42;

function leg(phase: number, amount: number): LegPose {
  const s = Math.sin(phase),
    c = Math.cos(phase);
  // Real gait reaches further forward than back.
  const hip = -(s > 0 ? THIGH_FORWARD : THIGH_BACK) * s * amount;
  // Swing phase (cos > 0) folds the knee to clear the ground; the stance knee only softens
  // just after heel strike to absorb the load.
  const knee =
    (KNEE_SWING * Math.max(0, c) ** 1.4 +
      KNEE_STANCE * Math.max(0, -c) * Math.max(0, s)) *
    amount;
  const foot =
    (-0.32 * Math.max(0, s) * Math.max(0, -c) +
      0.55 * Math.max(0, -s) * Math.max(0, c)) *
    amount;
  return { hip, knee, foot };
}

function arm(phase: number, amount: number, rest: number): ArmPose {
  const shoulder = rest + ARM_SWING * Math.sin(phase) * amount;
  // The forearm trails the upper arm slightly and folds most at the front of the swing.
  const forward = Math.max(0, -Math.sin(phase - 0.45));
  return { shoulder, elbow: -(0.14 + 0.45 * forward * amount) };
}

/** Height of a leg's sole below the hip for a given pose. */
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
  return {
    bodyY: -(RIG.hipY + lowest),
    lean: 0.045 * a,
    // The near (+x) leg supports while cos(phase) < 0, so the pelvis shifts toward +x then.
    sway: -1.3 * Math.cos(phase) * a,
    legs,
    arms,
  };
}

/** Advances the cycle by the distance moved this frame. */
export function advancePhase(phase: number, distance: number) {
  return (phase + (distance / RIG.cycle) * Math.PI * 2) % (Math.PI * 2);
}
