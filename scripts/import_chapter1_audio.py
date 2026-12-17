#!/usr/bin/env python3
"""Place the chapter 1 ElevenLabs downloads into the game.

The downloads keep ElevenLabs' own file names (prompt start + creation time), which this
script maps to voice-line ids. Run it from the repo root after uploading the .mp3 files
anywhere in the repo:

    python3 scripts/import_chapter1_audio.py

Voice lines go to public/assets/audio/ch1/<id>.mp3 (loudness-normalised when ffmpeg is
available). Music takes go to audio-incoming/music/<take>.mp3 for review; the chosen
take is turned into a seamless loop at public/assets/audio/music/{square,hall}.mp3 with --music.
"""
import argparse, re, shutil, subprocess, sys, unicodedata
from pathlib import Path

# "<first prompt word>|<HHMMSS>" -> line id; built from the ElevenLabs flow of 2026-12-02
# (mayor lines re-recorded with a female voice on 2026-12-17).
MATCH = {
 "Bele|210741": "intro-square",
 "Nesn|211540": "intro-hall",
 "Meyda|211606": "hint-notStarted-1",
 "Saat|211552": "hint-notStarted-2",
 "S|211553": "hint-notStarted-3",
 "Yeni|211619": "hint-speakToMayor-1",
 "Turk|211554": "hint-speakToMayor-2",
 "B|211603": "hint-speakToMayor-3",
 "Bas|211602": "hint-inspectCertificate-1",
 "Ahsap|211613": "hint-inspectCertificate-2",
 "G|211612": "hint-inspectCertificate-3",
 "Gide|211621": "hint-reviewCityPlan-1",
 "Solda|211613": "hint-reviewCityPlan-2",
 "K|211621": "hint-reviewCityPlan-3",
 "Artk|211623": "hint-goToSchool-1",
 "Icer|211624": "hint-goToSchool-2",
 "M|211632": "hint-goToSchool-3",
 "Hos|161044": "mayor-welcome-1",
 "Cocuk|161044": "mayor-welcome-2",
 "Hos|161056": "mayor-again",
 "Hos|161047": "mayor-again",
 "Cocuk|161056": "mayor-welcome-2",
 "Guvenken|211649": "certificate-offer",
 "Once|211654": "certificate-early",
 "Temsi|211659": "certificate-done",
 "Guven|211700": "plan-route",
 "Once|211700": "plan-early",
 "Guven|211717": "school-arrived",
 "Ilk|211727": "school-early",
 "Ev|211721": "home-locked",
 "Gorev|211721": "journal-notStarted",
 "Gorev|211751": "journal-speakToMayor",
 "Gorev|211739": "journal-inspectCertificate",
 "Gorev|211728": "journal-reviewCityPlan",
 "Gorev|211729": "journal-goToSchool",
 "Gentle|211922": "music-square-1",
 "Gentle|211815": "music-square-2",
 "Gentle|211913": "music-square-3",
 "Gentle|211904": "music-square-4",
 "Calm|211843": "music-hall-1",
 "Calm|211856": "music-hall-2",
 "Calm|211949": "music-hall-3",
 "Calm|211851": "music-hall-4"
}

ROOT = Path(__file__).resolve().parent.parent
NAME = re.compile(r"ElevenLabs_audio_elevenlabs-(?:v4_\[[^\]]*\][ _]([^\W_]+)|music-v2-5_([^\W_]+)).*?T(\d\d)\D(\d\d)\D(\d\d)", re.I)


def ascii_name(name: str) -> str:
    """ElevenLabs' plain file name drops "ı" and strips other Turkish marks ("Hoş" -> "Hos")."""
    name = name.replace("ı", "")
    return "".join(c for c in unicodedata.normalize("NFKD", name) if not unicodedata.combining(c))


def key(name: str):
    m = NAME.search(ascii_name(name))
    if not m:
        return None
    word = m.group(1) or m.group(2)
    return f"{word}|{m.group(3)}{m.group(4)}{m.group(5)}"


def place(src: Path, dst: Path, normalise: bool):
    dst.parent.mkdir(parents=True, exist_ok=True)
    if normalise and shutil.which("ffmpeg"):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                        "-ar", "44100", "-ac", "1", "-b:a", "96k", str(dst)], check=True)
    else:
        shutil.copyfile(src, dst)


def make_loop(src: Path, dst: Path):
    """Equal-power crossfade of the last 4 s over the first 4 s, so the track loops without a seam."""
    import numpy as np

    sr, x = 44100, 4 * 44100
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(src), "-f", "f32le", "-ac", "2", "-ar", str(sr), "-"],
                         capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).reshape(-1, 2)
    t = np.linspace(0, np.pi / 2, x)[:, None]
    loop = np.concatenate([a[:x] * np.sin(t) + a[-x:] * np.cos(t), a[x:-x]]).astype(np.float32)
    dst.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ac", "2", "-ar", str(sr), "-i", "-",
                    "-af", "loudnorm=I=-20:TP=-2:LRA=11", "-b:a", "112k", str(dst)], input=loop.tobytes(), check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--music", nargs=2, metavar=("SQUARE_TAKE", "HALL_TAKE"),
                    help="e.g. --music music-square-2 music-hall-1")
    ap.add_argument("--keep", action="store_true", help="do not delete the uploaded originals")
    args = ap.parse_args()
    found, unknown = {}, []
    for f in ROOT.rglob("ElevenLabs_audio_*.mp3"):
        if "node_modules" in f.parts:
            continue
        k = key(f.name)
        if k in MATCH:
            found[MATCH[k]] = f
        else:
            unknown.append(f.name)
    for line_id, f in sorted(found.items()):
        if line_id.startswith("music-"):
            place(f, ROOT / "audio-incoming" / "music" / f"{line_id}.mp3", False)
        else:
            place(f, ROOT / "public/assets/audio/ch1" / f"{line_id}.mp3", True)
    if args.music:
        for place_name, take in zip(("square", "hall"), args.music):
            src = ROOT / "audio-incoming" / "music" / f"{take}.mp3"
            make_loop(src, ROOT / "public/assets/audio/music" / f"{place_name}.mp3")
    if not args.keep:
        for f in found.values():
            f.unlink()
    missing = sorted(set(MATCH.values()) - set(found))
    print(f"placed {len(found)} of {len(MATCH)}")
    if missing:
        print("missing:", ", ".join(missing))
    if unknown:
        print("unrecognised:", ", ".join(unknown))
    return 0 if found else 1


if __name__ == "__main__":
    sys.exit(main())
