/**
 * Chapter 6 (second day, Yamaç Mahallesi · heyelan farkındalığı) voice lines, built from the
 * landslide data so a text change cannot orphan its clip. Choice buttons and the comparison table
 * are read, not voiced. Jeoloji mühendisi Murat has his own voice. Clips: public/assets/audio/ch6/<id>.mp3.
 */
import {
  LANDSLIDE_INTRO,
  LANDSLIDE_MEASURES,
  LANDSLIDE_RISKS,
  LANDSLIDE_SAFETY,
} from "../../data/landslide.ts";
import type { Speaker, VoiceLine } from "./chapter1Lines.ts";

/** Texts LandslidePanel shows; the test keeps them in step with the panel. */
export const LANDSLIDE_TEXT = {
  preparedness:
    "En az bir uzman hazırlığı seç. İki canlandırmada yağış ve zemin aynı; değişen yalnızca hazırlıklarımız.",
  conditions:
    "Aynı şiddetli / uzun yağış, duyarlı zemin, dik eğim ve başlangıç. Riskli yol kapalı; risk sürer.",
  compare:
    "İki deneme: 40 sn; aynı yağış, zemin duyarlılığı, eğim ve başlangıç koşulları.",
  closing:
    "Murat: Uzman incelemesi ve doğru yerleşim planı önemlidir. Önlemler riski sıfırlamaz; resmî uyarıları izlemeliyiz.",
  gate: "Önce üç riski güvenli platformdan inceleyelim.",
} as const;

/** Spoken run announcements: the panel shows them as the title and the timer line. */
export const LANDSLIDE_RUN = {
  before: "Hazırlık öncesi: aynı yağış ve zemin, hazırlık önlemleri yok.",
  after:
    "Hazırlık sonrası: aynı yağış ve zemin, seçilen hazırlıklar uygulanıyor.",
} as const;

export const LANDSLIDE_GENERAL_HINTS = [
  "AFİ: Hazırlıkları birlikte düşünelim.",
  "AFİ: Güvenli platformdaki bilgi panosuna bak.",
  "AFİ: Hazırlık panosunu incele, en az bir güvenli öneri seç; aynı yağış ve zeminde iki hazırlığı karşılaştır.",
] as const;

const short = (id: string) => id.replace(/^slope/, "").toLowerCase();

export function chapter6Lines(earlier: ReadonlySet<string>): VoiceLine[] {
  const out: VoiceLine[] = [];
  const seen = new Set(earlier);
  const add = (id: string, speaker: Speaker, text: string) => {
    if (seen.has(text)) return;
    seen.add(text);
    out.push({
      id: `c6-${id}`,
      speaker,
      text,
      speak: text
        .replace(/^(AFİ|Murat): /, "")
        .replace("şiddetli / uzun", "şiddetli ve uzun")
        .replace(" / ", " ve ")
        .replace("40 sn", "kırk saniye"),
      folder: "ch6",
    });
  };
  add("murat-intro", "murat", LANDSLIDE_INTRO.murat);
  add("afi-intro", "afi", LANDSLIDE_INTRO.afi);
  add("safety", "narrator", LANDSLIDE_SAFETY);
  for (const r of LANDSLIDE_RISKS) {
    const id = short(r.id);
    add(`detail-${id}`, "afi", r.detail);
    add(`right-${id}`, "afi", `Güvenli karar. ${r.why}`);
    add(`wrong-${id}`, "afi", `Tekrar düşünelim. ${r.why}`);
    add(`why-${id}`, "afi", r.why);
    r.hint.forEach((h, i) => add(`hint-${id}-${i + 1}`, "afi", h));
  }
  add("gate", "afi", LANDSLIDE_TEXT.gate);
  add("preparedness", "afi", LANDSLIDE_TEXT.preparedness);
  add("run-before", "narrator", LANDSLIDE_RUN.before);
  add("run-after", "narrator", LANDSLIDE_RUN.after);
  add("conditions", "narrator", LANDSLIDE_TEXT.conditions);
  for (const m of LANDSLIDE_MEASURES) add(`result-${m.id}`, "afi", m.result);
  add("compare", "afi", LANDSLIDE_TEXT.compare);
  add("complete", "murat", LANDSLIDE_TEXT.closing);
  LANDSLIDE_GENERAL_HINTS.forEach((h, i) =>
    add(`hint-general-${i + 1}`, "afi", h),
  );
  return out;
}
