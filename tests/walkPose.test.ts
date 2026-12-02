import assert from "node:assert/strict";
import test from "node:test";
import {
  RIG,
  advancePhase,
  soleDepth,
  walkPose,
} from "../src/game/walkPose.ts";

const phases = Array.from({ length: 64 }, (_, i) => (i / 64) * Math.PI * 2);
const ground = (pose: ReturnType<typeof walkPose>) =>
  pose.legs.map((l) => RIG.hipY + pose.bodyY + soleDepth(l));

test("standing pose is neutral and rests on the ground", () => {
  const pose = walkPose(1.3, 0);
  assert.ok(Math.abs(pose.bodyY) < 1e-9);
  assert.ok(Math.abs(pose.lean) < 1e-12);
  for (const l of pose.legs) assert.ok(Math.abs(l.hip) < 1e-12);
  for (const y of ground(pose)) assert.ok(Math.abs(y) < 1e-9);
});

test("while walking one sole is always planted and the hips only dip slightly", () => {
  for (const phase of phases) {
    const pose = walkPose(phase, 1);
    const soles = ground(pose);
    assert.ok(
      Math.abs(Math.max(...soles)) < 1e-9,
      `no foot on ground at ${phase}`,
    );
    assert.ok(
      soles.every((y) => y <= 1e-9),
      "a foot sinks below the ground",
    );
    // Hips drop (y grows downward) as the stride opens, by a few pixels at most.
    assert.ok(pose.bodyY >= -1e-9 && pose.bodyY < 6, `bob ${pose.bodyY}`);
  }
});

test("legs alternate and each arm swings against the leg on its side", () => {
  let lifted = 0;
  for (const phase of phases) {
    const pose = walkPose(phase, 1);
    assert.ok(
      pose.legs[0].hip * pose.legs[1].hip <= 1e-12,
      "legs swing together",
    );
    for (const side of [0, 1]) {
      const legForward = -pose.legs[side].hip;
      const rest = side === 0 ? 0.07 : -0.07;
      const armForward = -(pose.arms[side].shoulder - rest);
      assert.ok(legForward * armForward <= 1e-12, "arm moves with its own leg");
    }
    const soles = ground(pose);
    if (Math.abs(soles[0] - soles[1]) > 2) lifted++;
  }
  assert.ok(
    lifted > phases.length / 3,
    "feet never visibly lift off the ground",
  );
  const strides = phases.map((p) => walkPose(p, 1).legs[1].hip);
  assert.ok(
    Math.max(...strides) - Math.min(...strides) > 0.8,
    "stride too small",
  );
});

test("heel strikes in front, toe pushes off behind, and the pelvis sways over the supporting leg", () => {
  let heel = 0,
    toe = 0;
  for (const phase of phases) {
    const pose = walkPose(phase, 1);
    for (const l of pose.legs) {
      if (l.foot < -0.05) {
        heel++;
        assert.ok(l.hip < 0, "toe lifts while the leg is behind");
      }
      if (l.foot > 0.05) {
        toe++;
        assert.ok(l.hip > 0, "heel lifts while the leg is in front");
      }
    }
    // Near leg (index 1) supports while its knee is nearly straight.
    if (Math.abs(pose.sway) > 0.5) {
      const support = pose.sway > 0 ? 1 : 0;
      assert.ok(
        pose.legs[support].knee < 0.2,
        `pelvis shifts over a swinging leg at ${phase}`,
      );
    }
  }
  assert.ok(heel > 4 && toe > 4, "no heel strike or push-off");
  assert.ok(Math.abs(walkPose(0, 0).sway) < 1e-12);
});

test("cycle advances with distance and wraps", () => {
  assert.equal(advancePhase(0, 0), 0);
  assert.ok(Math.abs(advancePhase(0, RIG.cycle / 4) - Math.PI / 2) < 1e-9);
  assert.ok(advancePhase(6, RIG.cycle) < Math.PI * 2);
});
