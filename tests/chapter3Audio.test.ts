import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  DRILL_TEXT,
  HOME_HINTS,
  HOME_TEXT,
} from "../src/game/audio/chapter3Lines.ts";
import {
  CHAPTER3_LINES,
  VOICE_LINES,
  clipPath,
  voiceLine,
} from "../src/game/audio/voiceLines.ts";
import { HOME_ITEMS, HOME_SAFETY, HomeFlow } from "../src/game/homeFlow.ts";

const squash = (s: string) => s.replace(/\s+/g, " ");
const panel = squash(readFileSync("src/components/HomePanel.tsx", "utf8"));
const story = readFileSync("src/game/story.ts", "utf8");

test("panel paragraphs and hints used for chapter 3 still exist in the game", () => {
  for (const text of [HOME_TEXT.intro, HOME_TEXT.ready, HOME_TEXT.call112])
    assert.ok(panel.includes(text), `panel text drifted: ${text}`);
  for (const text of [
    HOME_TEXT.riskQuestion,
    HOME_TEXT.safeQuestion,
    HOME_TEXT.quake,
  ])
    assert.ok(panel.includes(`"${text}"`), `panel heading drifted: ${text}`);
  for (const hint of HOME_HINTS) assert.ok(story.includes(`"${hint}"`), hint);
  assert.ok(voiceLine(HOME_SAFETY));
});

function walk(flow: HomeFlow, seen: string[]) {
  const note = () => flow.feedback && seen.push(flow.feedback);
  flow.intro();
  for (const o of HOME_ITEMS) {
    flow.open(o.id);
    if (o.risk) {
      flow.answer(false);
      note();
    }
    flow.answer(true);
    note();
    flow.fix();
    note();
    flow.close();
  }
  flow.open("homeTable");
  flow.start();
  for (const d of ["window", "stairs", "lift", "protect"] as const) {
    flow.decide(d);
    note();
  }
  flow.tick(6);
  note();
  flow.decide("return");
  note();
  flow.decide("evacuate");
  note();
  flow.exit();
  flow.gather();
  note();
}

test("every feedback the home drill can show has a voice line", () => {
  const seen: string[] = [];
  walk(new HomeFlow(), seen);
  assert.ok(seen.length >= 20);
  for (const text of seen) assert.ok(voiceLine(text), `no voice: ${text}`);
  for (const text of Object.values(DRILL_TEXT))
    assert.ok(seen.includes(text), text);
  for (const o of HOME_ITEMS) assert.ok(voiceLine(o.detail), o.detail);
});

test("chapter 3 ids are unique, live in ch3 and reuse earlier clips for shared texts", () => {
  assert.equal(new Set(VOICE_LINES.map((l) => l.id)).size, VOICE_LINES.length);
  assert.equal(voiceLine(HOME_TEXT.safeQuestion)?.id, "c2-q-safe");
  for (const l of CHAPTER3_LINES) {
    assert.match(clipPath(l), /^\/assets\/audio\/ch3\/c3-[a-z0-9-]+\.mp3$/);
    assert.doesNotMatch(l.speak, /^(AFİ|Canlandırma):|112|\//);
  }
});
