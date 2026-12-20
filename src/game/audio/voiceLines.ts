/** One lookup over every voiced chapter, keyed by the exact on-screen text. */
import { CHAPTER1_LINES, type VoiceLine } from "./chapter1Lines.ts";
import { CHAPTER2_LINES } from "./chapter2Lines.ts";
import { chapter3Lines } from "./chapter3Lines.ts";
import { chapter4Lines } from "./chapter4Lines.ts";
import { chapter5Lines } from "./chapter5Lines.ts";
import { chapter6Lines } from "./chapter6Lines.ts";
import { chapter7Lines } from "./chapter7Lines.ts";
import { chapter8Lines } from "./chapter8Lines.ts";

export { clipPath, type Speaker, type VoiceLine } from "./chapter1Lines.ts";

const EARLIER = [...CHAPTER1_LINES, ...CHAPTER2_LINES];
/** Chapter 3 skips texts an earlier chapter already voices and reuses that clip. */
export const CHAPTER3_LINES: readonly VoiceLine[] = chapter3Lines(
  new Set(EARLIER.map((l) => l.text)),
);
/** Chapter 4 (Dere Mahallesi) likewise reuses any text an earlier chapter voices. */
export const CHAPTER4_LINES: readonly VoiceLine[] = chapter4Lines(
  new Set([...EARLIER, ...CHAPTER3_LINES].map((l) => l.text)),
);
/** Chapter 5 (Çamlık Ormanı) reuses shared texts such as the hazırlık notes. */
export const CHAPTER5_LINES: readonly VoiceLine[] = chapter5Lines(
  new Set(
    [...EARLIER, ...CHAPTER3_LINES, ...CHAPTER4_LINES].map((l) => l.text),
  ),
);
/** Chapter 6 (Yamaç Mahallesi) reuses shared texts such as the öneri note. */
export const CHAPTER6_LINES: readonly VoiceLine[] = chapter6Lines(
  new Set(
    [...EARLIER, ...CHAPTER3_LINES, ...CHAPTER4_LINES, ...CHAPTER5_LINES].map(
      (l) => l.text,
    ),
  ),
);
/** Chapter 7 (Karlıtepe) reuses the hazırlık texts it shares with chapter 6. */
export const CHAPTER7_LINES: readonly VoiceLine[] = chapter7Lines(
  new Set(
    [
      ...EARLIER,
      ...CHAPTER3_LINES,
      ...CHAPTER4_LINES,
      ...CHAPTER5_LINES,
      ...CHAPTER6_LINES,
    ].map((l) => l.text),
  ),
);
/** Chapter 8 (third day, planning) reuses nothing so far but stays deduplicated like the rest. */
export const CHAPTER8_LINES: readonly VoiceLine[] = chapter8Lines(
  new Set(
    [
      ...EARLIER,
      ...CHAPTER3_LINES,
      ...CHAPTER4_LINES,
      ...CHAPTER5_LINES,
      ...CHAPTER6_LINES,
      ...CHAPTER7_LINES,
    ].map((l) => l.text),
  ),
);
export const VOICE_LINES: readonly VoiceLine[] = [
  ...EARLIER,
  ...CHAPTER3_LINES,
  ...CHAPTER4_LINES,
  ...CHAPTER5_LINES,
  ...CHAPTER6_LINES,
  ...CHAPTER7_LINES,
  ...CHAPTER8_LINES,
];

const BY_TEXT = new Map(VOICE_LINES.map((l) => [l.text, l]));

export function voiceLine(text: string): VoiceLine | undefined {
  return BY_TEXT.get(text);
}
