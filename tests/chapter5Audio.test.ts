import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  FOREST_GENERAL_HINTS,
  FOREST_TEXT,
} from "../src/game/audio/chapter5Lines.ts";
import {
  CHAPTER5_LINES,
  VOICE_LINES,
  clipPath,
  voiceLine,
} from "../src/game/audio/voiceLines.ts";
import { ForestFlow } from "../src/game/forestFlow.ts";
import {
  FOREST_INTRO,
  FOREST_MEASURES,
  FOREST_RISKS,
  FOREST_SAFETY,
  SMOKE_CHOICES,
} from "../src/data/forestFire.ts";

const squash = (s: string) => s.replace(/\s+/g, " ");
const panel = squash(readFileSync("src/components/ForestPanel.tsx", "utf8"));
const flow = readFileSync("src/game/forestFlow.ts", "utf8");

test("forest panel texts used for chapter 5 still exist", () => {
  for (const t of [
    FOREST_TEXT.smoke,
    FOREST_TEXT.smokeNote,
    FOREST_TEXT.preparedness,
    FOREST_TEXT.compare,
    FOREST_TEXT.closing,
  ])
    assert.ok(panel.includes(t), `panel text drifted: ${t}`);
  assert.ok(
    panel.includes("rüzgârı · kuru örtü. Tehlikeli alan kapalı; risk sürer."),
  );
  for (const t of [FOREST_TEXT.smokeHint, ...FOREST_GENERAL_HINTS])
    assert.ok(flow.includes(`"${t}"`), `flow text drifted: ${t}`);
});

test("every text the Çamlık flow can show has a voice line", () => {
  const f = new ForestFlow();
  const seen: string[] = [];
  const note = () => f.feedback && seen.push(f.feedback);
  f.enter();
  f.open("elif");
  f.meet();
  for (const r of FOREST_RISKS) {
    f.open(r.id);
    for (let i = 0; i < 4; i++) seen.push(f.hint());
    f.answer(r.choices.find((c) => !c.correct)!.id);
    note();
    f.answer(r.choices.find((c) => c.correct)!.id);
    note();
    f.review();
  }
  seen.push(f.hint());
  for (const c of SMOKE_CHOICES.filter((c) => !c.correct)) {
    f.answerSmoke(c.id);
    note();
  }
  f.answerSmoke("safe");
  note();
  f.finishSmoke();
  f.open("preparedness");
  f.toggle("routes");
  note();
  f.close();
  for (let i = 0; i < 3; i++) seen.push(f.hint());
  for (const t of [...seen, FOREST_INTRO.elif, FOREST_INTRO.afi, FOREST_SAFETY])
    assert.ok(voiceLine(t), `no voice: ${t}`);
  for (const r of FOREST_RISKS)
    assert.ok(voiceLine(r.detail) && voiceLine(r.why));
  for (const m of FOREST_MEASURES) assert.ok(voiceLine(m.result));
  assert.ok(voiceLine(FOREST_TEXT.weather));
});

test("chapter 5 ids are unique, Elif speaks her lines, numbers and 112 are spoken", () => {
  assert.equal(new Set(VOICE_LINES.map((l) => l.id)).size, VOICE_LINES.length);
  assert.equal(voiceLine(FOREST_INTRO.elif)?.speaker, "elif");
  assert.equal(voiceLine(FOREST_TEXT.closing)?.speaker, "elif");
  for (const l of CHAPTER5_LINES) {
    assert.match(clipPath(l), /^\/assets\/audio\/ch5\/c5-[a-z0-9-]+\.mp3$/);
    assert.doesNotMatch(l.speak, /^(AFİ|Elif):|112|40 sn|°C|km\/sa/);
  }
});
