import Phaser from "phaser";
import { RIG, advancePhase, walkPose } from "./walkPose";
import { gameAudio } from "./audio/gameAudio";

/** Colours sampled from cagri-concept.png so the drawn body matches the painted head. */
const C = {
  line: 0x2a221d,
  hoodie: 0x7f9a47,
  hoodieLight: 0x98b25c,
  hoodieDark: 0x5c7334,
  hoodieDeep: 0x4a5e2a,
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
const HEAD = { x: 339, y: 23, w: 380, h: 380, fade: 30, hair: 140 };
const SCALE = 99 / 1487;
const HEAD_X = (HEAD.x - 39 - 977 / 2) * SCALE;
const FRONT_KEY = "cagri-rig-head";
const BACK_KEY = "cagri-rig-head-back";
/** How far a forward step travels up/down the screen when walking toward or away from the camera. */
const DEPTH = 0.42;

export interface CagriRig {
  root: Phaser.GameObjects.Container;
  /** dx/dy: world movement this frame. */
  step(dt: number, dx: number, dy: number, reducedMotion: boolean): void;
}

function fadeBottom(ctx: CanvasRenderingContext2D) {
  const fade = ctx.createLinearGradient(0, HEAD.h - HEAD.fade, 0, HEAD.h);
  fade.addColorStop(0, "rgba(0,0,0,1)");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = fade;
  // One rectangle: with destination-in, every fill erases whatever lies outside it.
  ctx.fillRect(0, 0, HEAD.w, HEAD.h);
  ctx.globalCompositeOperation = "source-over";
}

function headTextures(scene: Phaser.Scene) {
  if (scene.textures.exists(FRONT_KEY) && scene.textures.exists(BACK_KEY))
    return true;
  const source = scene.textures.get("cagri").getSourceImage() as
    HTMLImageElement | HTMLCanvasElement;
  const front = scene.textures.createCanvas(FRONT_KEY, HEAD.w, HEAD.h);
  const back = scene.textures.createCanvas(BACK_KEY, HEAD.w, HEAD.h);
  if (!front || !back) return false;
  let ctx = front.getContext();
  ctx.drawImage(source, HEAD.x, HEAD.y, HEAD.w, HEAD.h, 0, 0, HEAD.w, HEAD.h);
  fadeBottom(ctx);
  front.refresh();
  // Back of the head: the painted hair stretched over the head's own silhouette,
  // mirrored so the profile bump reads as the back of the skull, darker at the nape.
  ctx = back.getContext();
  ctx.save();
  ctx.translate(HEAD.w, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(
    source,
    HEAD.x,
    HEAD.y,
    HEAD.w,
    HEAD.hair,
    0,
    0,
    HEAD.w,
    HEAD.h * 0.86,
  );
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(source, HEAD.x, HEAD.y, HEAD.w, HEAD.h, 0, 0, HEAD.w, HEAD.h);
  ctx.restore();
  ctx.globalCompositeOperation = "source-atop";
  const nape = ctx.createLinearGradient(0, HEAD.h * 0.45, 0, HEAD.h);
  nape.addColorStop(0, "rgba(40,24,16,0)");
  nape.addColorStop(1, "rgba(40,24,16,0.55)");
  ctx.fillStyle = nape;
  ctx.fillRect(0, 0, HEAD.w, HEAD.h);
  ctx.globalCompositeOperation = "source-over";
  fadeBottom(ctx);
  back.refresh();
  return true;
}

/** A rounded limb segment of nominal length `length`, hanging down from (0, 0). */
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
  g.fillStyle(shade, 0.9).fillRoundedRect(
    r * 0.15,
    -r,
    r * 0.85,
    length + width,
    {
      tl: 0,
      tr: r,
      bl: 0,
      br: r,
    },
  );
  g.lineStyle(0.9, C.line, 0.55).strokeRoundedRect(
    -r,
    -r,
    width,
    length + width,
    r,
  );
  return g;
}

/** Places a segment between two joints, stretching it to the projected length. */
function span(
  g: Phaser.GameObjects.Graphics,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  length: number,
) {
  const vx = x2 - x1,
    vy = y2 - y1;
  g.setPosition(x1, y1);
  g.rotation = Math.atan2(-vx, vy);
  g.scaleY = Math.max(0.25, Math.hypot(vx, vy) / length);
}

function shoe(scene: Phaser.Scene, far: boolean) {
  const g = scene.add.graphics();
  g.fillStyle(far ? C.shoeDark : C.shoe).fillRoundedRect(
    -3.6,
    -1.5,
    11.6,
    5.2,
    2.4,
  );
  g.fillStyle(C.sole).fillRoundedRect(-3.8, 2.6, 12, 2.4, 1.1);
  g.lineStyle(0.8, C.stripe, 0.95)
    .lineBetween(-0.5, -0.6, 1.8, 2.2)
    .lineBetween(1.6, -1, 3.9, 2);
  g.lineStyle(0.8, C.line, 0.55).strokeRoundedRect(-3.8, -1.5, 12, 6.5, 2.4);
  return g;
}

function hand(scene: Phaser.Scene, far: boolean) {
  const g = scene.add.graphics();
  g.fillStyle(C.hoodieDark).fillRoundedRect(-3.3, -3.6, 6.6, 3, 1.2);
  g.fillStyle(far ? C.skinDark : C.skin).fillCircle(0, 1.2, 3.1);
  g.lineStyle(0.8, C.line, 0.5).strokeCircle(0, 1.2, 3.1);
  return g;
}

function frontTorso(scene: Phaser.Scene) {
  const g = scene.add.graphics();
  g.fillStyle(C.hoodieDark).fillEllipse(-0.5, -73.5, 23, 9);
  g.fillStyle(C.pants).fillRoundedRect(-11, -53, 22, 9, 3);
  g.fillStyle(C.hoodie).fillRoundedRect(-12.6, -76, 25.2, 29, 6);
  g.fillStyle(C.hoodieLight, 0.75).fillRoundedRect(-12.6, -76, 7, 26, {
    tl: 6,
    tr: 0,
    bl: 4,
    br: 0,
  });
  g.fillStyle(C.hoodieDark, 0.9).fillRoundedRect(6.4, -76, 6.2, 29, {
    tl: 0,
    tr: 6,
    bl: 0,
    br: 6,
  });
  g.fillStyle(C.tee).fillRect(-3.4, -74.5, 7.8, 24.5);
  g.fillStyle(C.collar).fillRect(-3.4, -74.8, 7.8, 1.6);
  g.lineStyle(0.8, C.zip, 0.95)
    .lineBetween(-3.4, -74, -3.4, -50)
    .lineBetween(4.4, -74, 4.4, -50);
  g.fillStyle(C.hoodieDark).fillRoundedRect(-12.6, -50.6, 25.2, 3.6, 1.6);
  g.lineStyle(0.7, C.hoodieDark, 0.9).lineBetween(6, -60, 10.5, -53.5);
  g.lineStyle(0.9, C.line, 0.55).strokeRoundedRect(-12.6, -76, 25.2, 29, 6);
  return g;
}

function backTorso(scene: Phaser.Scene) {
  const g = scene.add.graphics();
  g.fillStyle(C.pants).fillRoundedRect(-11, -53, 22, 9, 3);
  g.fillStyle(C.hoodie).fillRoundedRect(-12.6, -76, 25.2, 29, 6);
  g.fillStyle(C.hoodieLight, 0.6).fillRoundedRect(-12.6, -76, 6, 27, {
    tl: 6,
    tr: 0,
    bl: 4,
    br: 0,
  });
  g.fillStyle(C.hoodieDark, 0.85).fillRoundedRect(7, -76, 5.6, 29, {
    tl: 0,
    tr: 6,
    bl: 0,
    br: 6,
  });
  g.lineStyle(0.6, C.hoodieDark, 0.7).lineBetween(0, -62, 0, -51);
  g.fillStyle(C.hoodieDark).fillRoundedRect(-12.6, -50.6, 25.2, 3.6, 1.6);
  g.lineStyle(0.9, C.line, 0.55).strokeRoundedRect(-12.6, -76, 25.2, 29, 6);
  // Hood resting on the shoulders, drawn over the back and under the head.
  g.fillStyle(C.hoodieDark).fillRoundedRect(-9.5, -77.5, 19, 14.5, {
    tl: 4,
    tr: 4,
    bl: 9,
    br: 9,
  });
  g.fillStyle(C.hoodie).fillRoundedRect(-8.3, -76.6, 16.6, 12, {
    tl: 3,
    tr: 3,
    bl: 8,
    br: 8,
  });
  g.fillStyle(C.hoodieDeep, 0.9).fillEllipse(0, -75.2, 11, 4);
  g.lineStyle(0.8, C.line, 0.5).strokeRoundedRect(-9.5, -77.5, 19, 14.5, {
    tl: 4,
    tr: 4,
    bl: 9,
    br: 9,
  });
  g.fillStyle(C.skinDark).fillRoundedRect(-3, -77.5, 6, 3.4, 1.4);
  return g;
}

type Limb = {
  upper: Phaser.GameObjects.Graphics;
  lower: Phaser.GameObjects.Graphics;
  end: Phaser.GameObjects.Graphics;
};

/** Jointed, procedurally animated Çağrı built from the concept head and sampled palette. */
export function createCagriRig(scene: Phaser.Scene): CagriRig | undefined {
  if (!scene.textures.exists("cagri") || !headTextures(scene)) return undefined;
  const legs: Limb[] = [true, false].map((far) => ({
    upper: segment(
      scene,
      RIG.thigh,
      8,
      far ? C.pantsDark : C.pants,
      C.pantsDark,
    ),
    lower: segment(
      scene,
      RIG.shin,
      6.8,
      far ? C.pantsDark : C.pants,
      C.pantsDark,
    ),
    end: shoe(scene, far),
  }));
  const arms: Limb[] = [true, false].map((far) => ({
    upper: segment(
      scene,
      RIG.upperArm,
      6.8,
      far ? C.hoodieDark : C.hoodie,
      C.hoodieDark,
    ),
    lower: segment(
      scene,
      RIG.forearm,
      6,
      far ? C.hoodieDark : C.hoodie,
      C.hoodieDark,
    ),
    end: hand(scene, far),
  }));
  const torsoFront = frontTorso(scene);
  const torsoBack = backTorso(scene);
  const size = (img: Phaser.GameObjects.Image) =>
    img.setOrigin(0, 0).setDisplaySize(HEAD.w * SCALE, HEAD.h * SCALE);
  const headFront = size(scene.add.image(HEAD_X, -99, FRONT_KEY));
  const headBack = size(scene.add.image(HEAD_X, -99, BACK_KEY));
  const parts = (l: Limb) => [l.upper, l.lower, l.end];
  const body = scene.add.container(0, 0);
  const root = scene.add.container(0, 0, [body]);
  const order = (back: boolean, side: boolean) => {
    body.removeAll(false);
    // Legs sit under the hoodie hem; in profile the far arm hides behind the torso.
    body.add([...parts(legs[0]), ...parts(legs[1])]);
    if (side && !back) body.add(parts(arms[0]));
    body.add(back ? torsoBack : torsoFront);
    if (!side || back) body.add(parts(arms[0]));
    body.add(parts(arms[1]));
    body.add(back ? headBack : headFront);
    torsoFront.setVisible(!back);
    headFront.setVisible(!back);
    torsoBack.setVisible(back);
    headBack.setVisible(back);
  };
  let phase = 0,
    amount = 0,
    breath = 0,
    facing = 1,
    back = false,
    side = true,
    turn = 1,
    travel = 0,
    steps = -1;
  const heading = new Phaser.Math.Vector2(1, 0.25);
  order(back, side);

  const apply = (reducedMotion: boolean) => {
    const pose = walkPose(phase, amount);
    // Screen components of "forward": fx sideways (in the rig's facing frame), fz toward camera.
    const fx = Math.max(0.3, Math.abs(heading.x));
    const fz = heading.y;
    const lateral = 1 - Math.min(1, Math.abs(heading.x));
    const spread = 0.55 + 0.45 * lateral;
    const sway = reducedMotion ? 0 : pose.sway * lateral;
    const leanX = reducedMotion ? 0 : pose.lean * 25 * fx;
    const lift = reducedMotion ? 0 : Math.sin(breath) * 0.35 * (1 - amount);
    const project = (fwd: number, down: number) =>
      [fwd * fx, down + fwd * fz * DEPTH] as const;

    legs.forEach((l, i) => {
      const p = pose.legs[i];
      const hx = RIG.hipX[i] * spread + sway,
        hy = RIG.hipY + pose.bodyY;
      const [kx, ky] = project(
        -RIG.thigh * Math.sin(p.hip),
        RIG.thigh * Math.cos(p.hip),
      );
      const b = p.hip + p.knee;
      const [ax, ay] = project(-RIG.shin * Math.sin(b), RIG.shin * Math.cos(b));
      span(l.upper, hx, hy, hx + kx, hy + ky, RIG.thigh);
      span(l.lower, hx + kx, hy + ky, hx + kx + ax, hy + ky + ay, RIG.shin);
      l.end.setPosition(hx + kx + ax, hy + ky + ay);
      l.end.rotation = p.foot * fx;
      l.end.scaleX = 0.45 + 0.55 * Math.min(1, Math.abs(heading.x) + 0.2);
    });
    const chestX = sway * 0.6 + leanX,
      chestY = pose.bodyY + lift;
    arms.forEach((a, i) => {
      const p = pose.arms[i];
      const sx = RIG.shoulderX[i] * (0.62 + 0.38 * lateral) + chestX,
        sy = RIG.shoulderY + chestY;
      const [ex, ey] = project(
        -RIG.upperArm * Math.sin(p.shoulder),
        RIG.upperArm * Math.cos(p.shoulder),
      );
      const b = p.shoulder + p.elbow;
      const [wx, wy] = project(
        -RIG.forearm * Math.sin(b),
        RIG.forearm * Math.cos(b),
      );
      // Arms rest slightly outward from the body whatever the view.
      const out = (i === 0 ? -1 : 1) * 0.9 * lateral;
      span(a.upper, sx, sy, sx + ex + out, sy + ey, RIG.upperArm);
      span(
        a.lower,
        sx + ex + out,
        sy + ey,
        sx + ex + wx + out * 1.6,
        sy + ey + wy,
        RIG.forearm,
      );
      a.end.setPosition(sx + ex + wx + out * 1.6, sy + ey + wy);
      a.end.rotation = a.lower.rotation;
    });
    for (const g of [torsoFront, torsoBack]) g.setPosition(chestX, chestY);
    // The head lags the chest a little, which reads as weight.
    for (const h of [headFront, headBack])
      h.setPosition(HEAD_X + chestX * 1.1, -99 + chestY - pose.bodyY * 0.15);
    // A quick narrow-then-widen when turning reads as a body rotation rather than a pop.
    root.scaleX = facing * (0.55 + 0.45 * turn);
  };
  apply(false);

  return {
    root,
    step(dt, dx, dy, reducedMotion) {
      const distance = Math.hypot(dx, dy);
      const moving = distance > 0.05;
      if (moving) {
        const k = Math.min(1, dt * 12);
        heading.x += (dx / distance - heading.x) * k;
        heading.y += (dy / distance - heading.y) * k;
        heading.normalize();
        const nextFacing =
          Math.abs(heading.x) > 0.2 ? Math.sign(heading.x) : facing;
        // Hysteresis keeps diagonal walking from flickering between views.
        const nextBack = back ? heading.y < -0.25 : heading.y < -0.5;
        const nextSide = Math.abs(heading.x) > 0.7;
        if (nextFacing !== facing || nextBack !== back) turn = 0;
        if (nextBack !== back || nextSide !== side) order(nextBack, nextSide);
        facing = nextFacing;
        back = nextBack;
        side = nextSide;
      }
      turn = Math.min(1, turn + dt * (reducedMotion ? 100 : 9));
      amount +=
        ((moving ? 1 : 0) - amount) * Math.min(1, dt * (moving ? 9 : 6));
      if (amount < 0.01 && !moving) amount = 0;
      if (moving) {
        phase = advancePhase(phase, distance);
        // A heel strikes at phase π/2 and 3π/2 of every cycle; sound each one.
        travel += distance;
        const strikes = Math.floor((travel / RIG.cycle) * 2 - 0.5);
        if (strikes > steps && amount > 0.4) gameAudio.footstep();
        steps = Math.max(steps, strikes);
      } else if (amount === 0) {
        phase = 0;
        travel = 0;
        steps = -1;
      }
      breath += dt * 2.2;
      apply(reducedMotion);
    },
  };
}
