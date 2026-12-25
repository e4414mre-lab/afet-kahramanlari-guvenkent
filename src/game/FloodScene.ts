import Phaser from "phaser";
import { AdventureScene } from "./AdventureScene";
import type { GameSession, InteractionId } from "./story";
import {
  FLOOD_RISKS,
  FLOOD_INTRO,
  RAIN_SCENARIO,
  FLOOD_SAFETY,
  simulationFrame,
} from "../data/flood";
import {
  FLOOD_WORLD,
  FLOOD_WALK,
  FLOOD_OBSTACLES,
  FLOOD_HOTSPOTS,
} from "./floodLayout";
// Water surface of the stream in the background picture, from the top of the
// view down past the bridge.
const RIVER = [
  { x: 1690, y: 120 },
  { x: 1805, y: 130 },
  { x: 1835, y: 450 },
  { x: 1812, y: 700 },
  { x: 1800, y: 900 },
  { x: 1865, y: 1280 },
  { x: 1545, y: 1280 },
  { x: 1558, y: 950 },
  { x: 1612, y: 700 },
  { x: 1638, y: 450 },
];
export class FloodScene extends AdventureScene {
  private water!: Phaser.GameObjects.Graphics;
  private rain!: Phaser.GameObjects.Graphics;
  private puddle!: Phaser.GameObjects.Ellipse;
  private resident?: Phaser.GameObjects.Image;
  private flags: Phaser.GameObjects.Text[] = [];
  private visualTime = 0;
  private flow: Phaser.GameObjects.TileSprite[] = [];
  private wasLocked = false;
  private narrationKey = "";
  private phaseBefore = "";
  private preparedSign?: Phaser.GameObjects.Image;
  constructor(session: GameSession) {
    super("Flood", session, {
      world: FLOOD_WORLD,
      walk: FLOOD_WALK,
      spawn: { x: 780, y: 1000 },
      hotspots: FLOOD_HOTSPOTS,
      obstacles: FLOOD_OBSTACLES,
      pathfinding: true,
      cycleNearby: true,
      hideIdleHalos: true,
      followOffsetY: 0,
    });
  }
  protected preloadWorld() {
    for (const a of [
      "area",
      "bridge-level",
      "store",
      "drain",
      "hasan",
      "notice",
      "residents",
    ])
      this.asset("flood-" + a, `/assets/flood/${a}.png`);
  }
  private prop(key: string, x: number, y: number, width: number) {
    if (!this.textures.exists(key)) return;
    const frame = this.textures.getFrame(key);
    return this.picture(
      key,
      x,
      y,
      width,
      (width * frame.realHeight) / frame.realWidth,
    );
  }
  protected drawWorld() {
    this.picture("flood-area", 960, 1280, 1920, 1280)?.setDepth(0);
    this.water = this.add.graphics().setDepth(1);
    this.makeRiverFlow();
    this.rain = this.add.graphics().setDepth(2500);
    this.puddle = this.add
      .ellipse(1250, 960, 130, 28, 0x609aab, 0.3)
      .setDepth(1)
      .setVisible(false);
    this.flags = [];
    FLOOD_RISKS.forEach((r) => {
      const image = this.prop("flood-" + r.asset, r.x, r.y, r.width);
      if (image) this.props.set(r.id, image);
    });
    const hasan = this.prop("flood-hasan", 720, 750, 74);
    if (hasan) this.props.set("hasan", hasan);
    this.resident = this.prop("flood-residents", 850, 620, 95);
    this.prop("flood-notice", 650, 585, 135);
    this.preparedSign = this.prop("flood-notice", 540, 510, 70)?.setVisible(
      false,
    );
    this.add
      .zone(1740, 700, 360, 1100)
      .setDepth(2900)
      .setInteractive()
      .on(
        "pointerdown",
        (
          _p: unknown,
          _x: unknown,
          _y: unknown,
          e: Phaser.Types.Input.EventData,
        ) => {
          e.stopPropagation();
          if (!this.session.flood.locked) this.session.say([FLOOD_SAFETY]);
        },
      );
    for (const r of FLOOD_RISKS) {
      const image = this.props.get(r.id),
        h = this.definition.hotspots.find((h) => h.id === r.id)!;
      if (image)
        h.hit = {
          x: r.x,
          y: r.y - image.displayHeight / 2,
          width: r.width,
          height: image.displayHeight,
        };
    }
    this.add
      .text(780, 1120, "MEYDAN ↑", {
        fontFamily: "Arial",
        fontSize: "13px",
        color: "#fffbe8",
        backgroundColor: "#416d60",
        padding: { x: 6, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(1200);
    this.flags.push(
      this.add
        .text(1520, 825, "KAPALI", {
          fontFamily: "Arial",
          fontSize: "12px",
          color: "#fff8e1",
          backgroundColor: "#786242",
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(1100),
    );
    this.flags.push(
      this.add
        .text(1350, 710, "SU SEVİYESİ ↑", {
          fontFamily: "Arial",
          fontSize: "12px",
          color: "#fffbe8",
          backgroundColor: "#526f78",
          padding: { x: 5, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(1100)
        .setVisible(false),
    );
  }
  /** Streaks of light that drift down the stream so the water reads as flowing. */
  private makeRiverFlow() {
    if (!this.textures.exists("flood-flow")) {
      const W = 256,
        H = 512,
        tex = this.textures.createCanvas("flood-flow", W, H)!,
        ctx = tex.getContext();
      let seed = 7;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      ctx.lineCap = "round";
      // Small bright ripples, wider than tall, like light on moving water.
      for (let i = 0; i < 300; i++) {
        const x = rnd() * W,
          y = rnd() * H,
          rw = 5 + rnd() * 17,
          rh = 1.5 + rnd() * 3.5,
          tilt = (rnd() - 0.5) * 0.5,
          a = 0.1 + rnd() * 0.45;
        ctx.strokeStyle = `rgba(${rnd() < 0.35 ? "255,255,255" : "200,244,246"},${a})`;
        ctx.lineWidth = 1 + rnd() * 1.8;
        // Drawn at three heights so the texture repeats without a seam.
        for (const dy of [-H, 0, H]) {
          ctx.beginPath();
          ctx.ellipse(x, y + dy, rw, rh, tilt, Math.PI * 1.05, Math.PI * 1.95);
          ctx.stroke();
        }
      }
      // A few faint streaks along the current.
      for (let i = 0; i < 40; i++) {
        const x = rnd() * W,
          y = rnd() * H,
          len = 10 + rnd() * 22;
        ctx.strokeStyle = `rgba(230,250,250,${0.08 + rnd() * 0.18})`;
        ctx.lineWidth = 1 + rnd();
        for (const dy of [-H, 0, H]) {
          ctx.beginPath();
          ctx.moveTo(x, y + dy);
          ctx.lineTo(x - len * 0.12, y + dy + len);
          ctx.stroke();
        }
      }
      tex.refresh();
    }
    const shape = this.make.graphics({}, false);
    shape.fillStyle(0xffffff).fillPoints(RIVER, true);
    const mask = shape.createGeometryMask();
    const left = Math.min(...RIVER.map((p) => p.x)),
      right = Math.max(...RIVER.map((p) => p.x)),
      top = Math.min(...RIVER.map((p) => p.y)),
      bottom = Math.max(...RIVER.map((p) => p.y));
    this.flow = [
      { scale: 1, alpha: 0.6 },
      { scale: 1.6, alpha: 0.32 },
    ].map(({ scale, alpha }) =>
      this.add
        .tileSprite(
          (left + right) / 2,
          (top + bottom) / 2,
          right - left,
          bottom - top,
          "flood-flow",
        )
        .setTileScale(scale, scale)
        .setAlpha(alpha)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(1.2)
        .setMask(mask),
    );
  }
  create() {
    this.session.flood.enter();
    super.create();
    this.visualTime = 0;
    this.wasLocked = false;
    this.narrationKey = "";
    this.phaseBefore = "";
    // Native controls own their taps before Phaser's global touch handler.
    const stage = this.game.canvas.parentElement?.parentElement;
    const stop = (e: TouchEvent) => {
      if (e.target instanceof Element && e.target.closest("button"))
        e.stopPropagation();
    };
    stage?.addEventListener("touchstart", stop);
    this.events.once("shutdown", () => {
      stage?.removeEventListener("touchstart", stop);
      this.stopVoice();
    });
  }
  private stopVoice() {
    if (this.narrationKey && "speechSynthesis" in window)
      window.speechSynthesis.cancel();
    this.narrationKey = "";
  }
  configure() {
    super.configure();
    if (!this.session.settings.voice || this.session.paused) this.stopVoice();
  }
  private speak() {
    const f = this.session.flood;
    const key = f.openId === "hasan" ? FLOOD_INTRO.speech : f.feedback;
    if (
      !this.session.settings.voice ||
      !key ||
      key === this.narrationKey ||
      !("speechSynthesis" in window)
    )
      return;
    this.stopVoice();
    this.narrationKey = key;
    // Optional browser Turkish TTS; mandatory directions always remain written.
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find((v) => v.lang.toLowerCase().startsWith("tr"));
    if (!voice) return;
    const speech = new SpeechSynthesisUtterance(key);
    speech.lang = "tr-TR";
    speech.voice = voice;
    speech.rate = 0.9;
    speech.volume = 0.55;
    window.speechSynthesis.speak(speech);
  }
  protected activate(id: InteractionId) {
    const f = this.session.flood;
    if (f.locked) return;
    if (id === "floodExit") {
      this.switchTo("CitySquare");
      return;
    }
    if (id === "hasan") f.open("hasan");
    else if (id === "floodPreparedness") f.open("preparedness");
    else if (FLOOD_RISKS.some((r) => r.id === id))
      f.open(id as (typeof FLOOD_RISKS)[number]["id"]);
    this.session.notify();
  }
  protected updateWorld() {
    const f = this.session.flood,
      after =
        f.phase === "afterSimulation" ||
        f.phase === "compare" ||
        f.phase === "completed";
    const active =
      f.simulation || f.phase === "compare" || f.phase === "completed";
    if (f.phase !== this.phaseBefore) {
      this.phaseBefore = f.phase;
      const early = after && f.measures.includes("warning");
      if (this.resident && (f.simulation || !active))
        this.resident.setPosition(early ? 620 : 850, early ? 540 : 620);
    }
    this.preparedSign?.setVisible(after && f.measures.includes("planning"));
    const frame = simulationFrame(
      after ? "after" : "before",
      f.elapsed,
      f.measures,
    );
    const level = active ? frame.riverLevel : 0.2;
    const mobile = this.scale.width < 600;
    this.cameras.main.setZoom(
      mobile
        ? active
          ? 0.8
          : 0.55
        : Math.max(0.8, this.scale.width / 1920, this.scale.height / 1280),
    );
    if (f.locked) {
      const risk = FLOOD_RISKS.find((r) => r.id === f.openId);
      this.cameras.main.stopFollow();
      const x = risk
        ? (risk.x + risk.approach.x) / 2
        : active
          ? mobile
            ? 1510
            : 1330
          : 720;
      this.cameras.main.centerOn(
        x,
        risk ? risk.y + 35 : active ? (mobile ? 1100 : 730) : 650,
      );
    } else this.cameras.main.setFollowOffset(mobile ? -220 : 0, 0);
    this.water.clear();
    // A separate clipped river surface follows the right-hand stream, never the plaza.
    if (active) {
      this.water.fillStyle(0x6f9fab, 0.16 + level * 0.12);
      this.water.fillEllipse(1400, 705, 180 + level * 90, 28 + level * 30);
    }
    this.water.fillStyle(0x6aa9b6, active ? 0.12 + level * 0.16 : 0.07);
    this.water.fillPoints(
      [
        { x: 1655, y: 130 },
        { x: 1795, y: 170 },
        { x: 1830, y: 530 },
        { x: 1770, y: 900 },
        { x: 1860, y: 1280 },
        { x: 1500, y: 1280 },
        { x: 1500, y: 1000 },
        { x: 1570, y: 670 },
        { x: 1620, y: 340 },
      ],
      true,
    );
    // The stream flows towards the viewer; faster and brighter as it rises.
    const t = this.session.settings.reducedMotion ? 0 : this.visualTime,
      speed = active ? 110 + level * 160 : 75;
    this.flow.forEach((layer, i) => {
      layer.tilePositionY = (-t * speed) / (i ? 1.6 : 1);
      layer.tilePositionX = Math.sin(t * 0.7 + i) * 6 + t * (i ? 3 : 6);
      layer.setAlpha((i ? 0.32 : 0.6) + (active ? level * 0.2 : 0));
    });
    this.puddle
      .setVisible(active)
      .setScale(0.7 + frame.localAccumulation * 0.8);
    this.flags[1]?.setVisible(active);
    this.rain.clear();
    if (active) {
      this.rain.lineStyle(
        1,
        0x87a2b4,
        this.session.settings.reducedMotion ? 0.18 : 0.35,
      );
      for (
        let i = 0;
        i < (this.session.settings.reducedMotion ? 12 : 40);
        i++
      ) {
        const x = 500 + ((i * 173 + RAIN_SCENARIO.seed) % 1250),
          y =
            360 +
            ((i * 89 +
              (this.session.settings.reducedMotion ? 0 : f.elapsed * 180)) %
              680);
        this.rain.lineBetween(x, y, x - 5, y + 14);
      }
    }
    if (this.resident) {
      const early = after && f.measures.includes("warning");
      const safe = active && (early || f.elapsed >= 32);
      const target = safe ? { x: 620, y: 540 } : { x: 850, y: 620 };
      if (this.session.settings.reducedMotion)
        this.resident.setPosition(target.x, target.y);
      else {
        this.resident.x += (target.x - this.resident.x) * 0.035;
        this.resident.y += (target.y - this.resident.y) * 0.035;
      }
      this.resident.setDepth(this.resident.y);
    }
    // Residents remain on raised ground; no approach into risk areas.
    this.water.fillStyle(0x71915b, 0.55);
    for (let i = 0; i < 5; i++)
      this.water.fillEllipse(
        520 + i * 12,
        310 +
          (this.session.settings.reducedMotion
            ? 0
            : Math.sin(this.visualTime + i) * 2),
        4,
        2,
      );
    // Narration comes from gameAudio now (recorded voices, browser voice as fallback).
  }
  update(time: number, delta: number) {
    const f = this.session.flood;
    if (f.travel) {
      f.travel = null;
      this.switchTo("CitySquare");
      return;
    }
    if (this.session.paused || this.session.transitioning) return;
    if (f.locked !== this.wasLocked) {
      this.configure();
      this.wasLocked = f.locked;
      if (!f.locked)
        this.cameras.main.startFollow(
          this.child,
          true,
          this.session.settings.reducedMotion ? 1 : 0.09,
          this.session.settings.reducedMotion ? 1 : 0.09,
        );
    }
    this.visualTime += Math.min(delta, 50) / 1000;
    f.tick(Math.min(delta, 50) / 1000);
    if (f.locked) {
      this.updateWorld();
      this.session.nearby = null;
      this.session.notify();
      return;
    }
    super.update(time, delta);
  }
  protected objectiveId(): InteractionId | undefined {
    const f = this.session.flood;
    if (f.phase === "notStarted" || f.phase === "meetHasan") return "hasan";
    if (f.phase === "investigate3") {
      // Lead to the nearest place still to be looked at.
      const open = FLOOD_RISKS.filter((r) => f.risks[r.id] !== "reviewed");
      open.sort(
        (a, b) =>
          Math.hypot(a.approach.x - this.child.x, a.approach.y - this.child.y) -
          Math.hypot(b.approach.x - this.child.x, b.approach.y - this.child.y),
      );
      return open[0]?.id;
    }
    if (f.phase === "choosePreparedness") return "floodPreparedness";
    if (f.phase === "completed") return "floodExit";
    return undefined;
  }
  protected objectiveBusy() {
    return this.session.flood.locked;
  }
  diagnostics() {
    return {
      ...super.diagnostics(),
      floodLocked: this.session.flood.locked,
      floodRiverAccessible: false,
      waterAnimation: !this.session.settings.reducedMotion,
      voiceAvailable:
        "speechSynthesis" in window &&
        window.speechSynthesis.getVoices().some((v) => v.lang.startsWith("tr")),
      floodRainStrokes: this.session.settings.reducedMotion ? 12 : 40,
    };
  }
}
