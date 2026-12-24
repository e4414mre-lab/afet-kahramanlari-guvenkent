import Phaser from "phaser";
import { RIG } from "./walkPose";
import { gameAudio } from "./audio/gameAudio";
import { CAGRI_WALK, type WalkView } from "./cagriWalkFrames";

/**
 * Çağrı walks with painted frame-by-frame cycles (side, front and back; left is the
 * mirrored side view), drawn in the same storybook style as cagri-concept.png.
 * The sheets load on first use; until then the still concept picture stands in.
 */
const KEY: Record<WalkView, string> = {
  side: "cagri-walk-side",
  front: "cagri-walk-front",
  back: "cagri-walk-back",
};
/** On-screen height of the figure, matching the old still picture. */
const HEIGHT = 99;

export interface CagriRig {
  root: Phaser.GameObjects.Container;
  /** dx/dy: world movement this frame. */
  step(dt: number, dx: number, dy: number, reducedMotion: boolean): void;
}

const loaded = (scene: Phaser.Scene) =>
  (Object.keys(KEY) as WalkView[]).every((v) => scene.textures.exists(KEY[v]));

function loadSheets(scene: Phaser.Scene, done: () => void) {
  if (loaded(scene)) return done();
  for (const view of Object.keys(KEY) as WalkView[])
    if (!scene.textures.exists(KEY[view]))
      scene.load.spritesheet(KEY[view], CAGRI_WALK[view].path, {
        frameWidth: CAGRI_WALK[view].frameWidth,
        frameHeight: CAGRI_WALK[view].frameHeight,
      });
  scene.load.once(Phaser.Loader.Events.COMPLETE, () => {
    if (loaded(scene)) done();
  });
  if (!scene.load.isLoading()) scene.load.start();
}

export function createCagriRig(scene: Phaser.Scene): CagriRig | undefined {
  const root = scene.add.container(0, 0);
  // Stand-in until the walk sheets arrive (or if they fail to load).
  let still: Phaser.GameObjects.Image | undefined;
  if (scene.textures.exists("cagri")) {
    still = scene.add.image(0, 1, "cagri").setOrigin(0.5, 1);
    still.setDisplaySize(66, 99);
    root.add(still);
  }
  let sprite: Phaser.GameObjects.Sprite | undefined;
  let view: WalkView = "front",
    facing = 1,
    phase = 0,
    amount = 0,
    breath = 0,
    turn = 1,
    travel = 0,
    steps = -1;
  const heading = new Phaser.Math.Vector2(0, 1);

  const frameFor = () => {
    const sheet = CAGRI_WALK[view];
    if (amount < 0.35) return sheet.idle;
    const n = sheet.frames;
    return Math.floor((phase / (Math.PI * 2)) * n + 1e-6) % n;
  };
  const apply = (reducedMotion: boolean) => {
    if (!sprite) return;
    const sheet = CAGRI_WALK[view];
    sprite.setTexture(KEY[view], frameFor());
    const scale = HEIGHT / sheet.frameHeight;
    // Standing still breathes a little; a quick narrow-then-widen sells a turn.
    const lift = reducedMotion || amount > 0.35 ? 0 : Math.sin(breath) * 0.006;
    const flip = view === "side" ? facing : 1;
    sprite.setScale(scale * flip * (0.6 + 0.4 * turn), scale * (1 + lift));
  };

  loadSheets(scene, () => {
    if (!root.scene) return;
    sprite = scene.add.sprite(0, 1, KEY.front, CAGRI_WALK.front.idle);
    sprite.setOrigin(0.5, 1);
    still?.destroy();
    still = undefined;
    root.add(sprite);
    apply(false);
  });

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
        // Hysteresis keeps diagonal walking from flickering between views.
        const side =
          view === "side"
            ? Math.abs(heading.x) > 0.55
            : Math.abs(heading.x) > 0.75;
        const next: WalkView = side ? "side" : heading.y < 0 ? "back" : "front";
        const nextFacing =
          Math.abs(heading.x) > 0.2 ? Math.sign(heading.x) : facing;
        if (next !== view || (next === "side" && nextFacing !== facing))
          turn = 0;
        view = next;
        facing = nextFacing;
      }
      turn = Math.min(1, turn + dt * (reducedMotion ? 100 : 10));
      amount +=
        ((moving ? 1 : 0) - amount) * Math.min(1, dt * (moving ? 12 : 8));
      if (amount < 0.01 && !moving) amount = 0;
      if (moving) {
        // One full cycle (two steps) per RIG.cycle world pixels keeps feet planted.
        phase = (phase + (distance / RIG.cycle) * Math.PI * 2) % (Math.PI * 2);
        travel += distance;
        const strikes = Math.floor((travel / RIG.cycle) * 2);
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
