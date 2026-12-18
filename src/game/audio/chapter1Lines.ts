/**
 * Every spoken line of chapter 1 (Şehir meydanı + Belediye), keyed by the exact page text the
 * game shows. `speak` is what the voice says: the speaker prefix is dropped and key hints are
 * phrased for the ear. Recorded clips live at public/assets/audio/ch1/<id>.mp3; until a clip
 * exists the browser's Turkish voice reads `speak` instead.
 */
import { OBJECTIVES, type StoryQuest } from "../story.ts";

export type Speaker =
  "afi" | "mayor" | "narrator" | "hasan" | "elif" | "murat" | "zeynep";
export interface VoiceLine {
  id: string;
  speaker: Speaker;
  /** Exact on-screen page text. */
  text: string;
  /** Text for the voice. */
  speak: string;
  /** Clip folder under public/assets/audio; chapter 1 when absent. */
  folder?: string;
}

const line = (
  id: string,
  speaker: Speaker,
  text: string,
  speak?: string,
): VoiceLine => ({
  id,
  speaker,
  text,
  speak: speak ?? text.replace(/^(AFİ|Başkan|Berat): /, ""),
});

const QUESTS: StoryQuest[] = [
  "notStarted",
  "speakToMayor",
  "inspectCertificate",
  "reviewCityPlan",
  "goToSchool",
];

export const CHAPTER1_LINES: readonly VoiceLine[] = [
  // Guidance captions shown on arrival in each place.
  line(
    "intro-square",
    "afi",
    "AFİ: Belediye kapısından başlayalım. Zemine dokunarak da yürüyebilirsin.",
  ),
  line(
    "intro-hall",
    "afi",
    "AFİ: Nesnelere dokunarak yaklaşabilir veya E / Enter ile inceleyebilirsin.",
    "Nesnelere dokunarak yaklaşabilir ya da E veya Enter tuşuyla inceleyebilirsin.",
  ),
  // Hints, three levels per quest step.
  line("hint-notStarted-1", "afi", "AFİ: Meydanda bizi bekleyen biri var."),
  line("hint-notStarted-2", "afi", "AFİ: Saat kulesi olan binaya bakalım."),
  line(
    "hint-notStarted-3",
    "afi",
    "AFİ: Soldaki belediyeye yaklaş; E, Enter veya Etkileşim ile içeri gir.",
    "Soldaki belediyeye yaklaş. E, Enter ya da Etkileşim düğmesiyle içeri gir.",
  ),
  line("hint-speakToMayor-1", "afi", "AFİ: Yeni bir yerde önce merhaba deriz."),
  line(
    "hint-speakToMayor-2",
    "afi",
    "AFİ: Turkuaz ceketli başkan bizi bekliyor.",
  ),
  line(
    "hint-speakToMayor-3",
    "afi",
    "AFİ: Başkana yaklaş ve E, Enter veya dokunarak konuş.",
    "Başkana yaklaş; E ya da Enter tuşuyla veya dokunarak konuş.",
  ),
  line(
    "hint-inspectCertificate-1",
    "afi",
    "AFİ: Başkan sana küçük bir hatıra hazırladı.",
  ),
  line(
    "hint-inspectCertificate-2",
    "afi",
    "AFİ: Ahşap masanın üzerindeki mühürlü kâğıda bak.",
  ),
  line(
    "hint-inspectCertificate-3",
    "afi",
    "AFİ: Görev beratına yaklaş, incele ve kabul et.",
  ),
  line("hint-reviewCityPlan-1", "afi", "AFİ: Gideceğimiz yeri bulalım."),
  line(
    "hint-reviewCityPlan-2",
    "afi",
    "AFİ: Soldaki ahşap kent planına bakalım.",
  ),
  line(
    "hint-reviewCityPlan-3",
    "afi",
    "AFİ: Kent planını incele; okul rotasını görev defterine not et.",
  ),
  line("hint-goToSchool-1", "afi", "AFİ: Artık ilk keşif için hazırız."),
  line("hint-goToSchool-2", "afi", "AFİ: İçerideysen ön kapıdan meydana çık."),
  line(
    "hint-goToSchool-3",
    "afi",
    "AFİ: Meydanın sağındaki okul girişine git; sınıf sahnesi sonraki aşamada.",
    "Meydanın sağındaki okul girişine git.",
  ),
  // Mayor.
  line(
    "mayor-welcome-1",
    "mayor",
    "Başkan: Hoş geldin Çağrı! Güvenkent’i birlikte tanımaya hazır mısın?",
  ),
  line(
    "mayor-welcome-2",
    "mayor",
    "Başkan: Çocuk Belediye Başkanı unvanın temsili. Gerçek belediye veya acil durum yetkisi vermez.",
  ),
  line(
    "mayor-again",
    "mayor",
    "Başkan: Hoş geldin! Güvenli gözlem yap; tehlikeli işleri her zaman yetişkinlere bırak.",
  ),
  // Certificate, city plan and school.
  line(
    "certificate-offer",
    "narrator",
    "Berat: Güvenkent’i güvenle gözlemlemeye davetlisin. Temsilî görevi kabul ediyor musun?",
  ),
  line(
    "certificate-early",
    "afi",
    "AFİ: Önce başkanla tanışalım; sonra beratı birlikte inceleyelim.",
  ),
  line(
    "certificate-done",
    "afi",
    "AFİ: Temsilî görev beratını aldın. Sıradaki hedefini defterde bulabilirsin.",
  ),
  line(
    "plan-route",
    "afi",
    "AFİ: Güvenkent İlkokuluna git, güvenli sınıfı birlikte keşfedelim. Okul meydanın sağında.",
  ),
  line(
    "plan-early",
    "afi",
    "AFİ: Önce başkanla konuşup görev beratını kabul edelim. Sonra okul rotasını işaretleyeceğiz.",
  ),
  line(
    "school-arrived",
    "afi",
    "AFİ: Güvenkent İlkokuluna ulaştık! E / Enter veya Etkileşim ile 5-A sınıfına girebilirsin.",
    "Güvenkent İlkokuluna ulaştık! E ya da Enter tuşuyla veya Etkileşim düğmesiyle beş A sınıfına girebilirsin.",
  ),
  line(
    "school-early",
    "afi",
    "AFİ: İlk görev için önce belediye başkanına uğrayalım.",
  ),
  line(
    "home-locked",
    "afi",
    "AFİ: Ev incelemesi için önce okulun altı riskini yetişkin çözümleriyle tamamlayalım.",
  ),
  // Mission journal, one page per quest step.
  ...QUESTS.map((q) =>
    line(
      `journal-${q}`,
      "narrator",
      `Görev defteri: ${OBJECTIVES[q]}. Bu ilerleme yalnızca açık oyun oturumunda tutulur.`,
      `Görev defteri. ${OBJECTIVES[q]}.`,
    ),
  ),
];

const BY_TEXT = new Map(CHAPTER1_LINES.map((l) => [l.text, l]));

export function chapter1Line(text: string): VoiceLine | undefined {
  return BY_TEXT.get(text);
}

export function clipPath(line: VoiceLine) {
  return `/assets/audio/${line.folder ?? "ch1"}/${line.id}.mp3`;
}
