/**
 * Chapter 5 (second day, Çamlık Ormanı · orman yangını farkındalığı) voice lines, built from the
 * forest data so a text change cannot orphan its clip. Choice buttons and the comparison table are
 * read, not voiced. Orman görevlisi Elif has her own voice. Clips: public/assets/audio/ch5/<id>.mp3.
 */
import {
  FOREST_INTRO,
  FOREST_MEASURES,
  FOREST_RISKS,
  FOREST_SAFETY,
  FOREST_WEATHER,
  SMOKE_EXPLANATION,
} from "../../data/forestFire.ts";
import type { Speaker, VoiceLine } from "./chapter1Lines.ts";

/** Texts ForestPanel shows; the test keeps them in step with the panel. */
export const FOREST_TEXT = {
  smoke:
    "Uzaktaki orman çizgisinde hafif duman var. Güvenli ziyaret alanındayız.",
  smokeNote:
    "Yalnızca eğitimsel karar; gerçek arama yapılmaz, telefon bilgisi istenmez.",
  preparedness:
    "En az bir uzman hazırlığı seç. İki canlandırmada hava aynı kalacak; değişen yalnızca hazırlıklarımız.",
  weather: `${FOREST_WEATHER.temperatureC}°C · ${FOREST_WEATHER.windKmh} km/sa ${FOREST_WEATHER.windDirection} rüzgârı · kuru örtü. Tehlikeli alan kapalı; risk sürer.`,
  compare: "İki deneme: 40 sn; aynı rüzgâr, sıcaklık ve kuruluk.",
  closing:
    "Elif: Hazırlık tehlikeyi azaltabilir. Hava değişebilir; hiçbir orman tamamen risksiz değildir.",
  smokeHint:
    "AFİ: Dumanı araştırmak için yaklaşma; güvenli uzaklaşma yönlendirmesine uy ve yetişkine konum bilgisiyle bildir.",
} as const;

/** Spoken run announcements: the panel shows them as the title and the timer line. */
export const FOREST_RUN = {
  before:
    "Hazırlık öncesi: aynı sıcak ve rüzgârlı hava, hazırlık önlemleri yok.",
  after: "Hazırlık sonrası: aynı hava, seçilen hazırlıklar uygulanıyor.",
} as const;

export const FOREST_GENERAL_HINTS = [
  "AFİ: Hazırlıkları birlikte düşünelim.",
  "AFİ: Kulübenin yanındaki ahşap bilgi panosuna bak.",
  "AFİ: Hazırlık panosunu incele, en az bir güvenli öneri seç; aynı havada iki canlandırmayı karşılaştır.",
] as const;

const short = (id: string) => id.replace(/^forest/, "").toLowerCase();

export function chapter5Lines(earlier: ReadonlySet<string>): VoiceLine[] {
  const out: VoiceLine[] = [];
  const seen = new Set(earlier);
  const add = (id: string, speaker: Speaker, text: string) => {
    if (seen.has(text)) return;
    seen.add(text);
    out.push({
      id: `c5-${id}`,
      speaker,
      text,
      speak: text
        .replace(/^(AFİ|Elif): /, "")
        .replace(/112’ye/g, "bir bir ikiye")
        .replace(/112’den/g, "bir bir ikiden")
        .replace(
          FOREST_TEXT.weather,
          "Hava otuz iki derece; saatte on sekiz kilometre hızla kuzeydoğu rüzgârı esiyor, örtü kuru. Tehlikeli alan kapalı; risk sürer.",
        )
        .replace("40 sn", "kırk saniye"),
      folder: "ch5",
    });
  };
  add("elif-intro", "elif", FOREST_INTRO.elif);
  add("afi-intro", "afi", FOREST_INTRO.afi);
  add("safety", "narrator", FOREST_SAFETY);
  for (const r of FOREST_RISKS) {
    const id = short(r.id);
    add(`detail-${id}`, "afi", r.detail);
    add(`right-${id}`, "afi", `Güvenli karar. ${r.why}`);
    add(`wrong-${id}`, "afi", `Tekrar düşünelim. ${r.why}`);
    add(`why-${id}`, "afi", r.why);
    r.hint.forEach((h, i) => add(`hint-${id}-${i + 1}`, "afi", h));
  }
  add("smoke", "narrator", FOREST_TEXT.smoke);
  add("smoke-note", "narrator", FOREST_TEXT.smokeNote);
  add("right-smoke", "afi", `Güvenli karar. ${SMOKE_EXPLANATION}`);
  add("wrong-smoke", "afi", `Tekrar düşünelim. ${SMOKE_EXPLANATION}`);
  add("hint-smoke", "afi", FOREST_TEXT.smokeHint);
  add("preparedness", "afi", FOREST_TEXT.preparedness);
  add("run-before", "narrator", FOREST_RUN.before);
  add("run-after", "narrator", FOREST_RUN.after);
  add("weather", "narrator", FOREST_TEXT.weather);
  for (const m of FOREST_MEASURES) add(`result-${m.id}`, "afi", m.result);
  add("compare", "afi", FOREST_TEXT.compare);
  add("complete", "elif", FOREST_TEXT.closing);
  FOREST_GENERAL_HINTS.forEach((h, i) =>
    add(`hint-general-${i + 1}`, "afi", h),
  );
  return out;
}
