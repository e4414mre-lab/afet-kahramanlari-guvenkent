import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  FLOOD_GENERAL_HINTS,
  FLOOD_TEXT,
} from "../src/game/audio/chapter4Lines.ts";
import {
  CHAPTER4_LINES,
  VOICE_LINES,
  clipPath,
  voiceLine,
} from "../src/game/audio/voiceLines.ts";
import { FloodFlow } from "../src/game/floodFlow.ts";
import {
  FLOOD_INTRO,
  FLOOD_RISKS,
  FLOOD_SAFETY,
  PREPAREDNESS,
} from "../src/data/flood.ts";

const squash = (s: string) => s.replace(/\s+/g, " ");
const panel = squash(readFileSync("src/components/FloodPanel.tsx", "utf8"));
const preview = squash(readFileSync("src/components/GamePreview.tsx", "utf8"));
const flow = readFileSync("src/game/floodFlow.ts", "utf8");

test("flood panel and region picker texts used for chapter 4 still exist", () => {
  assert.ok(preview.includes(FLOOD_TEXT.regions));
  for (const t of [
    FLOOD_TEXT.preparedness,
    FLOOD_TEXT.closed,
    FLOOD_TEXT.closing,
  ])
    assert.ok(panel.includes(t), `panel text drifted: ${t}`);
  assert.ok(
    panel.includes("İki deneme: 45 sn yoğun yağış, aynı dere yükselmesi."),
  );
  for (const t of [
    FLOOD_TEXT.toggle,
    FLOOD_TEXT.unsafe,
    ...FLOOD_GENERAL_HINTS,
  ])
    assert.ok(flow.includes(`"${t}"`), `flow text drifted: ${t}`);
});

test("every text the Dere Mahallesi flow can show has a voice line", () => {
  const f = new FloodFlow();
  const seen: string[] = [];
  const note = () => f.feedback && seen.push(f.feedback);
  f.enter();
  f.open("hasan");
  f.meet();
  for (const r of FLOOD_RISKS) {
    f.open(r.id);
    for (let i = 0; i < 4; i++) seen.push(f.hint());
    f.answer(r.choices.find((c) => !c.correct)!.id);
    note();
    f.answer(r.choices.find((c) => c.correct)!.id);
    note();
    f.review();
  }
  f.open("preparedness");
  f.unsafePreparation();
  note();
  f.toggle("warning");
  note();
  f.close();
  for (let i = 0; i < 3; i++) seen.push(f.hint());
  for (const t of [...seen, FLOOD_INTRO.hasan, FLOOD_INTRO.afi, FLOOD_SAFETY])
    assert.ok(voiceLine(t), `no voice: ${t}`);
  for (const r of FLOOD_RISKS) {
    assert.ok(voiceLine(r.detail));
    assert.ok(voiceLine(r.why));
  }
  for (const p of PREPAREDNESS) assert.ok(voiceLine(p.result));
});

test("chapter 4 ids are unique, Hasan Amca speaks his lines, numbers are spoken", () => {
  assert.equal(new Set(VOICE_LINES.map((l) => l.id)).size, VOICE_LINES.length);
  assert.equal(voiceLine(FLOOD_INTRO.hasan)?.speaker, "hasan");
  assert.equal(voiceLine(FLOOD_TEXT.closing)?.speaker, "hasan");
  for (const l of CHAPTER4_LINES) {
    assert.match(clipPath(l), /^\/assets\/audio\/ch4\/c4-[a-z0-9-]+\.mp3$/);
    assert.doesNotMatch(l.speak, /^(AFİ|Hasan Amca):|[“”]|45 sn/);
  }
});
