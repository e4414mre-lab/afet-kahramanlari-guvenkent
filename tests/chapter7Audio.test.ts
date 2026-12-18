import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  AVALANCHE_GENERAL_HINTS,
  AVALANCHE_TEXT,
} from "../src/game/audio/chapter7Lines.ts";
import {
  CHAPTER7_LINES,
  VOICE_LINES,
  clipPath,
  voiceLine,
} from "../src/game/audio/voiceLines.ts";
import { AvalancheFlow } from "../src/game/avalancheFlow.ts";
import {
  AVALANCHE_INTRO,
  AVALANCHE_MEASURES,
  AVALANCHE_RISKS,
  AVALANCHE_SAFETY,
} from "../src/data/avalanche.ts";

const squash = (s: string) => s.replace(/\s+/g, " ");
const panel = squash(readFileSync("src/components/AvalanchePanel.tsx", "utf8"));
const flow = readFileSync("src/game/avalancheFlow.ts", "utf8");

test("avalanche panel texts used for chapter 7 still exist", () => {
  for (const t of [
    AVALANCHE_TEXT.preparedness,
    AVALANCHE_TEXT.conditions,
    AVALANCHE_TEXT.compare,
    AVALANCHE_TEXT.closing,
  ])
    assert.ok(panel.includes(t), `panel text drifted: ${t}`);
  for (const t of [AVALANCHE_TEXT.gate, ...AVALANCHE_GENERAL_HINTS])
    assert.ok(flow.includes(`"${t}"`), `flow text drifted: ${t}`);
});

test("every text the Karlıtepe flow can show has a voice line", () => {
  const f = new AvalancheFlow();
  const seen: string[] = [];
  const note = () => f.feedback && seen.push(f.feedback);
  f.enter();
  f.open("zeynep");
  f.meet();
  f.open("preparedness");
  note();
  for (const r of AVALANCHE_RISKS) {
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
  f.toggle("monitoring");
  note();
  f.close();
  for (let i = 0; i < 3; i++) seen.push(f.hint());
  assert.ok(seen.length > 20);
  for (const t of [
    ...seen,
    AVALANCHE_INTRO.zeynep,
    AVALANCHE_INTRO.afi,
    AVALANCHE_SAFETY,
  ])
    assert.ok(voiceLine(t), `no voice: ${t}`);
  for (const r of AVALANCHE_RISKS)
    assert.ok(voiceLine(r.detail) && voiceLine(r.why));
  for (const m of AVALANCHE_MEASURES) assert.ok(voiceLine(m.result));
});

test("chapter 7 ids are unique, Zeynep speaks her lines, numbers are spoken", () => {
  assert.equal(new Set(VOICE_LINES.map((l) => l.id)).size, VOICE_LINES.length);
  assert.equal(voiceLine(AVALANCHE_INTRO.zeynep)?.speaker, "zeynep");
  assert.equal(voiceLine(AVALANCHE_TEXT.closing)?.speaker, "zeynep");
  for (const l of CHAPTER7_LINES) {
    assert.match(clipPath(l), /^\/assets\/audio\/ch7\/c7-[a-z0-9-]+\.mp3$/);
    assert.doesNotMatch(l.speak, /^(AFİ|Zeynep):|40 sn| \/ /);
  }
});
