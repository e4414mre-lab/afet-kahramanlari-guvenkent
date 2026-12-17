/** One lookup over every voiced chapter, keyed by the exact on-screen text. */
import { CHAPTER1_LINES, type VoiceLine } from "./chapter1Lines.ts";
import { CHAPTER2_LINES } from "./chapter2Lines.ts";

export { clipPath, type Speaker, type VoiceLine } from "./chapter1Lines.ts";
export const VOICE_LINES: readonly VoiceLine[] = [
  ...CHAPTER1_LINES,
  ...CHAPTER2_LINES,
];

const BY_TEXT = new Map(VOICE_LINES.map((l) => [l.text, l]));

export function voiceLine(text: string): VoiceLine | undefined {
  return BY_TEXT.get(text);
}
