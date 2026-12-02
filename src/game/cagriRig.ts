import Phaser from "phaser";
import { RIG, advancePhase, walkPose } from "./walkPose";

/** Colours sampled from cagri-concept.png so the drawn body matches the painted head. */
const C = {
  line: 0x2a221d,
  hoodie: 0x7f9a47,
  hoodieLight: 0x98b25c,
  hoodieDark: 0x5c7334,
  tee: 0xf1e9dc,
  collar: 0x3f5b96,
  zip: 0xd9d4c8,
  pants: 0x252839,
  pantsDark: 0x1a1c2b,
  shoe: 0x4c6cab,
  shoeDark: 0x34508a,
  stripe: 0xeeeae2,
  sole: 0xf0ebe2,
  skin: 0xf0b088,
  skinDark: 0xd38f68,
};
// Head crop inside the concept PNG (1024×1536; figure bbox 39,23 → 1016,1510).
const HEAD = { x: 339, y: 23, w: 380, h: 380, fade: 30 };
const SCALE = 99 / 1487;
const HEAD_KEY = "cagri-rig-head";

export interface CagriRig {
  root: Phaser.GameObjects.Container;
  /** dx/dy: world movement this frame. */
  step(dt: number, dx: number, dy: number, reducedMotion: boolean): void;
}

function headTexture(scene: Phaser.Scene) {
  if (scene.textures.exists(HEAD_KEY)) return true;
  const source = scene.textures.get("cagri").getSourceImage() as
    | HTMLImageElement
    | HTMLCanvasElement;
  const canvas = scene.textures.createCanvas(HEAD_KEY, HEAD.w, HEAD.h);
  if (!canvas) return false;
  const ctx = canvas.getContext();
  ctx.drawImage(source, HEAD.x, HEAD.y, HEAD.w, HEAD.h, 0, 0, HEAD.w, HEAD.h);
  // Soften the cut under the collar so the painted hood blends into the drawn hoodie.
  const fade = ctx.createLinearGradient(0, HEAD.h - HEAD.fade, 0, HEAD.h);
  fade.addColorStop(0, "rgba(0,0,0,1)");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = fade;
  // One rectangle: with destination-in, every fill erases whatever lies outside it.
  ctx.fillRect(0, 0, HEAD.w, HEAD.h);
  ctx.globalCompositeOperation = "source-over";
  canvas.refresh();
  return true;
}

/** A rounded limb segment hanging down from its joint at (0, 0). */
function segment(
  scene: Phaser.Scene,
  length: number,
  width: number,
  fill: number,
  shade: number,
) {
  const g = scene.add.graphics();
  const r = width / 2;
  g.fillStyle(fill).fillRoundedRect(-r, -r, width, length + width, r);
  g.fillStyle(shade, 0.9).fillRoundedRect(r * 0.15, -r, r * 0.85, length + width, {
    tl: 0,
    tr: r,
    bl: 0,
    br: r,
  });
  g.lineStyle(0.9, C.line, 0.55).strokeRoundedRect(-r, -r, width, length + width, r);
  return g;
}

function buildLeg(scene: Phaser.Scene, far: boolean) {
  const tint = (c: number, d: number) => (far ? d : c);
  const shoe = scene.add.graphics();
  shoe.fillStyle(tint(C.shoe, C.shoeDark)).fillRoundedRect(-3.6, -1.5, 11.6, 5.2, 2.4);
  shoe.fillStyle(C.sole).fillRoundedRect(-3.8, 2.6, 12, 2.4, 1.1);
  shoe.lineStyle(0.8, C.stripe, 0.95).lineBetween(-0.5, -0.6, 1.8, 2.2).lineBetween(1.6, -1, 3.9, 2);
  shoe.lineStyle(0.8, C.line, 0.55).strokeRoundedRect(-3.8, -1.5, 12, 6.5, 2.4);
  const foot = scene.add.container(0, RIG.shin, [shoe]);
  const shin = segment(scene, RIG.shin, 6.8, tint(C.pants, C.pantsDark), C.pantsDark);
  const knee = scene.add.container(0, RIG.thigh, [shin, foot]);
  const thigh = segment(scene, RIG.thigh, 8, tint(C.pants, C.pantsDark), C.pantsDark);
  const hip = scene.add.container(RIG.hipX[far ? 0 : 1], RIG.hipY, [thigh, knee]);
  return { hip, knee, foot };
}

function buildArm(scene: Phaser.Scene, far: boolean) {
  const sleeve = far ? C.hoodieDark : C.hoodie;
  const hand = scene.add.graphics();
  hand.fillStyle(far ? C.skinDark : C.skin).fillCircle(0, 1.6, 3.1);
  hand.lineStyle(0.8, C.line, 0.5).strokeCircle(0, 1.6, 3.1);
  const cuff = scene.add.graphics();
  cuff.fillStyle(C.hoodieDark).fillRoundedRect(-3.3, RIG.forearm - 2.6, 6.6, 3, 1.2);
  const lower = segment(scene, RIG.forearm - 1.5, 6, sleeve, C.hoodieDark);
  const handNode = scene.add.container(0, RIG.forearm, [hand]);
  const elbow = scene.add.container(0, RIG.upperArm, [lower, cuff, handNode]);
  const upper = segment(scene, RIG.upperArm, 6.8, sleeve, C.hoodieDark);
  const shoulder = scene.add.container(RIG.shoulderX[far ? 0 : 1], RIG.shoulderY, [upper, elbow]);
  return { shoulder, elbow };
}

function buildTorso(scene: Phaser.Scene) {
  const g = scene.add.graphics();
  // Hood behind the neck, then the hoodie body with an open zip over the tee.
  g.fillStyle(C.hoodieDark).fillEllipse(-0.5, -73.5, 23, 9);
  g.fillStyle(C.pants).fillRoundedRect(-11, -53, 22, 9, 3);
  g.fillStyle(C.hoodie).fillRoundedRect(-12.6, -76, 25.2, 29, 6);
  g.fillStyle(C.hoodieLight, 0.75).fillRoundedRect(-12.6, -76, 7, 26, { tl: 6, tr: 0, bl: 4, br: 0 });
  g.fillStyle(C.hoodieDark, 0.9).fillRoundedRect(6.4, -76, 6.2, 29, { tl: 0, tr: 6, bl: 0, br: 6 });
  g.fillStyle(C.tee).fillRect(-3.4, -74.5, 7.8, 24.5);
  g.fillStyle(C.collar).fillRect(-3.4, -74.8, 7.8, 1.6);
  g.lineStyle(0.8, C.zip, 0.95).lineBetween(-3.4, -74, -3.4, -50).lineBetween(4.4, -74, 4.4, -50);
  g.fillStyle(C.hoodieDark).fillRoundedRect(-12.6, -50.6, 25.2, 3.6, 1.6);
  g.lineStyle(0.7, C.hoodieDark, 0.9).lineBetween(6, -60, 10.5, -53.5);
  g.lineStyle(0.9, C.line, 0.55).strokeRoundedRect(-12.6, -76, 25.2, 29, 6);
  return g;
}

/** Jointed, procedurally animated Çağrı built from the concept head and sampled palette. */
export function createCagriRig(scene: Phaser.Scene): CagriRig | undefined {
  if (!scene.textures.exists("cagri") || !headTexture(scene)) return undefined;
  const legs = [buildLeg(scene, true), buildLeg(scene, false)];
  const arms = [buildArm(scene, true), buildArm(scene, false)];
  const torso = buildTorso(scene);
  const head = scene.add
    .image((HEAD.x - 39 - 977 / 2) * SCALE, -99, HEAD_KEY)
    .setOrigin(0, 0)
    .setDisplaySize(HEAD.w * SCALE, HEAD.h * SCALE);
  const chest = scene.add.container(0, -RIG.hipY, [arms[0].shoulder, torso, arms[1].shoulder, head]);
  // Lean and breathing pivot at the hips so the legs stay attached.
  const upper = scene.add.container(0, RIG.hipY, [chest]);
  const body = scene.add.container(0, 0, [legs[0].hip, legs[1].hip, upper]);
  const root = scene.add.container(0, 0, [body]);
  let phase = 0;
  let amount = 0;
  let facing = 1;
  let breath = 0;
  const apply = (reducedMotion: boolean) => {
    const pose = walkPose(phase, amount);
    legs.forEach((l, i) => {
      l.hip.rotation = pose.legs[i].hip;
      l.knee.rotation = pose.legs[i].knee;
      l.foot.rotation = pose.legs[i].foot;
    });
    arms.forEach((a, i) => {
      a.shoulder.rotation = pose.arms[i].shoulder;
      a.elbow.rotation = pose.arms[i].elbow;
    });
    body.y = pose.bodyY;
    upper.rotation = reducedMotion ? 0 : pose.lean;
    chest.y = -RIG.hipY + (reducedMotion ? 0 : Math.sin(breath) * 0.35 * (1 - amount));
    root.scaleX = facing;
  };
  apply(false);
  return {
    root,
    step(dt, dx, dy, reducedMotion) {
      const distance = Math.hypot(dx, dy);
      const moving = distance > 0.05;
      if (Math.abs(dx) > 0.15) facing = dx > 0 ? 1 : -1;
      amount += ((moving ? 1 : 0) - amount) * Math.min(1, dt * (moving ? 10 : 7));
      if (amount < 0.01 && !moving) amount = 0;
      if (moving) phase = advancePhase(phase, distance);
      else if (amount === 0) phase = 0;
      breath += dt * 2.2;
      apply(reducedMotion);
    },
  };
}
