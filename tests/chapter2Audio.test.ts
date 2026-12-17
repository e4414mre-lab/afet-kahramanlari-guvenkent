import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  ASSIGN_TEXT,
  CHAPTER2_LINES,
  QUESTIONS,
  VERIFIED_TEXT,
} from "../src/game/audio/chapter2Lines.ts";
import {
  VOICE_LINES,
  clipPath,
  voiceLine,
} from "../src/game/audio/voiceLines.ts";
import { RISKS, SAFE_OBJECTS } from "../src/game/classroomData.ts";
import { RiskHunt } from "../src/game/riskHunt.ts";

const source = [
  "src/game/story.ts",
  "src/components/InspectionPanel.tsx",
  "src/game/riskHunt.ts",
]
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");

test("story, panel and hunt texts used by chapter 2 still exist in the game", () => {
  for (const l of CHAPTER2_LINES.filter((l) =>
    /intro|guided|summary|all-done/.test(l.id),
  ))
    assert.ok(
      source.includes(`"${l.text}"`) || source.includes(l.text.slice(5)),
      l.id,
    );
  for (const text of [VERIFIED_TEXT, ASSIGN_TEXT, ...Object.values(QUESTIONS)])
    assert.ok(source.includes(text), `panel text drifted: ${text}`);
});

test("every classroom text a student can see is voiced, choice buttons excepted", () => {
  for (const r of RISKS) {
    for (const t of [
      r.detail,
      r.reason,
      r.adultFix,
      ...r.hints.map((h) => `AFİ: ${h}`),
    ])
      assert.ok(voiceLine(t), `no voice: ${t}`);
    for (const c of [...r.reasons.filter((c) => !c.correct), ...r.solutions])
      assert.ok(voiceLine(c.feedback), `no voice: ${c.feedback}`);
    for (const c of [...r.reasons, ...r.solutions])
      assert.equal(
        voiceLine(c.label),
        undefined,
        "choice labels are read, not voiced",
      );
  }
  for (const s of SAFE_OBJECTS)
    for (const t of [s.detail, s.explanation])
      assert.ok(voiceLine(t), `no voice: ${t}`);
});

test("hunt hints and feedback resolve to voice lines while playing", () => {
  const hunt = new RiskHunt();
  for (let i = 0; i < 4; i++)
    assert.ok(voiceLine(hunt.hint()), "hint not voiced");
  const r = RISKS[0];
  hunt.open(r.id);
  const wrong = r.reasons.find((c) => !c.correct);
  if (wrong) {
    hunt.answer(wrong.id);
    assert.ok(voiceLine(hunt.inspection!.feedback));
  }
  hunt.answer(r.reasons.find((c) => c.correct)!.id);
  assert.ok(voiceLine(hunt.inspection!.feedback));
});

test("chapter 2 ids are unique, live in ch2 and do not collide with chapter 1", () => {
  assert.equal(new Set(VOICE_LINES.map((l) => l.id)).size, VOICE_LINES.length);
  for (const l of CHAPTER2_LINES) {
    assert.match(clipPath(l), /^\/assets\/audio\/ch2\/c2-[a-z0-9_-]+\.mp3$/);
    assert.doesNotMatch(l.speak, /^(AFİ|Canlandırma):/);
  }
});
