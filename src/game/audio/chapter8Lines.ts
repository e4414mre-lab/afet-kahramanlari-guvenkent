/**
 * Chapter 8 (third day, belediyede afet hazırlık planı) voice lines, built from the day-3 data so a
 * text change cannot orphan its clip. Each region's note is read by the expert the student met on
 * day 2. Budget figures that change with the plan (kalan puan, eksik puan) and the choice buttons are
 * read, not voiced. Clips: public/assets/audio/ch8/<id>.mp3.
 */
import { DAY3_SAFETY, REGIONS, afiUnfundedFeedback } from "../../data/day3.ts";
import type { Speaker, VoiceLine } from "./chapter1Lines.ts";

/** Texts Day3Panel shows; the test keeps them in step with the panel. */
export const DAY3_TEXT = {
  afiBriefing:
    "AFİ: Her öneri önemli ama kaynaklarımız sınırlı. Önce dört bölgenin ihtiyaçlarını karşılaştıralım.",
  mayorBriefing:
    "Belediye Başkanı: Bu bir eğitim planlamasıdır; gerçek kararlarda uzmanlar ve yetkili kurumlar görev alır.",
  consultNote:
    "Bu bölgedeki üç hazırlık önerisini bütçe aşamasında karşılaştırabilirsin. Görüş almak otomatik satın alma yapmaz.",
  consultHint:
    "Önce üstteki dört bölgenin görüşünü oku. Tek bir doğru dağılım yok.",
  allRegions: "Dört bölgeye de en az bir önlem ayrıldı; yine de risk sürer.",
  totalCost:
    "Bütün öneriler 1.520 puan. Tamamını alamayız; tüm puanı harcamak zorunda değilsin.",
  simConditions:
    "Yağış, rüzgâr, zemin ve kar varsayımları değişmez. Önce yeni bütçe önlemi yok; sonra seçtiğin önlemler var.",
  simNote:
    "Bu süre gerçek afet oluş zamanı değildir. Hareketli afet görüntüsü veya korkutucu ses kullanılmaz.",
  finalPrompt: "Son planının önceliği ne?",
  residual: "Risk sürer; hazırlık afet tehlikesini tamamen kaldırmaz.",
  finalized:
    "Planlama puanları başarı puanı değildir. Rapor yalnızca bu açık oyun oturumunda; gerçek belediyeye gönderilmedi.",
} as const;

/** Fixed feedback lines from Day3Flow (budget shortfall messages carry numbers and stay unvoiced). */
export const DAY3_FEEDBACK = [
  "Önlem geri alındı; planlama puanları iade edildi.",
  "Neden bunu önceliklendirdin? Tek bir doğru strateji yok.",
  "Önlem ve gerekçen plana eklendi.",
  "Kalan planlama puanı yetmiyor. Bir seçimi geri alıp yeniden dene.",
  "Seçimlerinin gerekçelerini tamamla.",
  "Plan uygulanamadı; seçimleri geri alıp yeniden dene.",
  "Son denemenin önlemleri korunuyor. İstediğini geri alıp farklı bir plan dene.",
] as const;

const EXPERT: Record<string, Speaker> = {
  flood: "hasan",
  wildfire: "elif",
  landslide: "murat",
  avalanche: "zeynep",
};

export function chapter8Lines(earlier: ReadonlySet<string>): VoiceLine[] {
  const out: VoiceLine[] = [];
  const seen = new Set(earlier);
  const add = (id: string, speaker: Speaker, text: string) => {
    if (seen.has(text)) return;
    seen.add(text);
    out.push({
      id: `c8-${id}`,
      speaker,
      text,
      speak: text
        .replace(/^(AFİ|Belediye Başkanı): /, "")
        .replace("1.520 puan", "bin beş yüz yirmi puan"),
      folder: "ch8",
    });
  };
  add("afi-briefing", "afi", DAY3_TEXT.afiBriefing);
  add("mayor-briefing", "mayor", DAY3_TEXT.mayorBriefing);
  add("safety", "narrator", DAY3_SAFETY);
  for (const r of REGIONS) add(`expert-${r.id}`, EXPERT[r.id], r.note);
  add("consult-note", "afi", DAY3_TEXT.consultNote);
  add("consult-hint", "afi", DAY3_TEXT.consultHint);
  add("total-cost", "afi", DAY3_TEXT.totalCost);
  add("all-regions", "afi", DAY3_TEXT.allRegions);
  for (const r of REGIONS)
    add(`unfunded-${r.id}`, "afi", afiUnfundedFeedback(r.id));
  DAY3_FEEDBACK.forEach((t, i) => add(`feedback-${i + 1}`, "afi", t));
  add("sim-conditions", "narrator", DAY3_TEXT.simConditions);
  add("sim-note", "narrator", DAY3_TEXT.simNote);
  add("final-prompt", "afi", DAY3_TEXT.finalPrompt);
  add("residual", "narrator", DAY3_TEXT.residual);
  add("finalized", "narrator", DAY3_TEXT.finalized);
  return out;
}
