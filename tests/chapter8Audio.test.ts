import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { DAY3_FEEDBACK, DAY3_TEXT } from "../src/game/audio/chapter8Lines.ts";
import {
  CHAPTER8_LINES,
  VOICE_LINES,
  clipPath,
  voiceLine,
} from "../src/game/audio/voiceLines.ts";
import { Day3Flow } from "../src/game/day3Flow.ts";
import {
  DAY3_SAFETY,
  REGIONS,
  REASONS,
  afiUnfundedFeedback,
} from "../src/data/day3.ts";

const squash = (s: string) => s.replace(/\s+/g, " ");
const panel = squash(readFileSync("src/components/Day3Panel.tsx", "utf8"));
const flow = readFileSync("src/game/day3Flow.ts", "utf8");
const data = readFileSync("src/data/day3.ts", "utf8");

test("day 3 panel texts used for chapter 8 still exist", () => {
  const { residual, ...shown } = DAY3_TEXT;
  for (const t of Object.values(shown))
    assert.ok(panel.includes(t), `panel text drifted: ${t}`);
  assert.ok(data.includes(`"${residual}"`), "residual risk text drifted");
  for (const t of DAY3_FEEDBACK)
    assert.ok(flow.includes(t), `flow text drifted: ${t}`);
});

test("every fixed text the planning flow shows has a voice line", () => {
  const f = new Day3Flow();
  const seen: string[] = [];
  const note = () => f.feedback && seen.push(f.feedback);
  f.enter();
  f.show();
  f.beginConsulting();
  for (const r of REGIONS) f.viewRegion(r.id);
  f.plan();
  f.choose("F1");
  note();
  f.apply();
  note();
  f.explain(REASONS[0]);
  note();
  f.choose("F1");
  note();
  f.choose("F1");
  f.explain(REASONS[1]);
  f.apply();
  f.summary();
  f.replan();
  note();
  assert.ok(seen.length >= 5);
  for (const t of [
    ...seen,
    DAY3_SAFETY,
    ...REGIONS.map((r) => r.note),
    ...REGIONS.map((r) => afiUnfundedFeedback(r.id)),
  ])
    assert.ok(voiceLine(t), `no voice: ${t}`);
});

test("chapter 8: experts read their own notes, ids unique, numbers spoken", () => {
  assert.equal(new Set(VOICE_LINES.map((l) => l.id)).size, VOICE_LINES.length);
  const by = (id: string) => voiceLine(REGIONS.find((r) => r.id === id)!.note);
  assert.equal(by("flood")?.speaker, "hasan");
  assert.equal(by("wildfire")?.speaker, "elif");
  assert.equal(by("landslide")?.speaker, "murat");
  assert.equal(by("avalanche")?.speaker, "zeynep");
  assert.equal(voiceLine(DAY3_TEXT.mayorBriefing)?.speaker, "mayor");
  for (const l of CHAPTER8_LINES) {
    assert.match(clipPath(l), /^\/assets\/audio\/ch8\/c8-[a-z0-9-]+\.mp3$/);
    assert.doesNotMatch(l.speak, /^(AFİ|Belediye Başkanı):|1\.520/);
  }
});
