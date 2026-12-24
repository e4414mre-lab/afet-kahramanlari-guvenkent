import { HOME_ITEMS, type HomeId, type HomeFlow } from "./homeFlow.ts";
import type { Hotspot, Obstacle } from "./townHallData.ts";
export const HOME_WORLD = { width: 1920, height: 1280 };
// The walkable floor reaches the back cabinet so the student can stand right in
// front of the things on and above it.
export const HOME_WALK = { left: 300, right: 1620, top: 430, bottom: 1100 };
export function homePlacement(id: HomeId, home: HomeFlow) {
  const o = HOME_ITEMS.find((o) => o.id === id)!;
  const p = { x: o.x, y: o.y, width: o.width, approach: { ...o.approach } };
  if (home.findings[id] === "fixed") {
    if (id === "homeSofa")
      return { ...p, x: 570, y: 800, approach: { x: 800, y: 820 } };
    if (id === "homeDecor")
      return { ...p, x: 615, y: 445, width: 145, approach: { x: 615, y: 505 } };
    if (id === "homeHeavy")
      return { ...p, x: 830, y: 440, approach: { x: 830, y: 500 } };
  }
  return p;
}
export function homeObstacles(home: HomeFlow): readonly Obstacle[] {
  return [
    // Slanted left wall and the tall bookshelf.
    { left: 299, right: 350, top: 429, bottom: 600 },
    { left: 350, right: 505, top: 429, bottom: 545 },
    // Sofa against the back wall under the frame, and the corner beside it.
    { left: 1370, right: 1621, top: 429, bottom: 495 },
    { left: 950, right: 1170, top: 775, bottom: 845 },
    { left: 299, right: 800, top: 915, bottom: 1101 },
    { left: 1160, right: 1621, top: 915, bottom: 1101 },
    ...(home.findings.homeSofa === "fixed"
      ? [{ left: 440, right: 700, top: 750, bottom: 815 }]
      : [{ left: 440, right: 700, top: 800, bottom: 865 }]),
  ];
}
export function homeHotspots(home: HomeFlow): Hotspot[] {
  return [
    ...HOME_ITEMS.map((o) => {
      const p = homePlacement(o.id, home);
      return {
        id: o.id,
        name: o.name,
        x: p.approach.x,
        y: p.approach.y,
        radius: 80,
        hit: { x: p.x, y: p.y - 65, width: p.width, height: 150 },
      };
    }),
    {
      id: "homeExit",
      name: home.evacuation ? "Buluşma alanına güvenli çıkış" : "Meydana dön",
      x: 1040,
      y: 1080,
      radius: 80,
      hit: { x: 1070, y: 1130, width: 130, height: 150 },
    },
  ];
}
export const HOME_ASSETS = [
  ["home-room", "room"],
  ["home-courtyard", "courtyard"],
  ["home-protect", "protect"],
  ["home-plant-books", "plant-books"],
  ...HOME_ITEMS.map((o) => ["home-" + o.asset, o.asset]),
];
