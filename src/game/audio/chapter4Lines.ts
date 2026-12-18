/**
 * Chapter 4 (second day, Dere Mahallesi · sel ve taşkın) voice lines, built from the flood data so
 * a text change cannot orphan its clip. Choice buttons and the comparison table are read, not
 * voiced. Hasan Amca has his own voice. Clips live at public/assets/audio/ch4/<id>.mp3.
 */
import {
  FLOOD_INTRO,
  FLOOD_RISKS,
  FLOOD_SAFETY,
  PREPAREDNESS,
} from "../../data/flood.ts";
import type { Speaker, VoiceLine } from "./chapter1Lines.ts";

/** Texts FloodPanel and the region picker show; the test keeps them in step with the components. */
export const FLOOD_TEXT = {
  regions:
    "Dere Mahallesi, Çamlık Ormanı, Yamaç Mahallesi ve Karlıtepe serbest sırayla oynanabilir.",
  preparedness:
    "En az bir öneri seç. Önce ve sonra aynı yoğun yağışı izleyeceğiz; değişen yalnızca hazırlıklarımız.",
  closed:
    "Alçak yol ve köprü kapalı. Dere seviyesi her iki denemede de yükselir.",
  compare: "İki deneme: 45 sn yoğun yağış, aynı dere yükselmesi.",
  closing:
    "Hasan Amca: Hazırlıklarımız bazı zararları azaltabilir. Yine de her yağışta güvenlik uyarılarını izlemeliyiz.",
  toggle:
    "Öneriler yetkili ekipler ve yetişkinler içindir; bu oyunda gerçek bildirim gönderilmez.",
  unsafe:
    "Taşkın suyunu veya alçak köprüyü hızlıca geçmek güvenli değildir. Yüksek güvenli güzergâhı ve uyarıları izle.",
} as const;

/** Spoken run announcements: the panel shows them as the title and the timer line. */
export const FLOOD_RUN = {
  before: "Hazırlık öncesi: yoğun yağış başladı, hazırlık önlemleri yok.",
  after: "Hazırlık sonrası: aynı yoğun yağış, seçilen hazırlıklar uygulanıyor.",
} as const;

export const FLOOD_GENERAL_HINTS = [
  "AFİ: Hazırlıkları birlikte düşünelim.",
  "AFİ: Meydandaki ahşap bilgi panosuna bak.",
  "AFİ: Hazırlık panosunu incele, en az bir güvenli öneri seç; iki yağış senaryosunu karşılaştır.",
] as const;

const short = (id: string) => id.replace(/^flood/, "").toLowerCase();

export function chapter4Lines(earlier: ReadonlySet<string>): VoiceLine[] {
  const out: VoiceLine[] = [];
  const seen = new Set(earlier);
  const add = (id: string, speaker: Speaker, text: string) => {
    if (seen.has(text)) return;
    seen.add(text);
    out.push({
      id: `c4-${id}`,
      speaker,
      text,
      speak: text
        .replace(/^(AFİ|Hasan Amca): /, "")
        .replace(/[“”]/g, "")
        .replace("45 sn", "kırk beş saniye"),
      folder: "ch4",
    });
  };
  add("regions", "narrator", FLOOD_TEXT.regions);
  add("hasan-intro", "hasan", FLOOD_INTRO.hasan);
  add("afi-intro", "afi", FLOOD_INTRO.afi);
  add("safety", "narrator", FLOOD_SAFETY);
  for (const r of FLOOD_RISKS) {
    const id = short(r.id);
    add(`detail-${id}`, "afi", r.detail);
    add(`right-${id}`, "afi", `Güvenli karar. ${r.why}`);
    add(`wrong-${id}`, "afi", `Tekrar düşünelim. ${r.why}`);
    add(`why-${id}`, "afi", r.why);
    r.hint.forEach((h, i) => add(`hint-${id}-${i + 1}`, "afi", h));
  }
  add("preparedness", "afi", FLOOD_TEXT.preparedness);
  add("toggle", "narrator", FLOOD_TEXT.toggle);
  add("wrong-unsafe", "afi", FLOOD_TEXT.unsafe);
  add("run-before", "narrator", FLOOD_RUN.before);
  add("run-after", "narrator", FLOOD_RUN.after);
  add("closed", "narrator", FLOOD_TEXT.closed);
  for (const p of PREPAREDNESS) add(`result-${p.id}`, "afi", p.result);
  add("compare", "afi", FLOOD_TEXT.compare);
  add("complete", "hasan", FLOOD_TEXT.closing);
  FLOOD_GENERAL_HINTS.forEach((h, i) => add(`hint-general-${i + 1}`, "afi", h));
  return out;
}
