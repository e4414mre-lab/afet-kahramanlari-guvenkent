import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  CHAPTER1_LINES,
  chapter1Line,
  clipPath,
} from "../src/game/audio/chapter1Lines.ts";
import { CONVERSATIONS, OBJECTIVES } from "../src/game/story.ts";

const source = [
  "src/game/story.ts",
  "src/components/GamePreview.tsx",
  "src/game/CitySquareScene.ts",
]
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");

test("every chapter-1 voice line matches on-screen text exactly", () => {
  for (const l of CHAPTER1_LINES) {
    if (l.id.startsWith("journal-")) continue;
    assert.ok(
      source.includes(`"${l.text}"`),
      `text drifted from the game: ${l.id}`,
    );
  }
  for (const objective of Object.values(OBJECTIVES))
    assert.ok(
      chapter1Line(
        `Görev defteri: ${objective}. Bu ilerleme yalnızca açık oyun oturumunda tutulur.`,
      ),
      `journal page missing for ${objective}`,
    );
});

test("all chapter-1 conversations and hints have a voice line", () => {
  for (const page of Object.values(CONVERSATIONS).flat())
    assert.ok(chapter1Line(page), `no voice for: ${page}`);
  const story = readFileSync("src/game/story.ts", "utf8");
  const hints = story.slice(
    story.indexOf("const HINTS"),
    story.indexOf("export type GameStatus"),
  );
  const pages = [...hints.matchAll(/"(AFİ: [^"]+)"/g)].map((m) => m[1]);
  assert.equal(pages.length, 15);
  for (const page of pages)
    assert.ok(chapter1Line(page), `no voice for hint: ${page}`);
});

test("ids and clip paths are unique and spoken text has no speaker prefix", () => {
  const ids = new Set(CHAPTER1_LINES.map((l) => l.id));
  assert.equal(ids.size, CHAPTER1_LINES.length);
  assert.equal(
    new Set(CHAPTER1_LINES.map(clipPath)).size,
    CHAPTER1_LINES.length,
  );
  for (const l of CHAPTER1_LINES) {
    assert.match(l.id, /^[a-z0-9-]+$/i);
    assert.ok(l.speak.length > 5);
    assert.doesNotMatch(l.speak, /^(AFİ|Başkan|Berat):/);
    assert.doesNotMatch(
      l.speak,
      /\/|5-A/,
      `spoken text keeps a symbol: ${l.id}`,
    );
  }
  assert.equal(chapter1Line("AFİ: Bu satır yok."), undefined);
});
