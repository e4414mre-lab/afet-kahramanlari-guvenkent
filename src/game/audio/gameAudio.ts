/**
 * Chapter 1 and 2 sound: recorded or browser-read voice lines, synthesized effects and ambience.
 * Effects and ambience are generated with Web Audio, so they need no files. Everything follows
 * the player's settings, stays silent while the game is paused, and never blocks the game:
 * written dialogue always remains on screen.
 */
import { DEFAULT_SETTINGS, type Settings } from "../../lib/settings";
import type { SceneId, StoryQuest } from "../story";
import { classroomObject, type FindingState } from "../classroomData";
import { ASSIGN_TEXT, QUESTIONS, VERIFIED_TEXT } from "./chapter2Lines";
import {
  voiceLine as chapter1Line,
  clipPath,
  type Speaker,
  type VoiceLine,
} from "./voiceLines";

/** Scenes with recorded voice, music and ambience: chapter 1 and the chapter 2 classroom. */
const CHAPTER1: readonly SceneId[] = [
  "CitySquare",
  "TownHall",
  "SchoolClassroom",
  "Home",
  "GatheringPoint",
  "Flood",
  "CamlikForest",
  "Landslide",
  "Avalanche",
];

export type InspectionSound = {
  id: string;
  stage: FindingState | undefined;
  feedback: string;
  retry: boolean;
};
const INTRO: Partial<Record<SceneId, string>> = {
  CitySquare:
    "AFİ: Belediye kapısından başlayalım. Zemine dokunarak da yürüyebilirsin.",
  TownHall:
    "AFİ: Nesnelere dokunarak yaklaşabilir veya E / Enter ile inceleyebilirsin.",
};
const QUEST_ORDER: readonly StoryQuest[] = [
  "notStarted",
  "speakToMayor",
  "inspectCertificate",
  "reviewCityPlan",
  "goToSchool",
];
/** Background music per chapter-1 place; quiet so dialogue always sits on top. */
const MUSIC: Partial<Record<SceneId, string>> = {
  CitySquare: "/assets/audio/music/square.mp3",
  TownHall: "/assets/audio/music/hall.mp3",
  SchoolClassroom: "/assets/audio/music/classroom.mp3",
  Home: "/assets/audio/music/home.mp3",
  GatheringPoint: "/assets/audio/music/home.mp3",
  Flood: "/assets/audio/music/flood.mp3",
  CamlikForest: "/assets/audio/music/forest.mp3",
  Landslide: "/assets/audio/music/slope.mp3",
  Avalanche: "/assets/audio/music/winter.mp3",
};
const PLANNING_MUSIC = "/assets/audio/music/planning.mp3";
const MUSIC_LEVEL = 0.22;
const MUSIC_UNDER_VOICE = 0.09;
/** Browser-voice fallback shaping per speaker. */
const TTS: Record<Speaker, { pitch: number; rate: number }> = {
  afi: { pitch: 1.3, rate: 1.02 },
  mayor: { pitch: 1.1, rate: 0.95 }, // the mayor is a woman
  narrator: { pitch: 1, rate: 0.9 },
  hasan: { pitch: 0.8, rate: 0.88 },
  elif: { pitch: 1.05, rate: 0.95 },
  murat: { pitch: 0.9, rate: 0.92 },
  zeynep: { pitch: 1.0, rate: 0.95 },
};

class GameAudio {
  private ctx?: AudioContext;
  private sfx?: GainNode;
  private amb?: GainNode;
  private noise?: AudioBuffer;
  private settings: Settings = { ...DEFAULT_SETTINGS };
  private paused = false;
  private scene: SceneId | null = null;
  private visited = new Set<SceneId>();
  private ambienceNodes: AudioScheduledSourceNode[] = [];
  private ambienceTimer?: ReturnType<typeof setTimeout>;
  private ambienceScene: SceneId | null = null;
  private voice?: HTMLAudioElement;
  private music?: HTMLAudioElement;
  private musicPath = "";
  /** A track that replaces the scene music while a whole activity runs (day 3 in the town hall). */
  private musicOverride = "";
  private fades: ReturnType<typeof setInterval>[] = [];
  private missing = new Set<string>();
  private pendingLine?: string;
  private voiceTimer?: ReturnType<typeof setTimeout>;
  private queue: string[] = [];
  private inspected = "";
  private feedbackShown = "";
  private lastPage = "";
  private panelTexts: Record<string, string[]> = {};
  private tension = false;
  private panelTimers: Record<string, ReturnType<typeof setTimeout>> = {};

  constructor() {
    if (typeof window === "undefined") return;
    const unlock = () => this.unlock();
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock);
  }

  /** Browsers only allow sound after a user gesture; the first tap or key press opens it. */
  private unlock() {
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.sfx = this.ctx.createGain();
      this.amb = this.ctx.createGain();
      this.sfx.connect(this.ctx.destination);
      this.amb.connect(this.ctx.destination);
      const length = this.ctx.sampleRate * 4;
      this.noise = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      this.apply();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    if (this.pendingLine) {
      const page = this.pendingLine;
      this.pendingLine = undefined;
      this.speak(page);
    }
    if (!this.ambienceNodes.length) this.startAmbience();
    this.updateMusic();
  }

  configure(settings: Settings, paused: boolean) {
    this.settings = settings;
    this.paused = paused;
    this.apply();
  }

  private apply() {
    if (!this.settings.voice || this.paused) this.stopVoice();
    this.updateMusic();
    if (!this.ctx || !this.sfx || !this.amb) return;
    const t = this.ctx.currentTime;
    this.sfx.gain.setTargetAtTime(
      this.settings.effects && !this.paused ? 0.55 : 0,
      t,
      0.05,
    );
    const ambient = this.settings.ambience && !this.paused && this.inChapter1();
    this.amb.gain.setTargetAtTime(ambient ? 1 : 0, t, 0.3);
    if (ambient && this.ambienceScene !== this.scene) this.startAmbience();
  }

  private inChapter1() {
    return this.scene !== null && CHAPTER1.includes(this.scene);
  }

  enterScene(scene: SceneId) {
    const previous = this.scene;
    if (previous === scene) return;
    // Stop chapter-1 speech while still in the old scene, so later chapters' own narration is untouched.
    this.stopVoice();
    this.scene = scene;
    if (previous) this.door();
    this.lastPage = "";
    this.panelTexts = {};
    this.tension = false;
    this.startAmbience();
    this.apply();
    const intro = INTRO[scene];
    if (intro && !this.visited.has(scene)) {
      this.visited.add(scene);
      // Let the door and fade-in finish before the guide speaks.
      clearTimeout(this.voiceTimer);
      this.voiceTimer = setTimeout(
        () => this.speak(intro),
        previous ? 700 : 400,
      );
    }
  }

  questChanged(from: StoryQuest, to: StoryQuest) {
    if (QUEST_ORDER.indexOf(to) <= QUEST_ORDER.indexOf(from)) return;
    if (from === "inspectCertificate") this.stamp();
    else if (from === "reviewCityPlan") this.paper(0.5);
    this.chime();
  }

  /** Called whenever the visible dialogue page changes (null when it closes). */
  page(text: string | null) {
    // "No dialogue" while none was open is not a close; it must not cancel the arrival line.
    if ((text ?? "") === this.lastPage) return;
    const advanced = this.lastPage !== "" && text !== null;
    this.lastPage = text ?? "";
    if (text === null) {
      this.stopVoice();
      this.click(0.8);
      return;
    }
    if (advanced) this.click(1);
    const line = chapter1Line(text);
    if (!line || !this.inChapter1()) return;
    if (
      line.id === "certificate-offer" ||
      line.id === "plan-route" ||
      line.id.startsWith("journal-")
    )
      this.paper(0.9);
    if (line.speaker === "afi") this.chirp();
    clearTimeout(this.voiceTimer);
    this.voiceTimer = setTimeout(
      () => this.speak(text),
      line.speaker === "afi" ? 260 : 120,
    );
  }

  /** Chapter 2 inspection panel: description and question on opening, then each feedback. */
  inspection(state: InspectionSound | null) {
    if (!state) {
      // Closing can open AFİ's next dialogue in the same update; never cut that line off.
      if (this.inspected && this.lastPage === "") this.stopVoice();
      this.inspected = "";
      this.feedbackShown = "";
      return;
    }
    const object = classroomObject(state.id);
    if (!object) return;
    const question =
      object.kind === "safe"
        ? state.feedback
          ? undefined
          : QUESTIONS.safe
        : state.stage === "notFound"
          ? QUESTIONS.why
          : state.stage === "identified"
            ? QUESTIONS.what
            : undefined;
    if (state.id !== this.inspected) {
      this.inspected = state.id;
      this.feedbackShown = state.feedback;
      this.click(1);
      const intro =
        state.stage === "verifiedFixed" ? VERIFIED_TEXT : object.detail;
      this.speak(intro, ...(question ? [question] : []));
      return;
    }
    if (!state.feedback || state.feedback === this.feedbackShown) return;
    this.feedbackShown = state.feedback;
    if (state.retry) this.wrong();
    else if (state.feedback === ASSIGN_TEXT) this.paper(0.9);
    else if (object.kind === "risk" && state.feedback === object.adultFix)
      this.knock();
    else this.right();
    this.speak(state.feedback, ...(question && !state.retry ? [question] : []));
  }

  /**
   * A panel's voiced texts in reading order (chapter 3 onwards). Texts that newly appear are read
   * in order with a cue that fits them; an empty list means the panel closed.
   * During `tension` (the drill's shaking) the music steps aside for the scene's own rumble.
   */
  /** Day 3 planning (and the final activity after it) has its own calm music in the town hall. */
  setPlanningMusic(on: boolean) {
    const next = on ? PLANNING_MUSIC : "";
    if (next === this.musicOverride) return;
    this.musicOverride = next;
    this.updateMusic();
  }

  panel(texts: string[], tension = false, source = "main") {
    // React runs a panel's effect before the game's scene effect; wait for enterScene to settle.
    clearTimeout(this.panelTimers[source]);
    this.panelTimers[source] = setTimeout(
      () => this.applyPanel(source, texts, tension),
      0,
    );
  }

  private applyPanel(source: string, texts: string[], tension: boolean) {
    const before = this.panelTexts[source] ?? [];
    this.panelTexts[source] = texts;
    if (texts.length || before.length) this.setTension(tension);
    const fresh = texts.filter((t) => !before.includes(t));
    const closed = before.length > 0 && texts.length === 0;
    if (closed) {
      const othersOpen = Object.values(this.panelTexts).some((l) => l.length);
      if (this.lastPage === "" && !othersOpen) this.stopVoice();
      return;
    }
    const lines = fresh.filter((t) => chapter1Line(t));
    if (!lines.length) return;
    const first = chapter1Line(lines[0]) as VoiceLine;
    const id = first.id;
    if (/-(wrong)/.test(id)) this.wrong();
    else if (id.includes("-fix-")) this.knock();
    else if (id.endsWith("-complete")) this.chime();
    else if (/-(right|protect|evacuate)/.test(id)) this.right();
    else this.click(1);
    this.speak(lines[0], ...lines.slice(1));
  }

  private setTension(on: boolean) {
    if (on === this.tension) return;
    this.tension = on;
    this.updateMusicLevel();
    // The flood's rain and swollen river replace its calm ambience during the comparison runs.
    if (
      this.scene === "Flood" ||
      this.scene === "CamlikForest" ||
      this.scene === "Landslide" ||
      this.scene === "Avalanche"
    )
      this.startAmbience(true);
  }

  private updateMusicLevel() {
    if (!this.music) return;
    this.fade(
      this.music,
      this.tension ? 0 : this.voice ? MUSIC_UNDER_VOICE : MUSIC_LEVEL,
      this.tension ? 500 : 1500,
    );
  }

  // ---------- Voice ----------

  /** Speaks the lines one after another; a new call replaces whatever was queued. */
  private speak(text: string, ...then: string[]) {
    const line = chapter1Line(text);
    if (!line || !this.settings.voice || this.paused || !this.inChapter1())
      return;
    if (!this.ctx) {
      this.pendingLine = text;
      return;
    }
    this.stopVoice();
    // stopVoice() empties the queue, so set the follow-up lines only after it.
    this.queue = then;
    const path = clipPath(line);
    if (this.missing.has(path)) {
      this.readAloud(line);
      return;
    }
    const audio = new Audio(path);
    audio.volume = line.speaker === "narrator" ? 0.8 : 0.9;
    audio.addEventListener("error", () => {
      this.missing.add(path);
      if (this.voice === audio) this.readAloud(line);
    });
    this.voice = audio;
    // Duck the music while someone speaks, then bring it back.
    this.fadeMusic(MUSIC_UNDER_VOICE);
    audio.addEventListener("ended", () => {
      if (this.voice === audio) {
        this.voice = undefined;
        this.fadeMusic(MUSIC_LEVEL);
        this.next();
      }
    });
    audio.play().catch(() => {
      /* Blocked or missing: the error listener handles a missing file. */
    });
  }

  private next() {
    const following = this.queue.shift();
    if (!following) return;
    const rest = this.queue;
    clearTimeout(this.voiceTimer);
    this.voiceTimer = setTimeout(() => this.speak(following, ...rest), 280);
  }

  private readAloud(line: VoiceLine) {
    if (!("speechSynthesis" in window)) return;
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find((v) => v.lang.toLowerCase().startsWith("tr"));
    if (!voice) return;
    const u = new SpeechSynthesisUtterance(line.speak);
    u.lang = "tr-TR";
    u.voice = voice;
    u.pitch = TTS[line.speaker].pitch;
    u.rate = TTS[line.speaker].rate;
    u.volume = 0.8;
    u.onend = () => {
      this.fadeMusic(MUSIC_LEVEL);
      this.next();
    };
    window.speechSynthesis.cancel();
    this.fadeMusic(MUSIC_UNDER_VOICE);
    window.speechSynthesis.speak(u);
  }

  // ---------- Music ----------

  private musicWanted() {
    if (!this.ctx || !this.settings.music || this.paused || !this.scene)
      return undefined;
    const path = this.musicOverride || MUSIC[this.scene];
    return path && !this.missing.has(path) ? path : undefined;
  }

  private fade(
    el: HTMLAudioElement,
    to: number,
    ms: number,
    done?: () => void,
  ) {
    const from = el.volume;
    const start = performance.now();
    const id = setInterval(() => {
      const k = Math.min(1, (performance.now() - start) / ms);
      el.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k >= 1) {
        clearInterval(id);
        this.fades = this.fades.filter((f) => f !== id);
        done?.();
      }
    }, 40);
    this.fades.push(id);
  }

  private fadeMusic(level: number) {
    if (this.music) this.fade(this.music, this.tension ? 0 : level, 400);
  }

  private updateMusic() {
    const wanted = this.musicWanted();
    if (wanted === this.musicPath && this.music) return;
    const old = this.music;
    if (old) this.fade(old, 0, 700, () => old.pause());
    this.music = undefined;
    this.musicPath = wanted ?? "";
    if (!wanted) return;
    const el = new Audio(wanted);
    el.loop = true;
    el.volume = 0;
    this.music = el;
    // A missing track simply stays silent.
    el.play()
      .then(() =>
        this.fade(el, this.voice ? MUSIC_UNDER_VOICE : MUSIC_LEVEL, 1200),
      )
      .catch(() => {
        if (this.music === el) {
          this.music = undefined;
          this.musicPath = "";
          this.missing.add(wanted);
        }
      });
  }

  private stopVoice() {
    clearTimeout(this.voiceTimer);
    this.queue = [];
    if (this.voice) {
      this.voice.pause();
      this.voice = undefined;
      this.fadeMusic(MUSIC_LEVEL);
    }
    if (
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      this.inChapter1()
    )
      window.speechSynthesis.cancel();
  }

  // ---------- Effects ----------

  private ready() {
    return this.ctx &&
      this.sfx &&
      this.noise &&
      this.settings.effects &&
      !this.paused
      ? { ctx: this.ctx, out: this.sfx, noise: this.noise }
      : undefined;
  }

  private burst(
    out: AudioNode,
    at: number,
    filter: BiquadFilterType,
    freq: number,
    q: number,
    peak: number,
    decay: number,
  ) {
    const ctx = this.ctx as AudioContext,
      noise = this.noise as AudioBuffer;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    src.connect(f).connect(g).connect(out);
    src.start(at, Math.random() * 1.5, decay + 0.05);
  }

  private tone(
    out: AudioNode,
    at: number,
    type: OscillatorType,
    from: number,
    to: number,
    peak: number,
    length: number,
  ) {
    const ctx = this.ctx as AudioContext;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + length * 0.8);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.02, length / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + length + 0.05);
  }

  /** A soft step: stone in the square, wooden floor indoors. */
  footstep() {
    const r = this.ready();
    if (!r) return;
    const t = r.ctx.currentTime;
    const indoor =
      this.scene === "TownHall" ||
      this.scene === "SchoolClassroom" ||
      this.scene === "Home";
    const v = 0.75 + Math.random() * 0.25;
    this.burst(
      r.out,
      t,
      "bandpass",
      (indoor ? 700 : 1500) * (0.9 + Math.random() * 0.2),
      1.1,
      0.2 * v,
      0.075,
    );
    this.tone(r.out, t, "sine", indoor ? 150 : 110, 70, 0.16 * v, 0.09);
  }

  click(level: number) {
    const r = this.ready();
    if (!r) return;
    this.tone(r.out, r.ctx.currentTime, "sine", 1100, 900, 0.07 * level, 0.06);
  }

  private chirp() {
    const r = this.ready();
    if (!r) return;
    const t = r.ctx.currentTime;
    this.tone(r.out, t, "triangle", 880, 1320, 0.08, 0.09);
    this.tone(r.out, t + 0.1, "triangle", 1175, 1760, 0.07, 0.1);
  }

  private right() {
    const r = this.ready();
    if (!r) return;
    const t = r.ctx.currentTime;
    this.tone(r.out, t, "triangle", 659.25, 659.25, 0.1, 0.18);
    this.tone(r.out, t + 0.1, "triangle", 987.77, 987.77, 0.1, 0.3);
  }

  /** A soft, non-scolding "try again". */
  private wrong() {
    const r = this.ready();
    if (!r) return;
    const t = r.ctx.currentTime;
    this.tone(r.out, t, "sine", 392, 370, 0.09, 0.16);
    this.tone(r.out, t + 0.14, "sine", 330, 311, 0.08, 0.24);
  }

  /** An adult quietly fixing something: two knocks, then a small chime. */
  private knock() {
    const r = this.ready();
    if (!r) return;
    const t = r.ctx.currentTime;
    for (const at of [0, 0.22]) {
      this.tone(r.out, t + at, "sine", 180, 90, 0.3, 0.12);
      this.burst(r.out, t + at, "bandpass", 1200, 1.5, 0.12, 0.05);
    }
    this.tone(r.out, t + 0.5, "triangle", 1046.5, 1046.5, 0.07, 0.4);
  }

  private chime() {
    const r = this.ready();
    if (!r) return;
    const t = r.ctx.currentTime + 0.05;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      this.tone(r.out, t + i * 0.09, "triangle", f, f, 0.09, 0.55),
    );
  }

  private paper(level: number) {
    const r = this.ready();
    if (!r) return;
    const t = r.ctx.currentTime;
    for (let i = 0; i < 4; i++)
      this.burst(
        r.out,
        t + i * 0.045 + Math.random() * 0.02,
        "highpass",
        2500 + Math.random() * 2000,
        0.7,
        0.09 * level,
        0.08,
      );
  }

  private stamp() {
    const r = this.ready();
    if (!r) return;
    const t = r.ctx.currentTime;
    this.tone(r.out, t, "sine", 160, 55, 0.35, 0.18);
    this.burst(r.out, t, "lowpass", 900, 0.8, 0.25, 0.08);
  }

  private door() {
    const r = this.ready();
    if (!r) return;
    const t = r.ctx.currentTime;
    this.burst(r.out, t, "bandpass", 500, 0.6, 0.12, 0.35);
    this.tone(r.out, t + 0.22, "sine", 120, 60, 0.28, 0.2);
    this.burst(r.out, t + 0.22, "lowpass", 700, 0.7, 0.18, 0.09);
  }

  // ---------- Ambience ----------

  private stopAmbience() {
    clearTimeout(this.ambienceTimer);
    for (const n of this.ambienceNodes) {
      try {
        n.stop();
      } catch {
        /* already stopped */
      }
    }
    this.ambienceNodes = [];
    this.ambienceScene = null;
  }

  private loop(
    filter: BiquadFilterType,
    freq: number,
    q: number,
    level: number,
  ) {
    const ctx = this.ctx as AudioContext;
    const src = ctx.createBufferSource();
    src.buffer = this.noise as AudioBuffer;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = level;
    src
      .connect(f)
      .connect(g)
      .connect(this.amb as GainNode);
    src.start();
    this.ambienceNodes.push(src);
    return g;
  }

  private startAmbience(rebuild = false) {
    if (!this.ctx || !this.amb || !this.noise) return;
    if (
      !rebuild &&
      this.ambienceScene === this.scene &&
      this.ambienceNodes.length
    )
      return;
    this.stopAmbience();
    if (!this.inChapter1()) return;
    this.ambienceScene = this.scene;
    const ctx = this.ctx;
    const outdoors = this.scene;
    if (this.scene === "CitySquare" || this.scene === "GatheringPoint") {
      this.loop("lowpass", 380, 0.5, 0.05); // breeze and distant town murmur
      if (this.scene === "CitySquare") {
        const fountain = this.loop("bandpass", 2600, 0.6, 0.016);
        const lfo = ctx.createOscillator();
        const depth = ctx.createGain();
        lfo.frequency.value = 0.27;
        depth.gain.value = 0.006;
        lfo.connect(depth).connect(fountain.gain);
        lfo.start();
        this.ambienceNodes.push(lfo);
      } else this.loop("highpass", 5000, 0.4, 0.006); // leaves in the courtyard trees
      const birds = () => {
        if (this.ambienceScene !== outdoors) return;
        const t = ctx.currentTime;
        const base = 2600 + Math.random() * 1400;
        const notes = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < notes; i++)
          this.tone(
            this.amb as GainNode,
            t + i * 0.13,
            "sine",
            base,
            base * 1.35,
            0.025,
            0.09,
          );
        this.ambienceTimer = setTimeout(birds, 2500 + Math.random() * 5000);
      };
      this.ambienceTimer = setTimeout(birds, 1500);
    } else if (this.scene === "Avalanche") {
      const blizzard = this.tension;
      // A still, cold mountain: a thin high wind over the ridge and the soft hush of snow; during
      // the comparison runs the wind rises, snow blows and a distant low rumble comes now and then.
      const wind = this.loop("bandpass", 1200, 1.2, blizzard ? 0.04 : 0.015);
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = blizzard ? 0.27 : 0.07;
      depth.gain.value = blizzard ? 0.02 : 0.008;
      lfo.connect(depth).connect(wind.gain);
      lfo.start();
      this.ambienceNodes.push(lfo);
      this.loop("lowpass", 250, 0.5, blizzard ? 0.04 : 0.02);
      if (blizzard) {
        this.loop("highpass", 4000, 0.5, 0.03); // blowing snow
        const rumble = () => {
          if (this.ambienceScene !== "Avalanche" || !this.tension) return;
          this.burst(
            this.amb as GainNode,
            ctx.currentTime,
            "lowpass",
            80,
            0.7,
            0.05,
            3.5,
          );
          this.ambienceTimer = setTimeout(rumble, 15000 + Math.random() * 9000);
        };
        this.ambienceTimer = setTimeout(rumble, 8000);
      } else {
        // A crow far off and the creak of snow under boots at the welcome area.
        const calls = () => {
          if (this.ambienceScene !== "Avalanche" || this.tension) return;
          const t0 = ctx.currentTime;
          if (Math.random() < 0.4) {
            for (let i = 0; i < 2; i++)
              this.burst(
                this.amb as GainNode,
                t0 + i * 0.35,
                "bandpass",
                900,
                3,
                0.018,
                0.18,
              );
          } else {
            for (let i = 0; i < 3; i++)
              this.burst(
                this.amb as GainNode,
                t0 + i * 0.45,
                "bandpass",
                2500,
                2,
                0.012,
                0.12,
              );
          }
          this.ambienceTimer = setTimeout(calls, 4000 + Math.random() * 6000);
        };
        this.ambienceTimer = setTimeout(calls, 2500);
      }
    } else if (this.scene === "Landslide") {
      const heavy = this.tension;
      // The slope after rain: a light drizzle and water trickling down the drain; during the
      // comparison runs heavy rain, runoff and, now and then, a distant low rumble of loose soil.
      this.loop("highpass", 3000, 0.5, heavy ? 0.045 : 0.014);
      const runoff = this.loop("bandpass", 900, 0.8, heavy ? 0.035 : 0.015);
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = heavy ? 0.3 : 0.12;
      depth.gain.value = heavy ? 0.012 : 0.005;
      lfo.connect(depth).connect(runoff.gain);
      lfo.start();
      this.ambienceNodes.push(lfo);
      if (heavy) {
        this.loop("bandpass", 1400, 0.6, 0.025); // drops on stones
        const rumble = () => {
          if (this.ambienceScene !== "Landslide" || !this.tension) return;
          this.burst(
            this.amb as GainNode,
            ctx.currentTime,
            "lowpass",
            90,
            0.7,
            0.06,
            3.2,
          );
          this.ambienceTimer = setTimeout(rumble, 14000 + Math.random() * 9000);
        };
        this.ambienceTimer = setTimeout(rumble, 7000);
      } else {
        // Drips from leaves and a bird that dares to sing between showers.
        const drips = () => {
          if (this.ambienceScene !== "Landslide" || this.tension) return;
          const t0 = ctx.currentTime;
          if (Math.random() < 0.3) {
            const base = 2600 + Math.random() * 900;
            for (let i = 0; i < 3; i++)
              this.tone(
                this.amb as GainNode,
                t0 + i * 0.12,
                "sine",
                base,
                base * 1.25,
                0.016,
                0.08,
              );
          } else
            this.tone(
              this.amb as GainNode,
              t0,
              "sine",
              1500 + Math.random() * 500,
              700,
              0.02,
              0.06,
            );
          this.ambienceTimer = setTimeout(drips, 1200 + Math.random() * 3000);
        };
        this.ambienceTimer = setTimeout(drips, 1000);
      }
    } else if (this.scene === "Flood") {
      const storm = this.tension;
      // The stream below the square: a steady wash that swells during the rain runs.
      const river = this.loop("bandpass", 650, 0.7, storm ? 0.05 : 0.022);
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 0.18;
      depth.gain.value = storm ? 0.012 : 0.006;
      lfo.connect(depth).connect(river.gain);
      lfo.start();
      this.ambienceNodes.push(lfo);
      if (storm) {
        this.loop("highpass", 3200, 0.5, 0.05); // heavy rain hiss
        this.loop("bandpass", 1300, 0.6, 0.03); // drops on roofs and stones
        const thunder = () => {
          if (this.ambienceScene !== "Flood" || !this.tension) return;
          this.burst(
            this.amb as GainNode,
            ctx.currentTime,
            "lowpass",
            140,
            0.7,
            0.09,
            2.6,
          );
          this.ambienceTimer = setTimeout(
            thunder,
            12000 + Math.random() * 10000,
          );
        };
        this.ambienceTimer = setTimeout(thunder, 5000);
      } else {
        this.loop("lowpass", 380, 0.5, 0.035); // breeze
        const birds = () => {
          if (this.ambienceScene !== "Flood" || this.tension) return;
          const t0 = ctx.currentTime;
          const base = 2400 + Math.random() * 1200;
          for (let i = 0; i < 3; i++)
            this.tone(
              this.amb as GainNode,
              t0 + i * 0.14,
              "sine",
              base,
              base * 1.3,
              0.02,
              0.09,
            );
          this.ambienceTimer = setTimeout(birds, 3500 + Math.random() * 6000);
        };
        this.ambienceTimer = setTimeout(birds, 2000);
      }
    } else if (this.scene === "CamlikForest") {
      const windy = this.tension;
      // Wind in the pines: a soft wash that breathes; dry gusts during the comparison runs.
      const pines = this.loop("bandpass", 900, 0.5, windy ? 0.035 : 0.018);
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = windy ? 0.23 : 0.09;
      depth.gain.value = windy ? 0.025 : 0.01;
      lfo.connect(depth).connect(pines.gain);
      lfo.start();
      this.ambienceNodes.push(lfo);
      this.loop("lowpass", 300, 0.5, windy ? 0.04 : 0.025);
      if (!windy) {
        // Birdsong by day and a woodpecker now and then.
        const birds = () => {
          if (this.ambienceScene !== "CamlikForest" || this.tension) return;
          const t0 = ctx.currentTime;
          if (Math.random() < 0.25) {
            for (let i = 0; i < 6; i++)
              this.burst(
                this.amb as GainNode,
                t0 + i * 0.07,
                "bandpass",
                1800,
                6,
                0.02,
                0.03,
              );
          } else {
            const base = 3000 + Math.random() * 1500;
            for (let i = 0; i < 4; i++)
              this.tone(
                this.amb as GainNode,
                t0 + i * 0.11,
                "sine",
                base,
                base * 0.8,
                0.018,
                0.08,
              );
          }
          this.ambienceTimer = setTimeout(birds, 3000 + Math.random() * 5000);
        };
        this.ambienceTimer = setTimeout(birds, 1500);
      }
    } else if (this.scene === "Home") {
      this.loop("lowpass", 200, 0.5, 0.028); // quiet flat
      // The refrigerator's soft hum in the next room.
      const hum = ctx.createOscillator();
      const humGain = ctx.createGain();
      hum.frequency.value = 100;
      humGain.gain.value = 0.004;
      hum.connect(humGain).connect(this.amb as GainNode);
      hum.start();
      this.ambienceNodes.push(hum);
      // Now and then a car passes in the street below.
      const car = () => {
        if (this.ambienceScene !== "Home") return;
        const t = ctx.currentTime;
        const src = ctx.createBufferSource();
        src.buffer = this.noise as AudioBuffer;
        const f = ctx.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = 500;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.02, t + 1.6);
        g.gain.linearRampToValueAtTime(0, t + 3.6);
        src
          .connect(f)
          .connect(g)
          .connect(this.amb as GainNode);
        src.start(t);
        src.stop(t + 3.7);
        this.ambienceTimer = setTimeout(car, 9000 + Math.random() * 12000);
      };
      this.ambienceTimer = setTimeout(car, 4000);
    } else if (this.scene === "SchoolClassroom") {
      this.loop("lowpass", 260, 0.5, 0.03); // room tone
      // Children chatting quietly in the corridor, rising and falling slowly.
      const murmur = this.loop("bandpass", 520, 1.2, 0.012);
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 0.11;
      depth.gain.value = 0.006;
      lfo.connect(depth).connect(murmur.gain);
      lfo.start();
      this.ambienceNodes.push(lfo);
      const clock = () => {
        if (this.ambienceScene !== "SchoolClassroom") return;
        this.burst(
          this.amb as GainNode,
          ctx.currentTime,
          "bandpass",
          2600,
          4,
          0.02,
          0.025,
        );
        this.ambienceTimer = setTimeout(clock, 1000);
      };
      this.ambienceTimer = setTimeout(clock, 700);
    } else {
      this.loop("lowpass", 240, 0.5, 0.03); // quiet room tone
      let tock = false;
      const clock = () => {
        if (this.ambienceScene !== "TownHall") return;
        this.burst(
          this.amb as GainNode,
          ctx.currentTime,
          "bandpass",
          tock ? 2200 : 2900,
          4,
          0.035,
          0.03,
        );
        tock = !tock;
        this.ambienceTimer = setTimeout(clock, 1000);
      };
      this.ambienceTimer = setTimeout(clock, 600);
    }
  }
}

export const gameAudio = new GameAudio();
