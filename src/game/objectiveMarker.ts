import Phaser from "phaser";
import type { Hotspot } from "./townHallData";

const GO = 0xf29a3c;
const HERE = 0x37b67f;
const EDGE = 0xfff6e2;

/**
 * Shows where Çağrı should stand for the next task: a pulsing ring on the standing spot with a
 * bouncing arrow over the object. Inside the ring it turns green and says how to interact.
 */
export class ObjectiveMarker {
  private readonly ring: Phaser.GameObjects.Ellipse;
  private readonly edge: Phaser.GameObjects.Ellipse;
  private readonly wave: Phaser.GameObjects.Ellipse;
  private readonly spot: Phaser.GameObjects.Ellipse;
  private readonly arrow: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private time = 0;
  private colour = -1;
  private sized = "";

  constructor(scene: Phaser.Scene) {
    this.wave = scene.add.ellipse(0, 0, 10, 10).setDepth(2.4);
    this.ring = scene.add.ellipse(0, 0, 10, 10).setDepth(2.5);
    this.edge = scene.add.ellipse(0, 0, 10, 10).setDepth(2.55);
    this.spot = scene.add.ellipse(0, 0, 26, 9, EDGE, 0.9).setDepth(2.6);
    this.arrow = scene.add.graphics().setDepth(6000).setScale(1.5);
    this.label = scene.add
      .text(0, 0, "E ya da dokun", {
        fontFamily: "Nunito, Arial, sans-serif",
        fontSize: "17px",
        fontStyle: "bold",
        color: "#ffffff",
        backgroundColor: "#2b8f63",
        padding: { x: 10, y: 6 },
      })
      .setOrigin(0.5, 1)
      .setDepth(6001);
    this.hide();
  }

  private paint(colour: number) {
    if (colour === this.colour) return;
    this.colour = colour;
    this.ring.setFillStyle(colour, 0.38).setStrokeStyle(6, colour, 1);
    this.edge.setFillStyle(colour, 0).setStrokeStyle(2, EDGE, 0.95);
    this.wave.setFillStyle(colour, 0).setStrokeStyle(3, colour, 0.8);
    this.arrow.clear();
    // A chunky down-pointing arrow with a light outline, readable on any background.
    this.arrow
      .fillStyle(colour, 1)
      .lineStyle(3, EDGE, 1)
      .beginPath()
      .moveTo(-9, -34)
      .lineTo(9, -34)
      .lineTo(9, -16)
      .lineTo(20, -16)
      .lineTo(0, 4)
      .lineTo(-20, -16)
      .lineTo(-9, -16)
      .closePath()
      .fillPath()
      .strokePath();
  }

  private hide() {
    for (const o of [
      this.ring,
      this.edge,
      this.wave,
      this.spot,
      this.arrow,
      this.label,
    ])
      o.setVisible(false);
  }

  update(
    dt: number,
    target: Hotspot | undefined,
    player: { x: number; y: number },
    reducedMotion: boolean,
    busy: boolean,
  ) {
    if (!target || busy) {
      this.hide();
      return;
    }
    this.time += dt;
    const inside =
      Math.hypot(player.x - target.x, player.y - target.y) < target.radius;
    this.paint(inside ? HERE : GO);
    if (target.id !== this.sized) {
      // The ring covers the area in which an interaction starts.
      this.sized = target.id;
      const w = target.radius * 1.35;
      const h = target.radius * 0.46;
      this.ring.setSize(w, h);
      this.edge.setSize(w - 14, h - 8);
      this.wave.setSize(w, h);
    }
    const pulse = reducedMotion ? 0 : (Math.sin(this.time * 4) + 1) / 2;
    this.ring
      .setPosition(target.x, target.y)
      .setScale(1 + pulse * 0.06)
      .setVisible(true);
    this.edge
      .setPosition(target.x, target.y)
      .setScale(1 + pulse * 0.06)
      .setVisible(true);
    this.spot.setPosition(target.x, target.y).setVisible(true);
    // An outgoing wave draws the eye to the spot while walking there.
    const k = reducedMotion ? 0 : (this.time * 0.8) % 1;
    this.wave
      .setPosition(target.x, target.y)
      .setScale(1 + k * 0.7)
      .setAlpha(inside || reducedMotion ? 0 : 1 - k)
      .setVisible(true);
    const top = target.hit.y - target.hit.height / 2 - 8;
    const bounce = reducedMotion
      ? 0
      : Math.abs(Math.sin(this.time * 3.2)) * -10;
    this.arrow.setPosition(target.hit.x, top + bounce).setVisible(!inside);
    this.label.setPosition(target.hit.x, top).setVisible(inside);
  }
}
