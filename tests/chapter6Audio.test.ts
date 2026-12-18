import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  LANDSLIDE_GENERAL_HINTS,
  LANDSLIDE_TEXT,
} from "../src/game/audio/chapter6Lines.ts";
import {
  CHAPTER6_LINES,
  VOICE_LINES,
  clipPath,
  voiceLine,
} from "../src/game/audio/voiceLines.ts";
import { LandslideFlow } from "../src/game/landslideFlow.ts";
import {
  LANDSLIDE_INTRO,
  LANDSLIDE_MEASURES,
  LANDSLIDE_RISKS,
  LANDSLIDE_SAFETY,
} from "../src/data/landslide.ts";

const squash = (s: string) => s.replace(/\s+/g, " ");
const panel = squash(readFileSync("src/components/LandslidePanel.tsx", "utf8"));
const flow = readFileSync("src/game/landslideFlow.ts", "utf8");

test("landslide panel texts used for chapter 6 still exist", () => {
  for (const t of [
    LANDSLIDE_TEXT.preparedness,
    LANDSLIDE_TEXT.conditions,
    LANDSLIDE_TEXT.compare,
    LANDSLIDE_TEXT.closing,
  ])
    assert.ok(panel.includes(t), `panel text drifted: ${t}`);
  for (const t of [LANDSLIDE_TEXT.gate, ...LANDSLIDE_GENERAL_HINTS])
    assert.ok(flow.includes(`"${t}"`), `flow text drifted: ${t}`);
});

test("every text the Yamaç flow can show has a voice line", () => {
  const f = new LandslideFlow();
  const seen: string[] = [];
  const note = () => f.feedback && seen.push(f.feedback);
  f.enter();
  f.open("murat");
  f.meet();
  f.open("preparedness");
  note();
  for (const r of LANDSLIDE_RISKS) {
    f.open(r.id);
    for (let i = 0; i < 4; i++) seen.push(f.hint());
    for (const c of r.choices.filter((c) => !c.correct)) {
      f.answer(c.id);
      note();
    }
    f.answer(r.choices.find((c) => c.correct)!.id);
    note();
    f.review();
  }
  f.open("preparedness");
  f.toggle("survey");
  note();
  f.close();
  for (let i = 0; i < 3; i++) seen.push(f.hint());
  assert.ok(seen.length > 20);
  for (const t of [
    ...seen,
    LANDSLIDE_INTRO.murat,
    LANDSLIDE_INTRO.afi,
    LANDSLIDE_SAFETY,
  ])
    assert.ok(voiceLine(t), `no voice: ${t}`);
  for (const r of LANDSLIDE_RISKS)
    assert.ok(voiceLine(r.detail) && voiceLine(r.why));
  for (const m of LANDSLIDE_MEASURES) assert.ok(voiceLine(m.result));
});

test("chapter 6 ids are unique, Murat speaks his lines, numbers are spoken", () => {
  assert.equal(new Set(VOICE_LINES.map((l) => l.id)).size, VOICE_LINES.length);
  assert.equal(voiceLine(LANDSLIDE_INTRO.murat)?.speaker, "murat");
  assert.equal(voiceLine(LANDSLIDE_TEXT.closing)?.speaker, "murat");
  for (const l of CHAPTER6_LINES) {
    assert.match(clipPath(l), /^\/assets\/audio\/ch6\/c6-[a-z0-9-]+\.mp3$/);
    assert.doesNotMatch(l.speak, /^(AFİ|Murat):|40 sn| \/ /);
  }
});
