/**
 * Every spoken line of chapter 2 (5-A sınıfı risk avı), built from the classroom data so a text
 * change can never silently orphan its clip. Choice buttons are not voiced: students read them.
 * Clips live at public/assets/audio/ch2/<id>.mp3; until one exists the browser voice reads it.
 */
import {
  RISKS,
  SAFE_OBJECTS,
  type Choice,
  type RiskObject,
} from "../classroomData.ts";
import type { Speaker, VoiceLine } from "./chapter1Lines.ts";

/** Text the inspection panel shows on reopening an object whose fix was already seen. */
export const VERIFIED_TEXT =
  "Yetişkin çözümü canlandırmada uygulandı; tekrar inceleyebilirsin.";
/** Question headings in the inspection panel, voiced after the object's description. */
export const QUESTIONS = {
  why: "Bu neden riskli?",
  what: "Ne yapmalıyız?",
  safe: "Bu nesne neden daha güvenli?",
} as const;
export const ASSIGN_TEXT =
  "Canlandırma: bulguyu öğretmene ilettik. Uygulamayı yetkili yetişkin yapacak.";

const STORY: readonly [string, string][] = [
  [
    "intro-1",
    "AFİ: Sınıfımızı güvenli hâle getirmeye yardım eder misin? Önce dikkatlice inceleyelim.",
  ],
  [
    "intro-2",
    "AFİ: İlk iki bulguda birlikte ilerleyeceğiz. Önce sol arkadaki uzun kitaplığın bağlantısını incele.",
  ],
  [
    "guided-next",
    "AFİ: İlk çözümü gördük. Şimdi kapı önündeki geçişi birlikte inceleyelim.",
  ],
  [
    "guided-done",
    "AFİ: İlk iki bulguyu birlikte inceledik. Kalan dört riski sen keşfet; istersen ipucu iste.",
  ],
  [
    "summary-1",
    "AFİ: Altı riski fark ettik ve yetişkinlerle güvenli çözümler planladık. Bu müdahaleler bir canlandırmaydı.",
  ],
  [
    "summary-2",
    "AFİ: Şimdi evdeki önlemleri inceleyebiliriz. Meydandaki ev girişinden Çağrı’nın evine gidelim.",
  ],
  [
    "all-done",
    "AFİ: Altı riski de inceledik. Güvenli çözümleri yetişkinlerle planladık.",
  ],
];

function make(id: string, speaker: Speaker, text: string): VoiceLine {
  return {
    id: `c2-${id}`,
    speaker,
    text,
    speak: text
      .replace(/^AFİ: /, "")
      .replace(
        /^Canlandırma: (.)/,
        (_, c: string) => `Canlandırma. ${c.toLocaleUpperCase("tr")}`,
      ),
    folder: "ch2",
  };
}

function build(): VoiceLine[] {
  const out: VoiceLine[] = [];
  const seen = new Set<string>();
  const add = (id: string, speaker: Speaker, text: string) => {
    // Identical texts (e.g. the shared "Güvenli karar!" feedback) share one clip.
    if (seen.has(text)) return;
    seen.add(text);
    out.push(make(id, speaker, text));
  };
  for (const [id, text] of STORY) add(id, "afi", text);
  add("q-why", "afi", QUESTIONS.why);
  add("q-what", "afi", QUESTIONS.what);
  add("q-safe", "afi", QUESTIONS.safe);
  add("verified", "narrator", VERIFIED_TEXT);
  add("assign", "narrator", ASSIGN_TEXT);
  const feedback = (r: RiskObject, c: Choice) =>
    add(`${c.correct ? "right" : "wrong"}-${r.id}-${c.id}`, "afi", c.feedback);
  for (const r of RISKS) {
    add(`detail-${r.id}`, "afi", r.detail);
    add(`reason-${r.id}`, "afi", r.reason);
    // A correct reason shows the object's reason line; only wrong reasons have their own text.
    r.reasons.filter((c) => !c.correct).forEach((c) => feedback(r, c));
    r.solutions.forEach((c) => feedback(r, c));
    add(`fix-${r.id}`, "narrator", r.adultFix);
    r.hints.forEach((h, i) => add(`hint-${r.id}-${i + 1}`, "afi", `AFİ: ${h}`));
  }
  for (const s of SAFE_OBJECTS) {
    add(`detail-${s.id}`, "afi", s.detail);
    add(`safe-${s.id}`, "afi", s.explanation);
  }
  return out;
}

export const CHAPTER2_LINES: readonly VoiceLine[] = build();
