/**
 * Every spoken line of chapter 3 (Çağrı’nın evi and the planned drill), built from homeFlow so a
 * text change cannot orphan its clip. Choice buttons are not voiced: students read them.
 * Texts already voiced in an earlier chapter (e.g. "Bu nesne neden daha güvenli?") reuse that clip.
 * Clips live at public/assets/audio/ch3/<id>.mp3; until one exists the browser voice reads it.
 */
import { HOME_ITEMS, HOME_SAFETY } from "../homeFlow.ts";
import type { Speaker, VoiceLine } from "./chapter1Lines.ts";

/** Paragraphs and headings that HomePanel shows; the test keeps them in step with the panel. */
export const HOME_TEXT = {
  intro:
    "Evimizdeki küçük önlemler büyük fark yaratır. Önce birlikte gözlemleyip yetişkine bildirelim.",
  ready:
    "Bu planlı bir eğitim simülasyonu. Sarsıntı sırasında korunacağız; tahliyeyi sarsıntı bittikten sonra yapacağız.",
  riskQuestion: "Bu durum için güvenli karar hangisi?",
  safeQuestion: "Bu nesne neden daha güvenli?",
  quake: "Sarsıntı başladı. Ne yapmalısın?",
  call112:
    "Acil durumda 112 yalnızca gerekli olduğunda ve güvenli koşullarda aranır. Bu tatbikatta arama yapılmaz.",
} as const;

/** Drill feedback exactly as HomeFlow builds it. */
export const DRILL_TEXT = {
  protect:
    "Doğru karar: Çök, baş ve boynunu koruyarak kapan, sağlam masa ayağına tutun. Sarsıntı bitene kadar korun.",
  window:
    "Tekrar düşünelim. Pencere ve camlardan uzak dur; sarsıntıda cam kırılabilir. Güvenli korunmayı seçebilirsin.",
  stairs:
    "Tekrar düşünelim. Sarsıntı sürerken merdivene veya çıkışa koşma; düşme ve düşen eşya riski vardır. Güvenli korunmayı seçebilirsin.",
  lift: "Tekrar düşünelim. Asansör arızalanabilir veya durabilir; sarsıntı sırasında asansöre binme. Güvenli korunmayı seçebilirsin.",
  ended: "Sarsıntı sona erdi. Şimdi kontrollü tahliyeyi planlayalım.",
  evacuate:
    "Sarsıntı bitti. Yetişkin yönlendirmesiyle açık çıkışa yürü; hasarlı alanlardan ve devrilebilecek eşyalardan uzak dur. Asansör kullanma.",
  return:
    "Tekrar düşünelim. Eşya almak için geri dönme, gaz/elektrik tesisatına dokunma. Yetişkin yönlendirmesiyle güvenli çıkışı kullan.",
  complete:
    "Sarsıntı sırasında korunmayı ve sonrasında güvenli çıkışı seçtin. Güvenkent’e yardım etmeye hazırsın!",
} as const;

export const HOME_HINTS = [
  "AFİ: Sağlam masaya yaklaş; planlı eğitim tatbikatını birlikte başlatalım.",
  "AFİ: Sarsıntı bitti. Yetişkin yönlendirmesiyle açık kapıya ve buluşma alanına gidelim.",
  "AFİ: Eşyaları gözlemle; ağır taşıma veya sabitleme işini yetişkine bildir.",
] as const;

const REPORTED =
  " Güvenli karar: yetişkine bildirdik. Uygulamayı yetkili kişi yapacak.";

const short = (id: string) => id.replace(/^home/, "").toLowerCase();

function build(earlier: ReadonlySet<string>): VoiceLine[] {
  const out: VoiceLine[] = [];
  const seen = new Set(earlier);
  const add = (id: string, speaker: Speaker, text: string) => {
    if (seen.has(text)) return;
    seen.add(text);
    out.push({
      id: `c3-${id}`,
      speaker,
      text,
      speak: text
        .replace(/^AFİ: /, "")
        .replace(
          /^Canlandırma: (.)/,
          (_, c: string) => `Canlandırma. ${c.toLocaleUpperCase("tr")}`,
        )
        .replace("gaz/elektrik", "gaz ve elektrik")
        .replace("112", "bir bir iki"),
      folder: "ch3",
    });
  };
  add("intro", "afi", HOME_TEXT.intro);
  add("safety", "narrator", HOME_SAFETY);
  add("q-risk", "afi", HOME_TEXT.riskQuestion);
  add("q-safe", "afi", HOME_TEXT.safeQuestion);
  for (const o of HOME_ITEMS) {
    const id = short(o.id);
    add(`detail-${id}`, "afi", o.detail);
    add(`right-${id}`, "afi", o.why + (o.risk ? REPORTED : ""));
    if (o.risk) {
      add(
        `wrong-${id}`,
        "afi",
        `Tekrar düşünelim. ${o.why} Ağır eşya taşıma veya tırmanma; bir yetişkine bildir.`,
      );
      add(`fix-${id}`, "narrator", o.fix);
    }
  }
  add("ready", "afi", HOME_TEXT.ready);
  add("quake", "narrator", HOME_TEXT.quake);
  add("protect", "afi", DRILL_TEXT.protect);
  add("wrong-window", "afi", DRILL_TEXT.window);
  add("wrong-stairs", "afi", DRILL_TEXT.stairs);
  add("wrong-lift", "afi", DRILL_TEXT.lift);
  add("ended", "narrator", DRILL_TEXT.ended);
  add("evacuate", "afi", DRILL_TEXT.evacuate);
  add("wrong-return", "afi", DRILL_TEXT.return);
  add("complete", "afi", DRILL_TEXT.complete);
  add("call112", "narrator", HOME_TEXT.call112);
  HOME_HINTS.forEach((h, i) => add(`hint-${i + 1}`, "afi", h));
  return out;
}

export function chapter3Lines(earlier: ReadonlySet<string>) {
  return build(earlier);
}
