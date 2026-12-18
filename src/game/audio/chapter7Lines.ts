/**
 * Chapter 7 (second day, Karlıtepe · çığ farkındalığı) voice lines, built from the
 * avalanche data so a text change cannot orphan its clip. Choice buttons and the comparison table
 * are read, not voiced. Çığ uzmanı Zeynep has her own voice. Clips: public/assets/audio/ch7/<id>.mp3.
 */
import {
  AVALANCHE_INTRO,
  AVALANCHE_MEASURES,
  AVALANCHE_RISKS,
  AVALANCHE_SAFETY,
} from "../../data/avalanche.ts";
import type { Speaker, VoiceLine } from "./chapter1Lines.ts";

/** Texts AvalanchePanel shows; the test keeps them in step with the panel. */
export const AVALANCHE_TEXT = {
  preparedness:
    "En az bir uzman hazırlığı seç. İki canlandırmada kar, hava ve eğim aynı; değişen yalnızca hazırlıklarımız.",
  conditions:
    "Aynı kar örtüsü, soğuk hava, dik eğim ve başlangıç. Riskli yol kapalı; risk sürer.",
  compare:
    "İki deneme: 40 sn; aynı kar örtüsü, hava, eğim ve başlangıç koşulları.",
  closing:
    "Zeynep: Güncel uyarılar ve güvenli rota önemlidir. Önlemler riski sıfırlamaz; resmî uyarıları izlemeliyiz.",
  gate: "Önce üç riski güvenli platformdan inceleyelim.",
} as const;

/** Spoken run announcements: the panel shows them as the title and the timer line. */
export const AVALANCHE_RUN = {
  before: "Hazırlık öncesi: aynı kar, hava ve eğim; hazırlık önlemleri yok.",
  after:
    "Hazırlık sonrası: aynı kar, hava ve eğim; seçilen hazırlıklar uygulanıyor.",
} as const;

export const AVALANCHE_GENERAL_HINTS = [
  "AFİ: Hazırlıkları birlikte düşünelim.",
  "AFİ: Güvenli platformdaki bilgi panosuna bak.",
  "AFİ: Hazırlık panosunu incele, en az bir güvenli öneri seç; aynı kar ve kış koşullarında iki hazırlığı karşılaştır.",
] as const;

const SHORT: Record<string, string> = {
  iceRoad: "road",
  snowSlope: "slope",
  routeSign: "sign",
};
const short = (id: string) => SHORT[id] ?? id.toLowerCase();

export function chapter7Lines(earlier: ReadonlySet<string>): VoiceLine[] {
  const out: VoiceLine[] = [];
  const seen = new Set(earlier);
  const add = (id: string, speaker: Speaker, text: string) => {
    if (seen.has(text)) return;
    seen.add(text);
    out.push({
      id: `c7-${id}`,
      speaker,
      text,
      speak: text
        .replace(/^(AFİ|Zeynep): /, "")
        .replace("40 sn", "kırk saniye"),
      folder: "ch7",
    });
  };
  add("zeynep-intro", "zeynep", AVALANCHE_INTRO.zeynep);
  add("afi-intro", "afi", AVALANCHE_INTRO.afi);
  add("safety", "narrator", AVALANCHE_SAFETY);
  for (const r of AVALANCHE_RISKS) {
    const id = short(r.id);
    add(`detail-${id}`, "afi", r.detail);
    add(`right-${id}`, "afi", `Güvenli karar. ${r.why}`);
    add(`wrong-${id}`, "afi", `Tekrar düşünelim. ${r.why}`);
    add(`why-${id}`, "afi", r.why);
    r.hint.forEach((h, i) => add(`hint-${id}-${i + 1}`, "afi", h));
  }
  add("gate", "afi", AVALANCHE_TEXT.gate);
  add("preparedness", "afi", AVALANCHE_TEXT.preparedness);
  add("run-before", "narrator", AVALANCHE_RUN.before);
  add("run-after", "narrator", AVALANCHE_RUN.after);
  add("conditions", "narrator", AVALANCHE_TEXT.conditions);
  for (const m of AVALANCHE_MEASURES) add(`result-${m.id}`, "afi", m.result);
  add("compare", "afi", AVALANCHE_TEXT.compare);
  add("complete", "zeynep", AVALANCHE_TEXT.closing);
  AVALANCHE_GENERAL_HINTS.forEach((h, i) =>
    add(`hint-general-${i + 1}`, "afi", h),
  );
  return out;
}
