#!/usr/bin/env python3
"""Place the chapter 7 ElevenLabs takes (one zip, entries named <generation id>.mp3) into the game.

    python3 scripts/import_chapter7_audio.py path/to/guvenkent-ch7-audio.zip [--music N]

Voice lines go to public/assets/audio/ch7/<id>.mp3, loudness-normalised like chapter 1.
Music takes are kept in audio-incoming/music/ for listening; --music N (1-4) turns take N
into the seamless winter loop at public/assets/audio/music/winter.mp3.
"""
import argparse, subprocess, sys, tempfile, zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from import_chapter1_audio import make_loop  # noqa: E402

# ElevenLabs generation id -> line id (flow m8iOGVW1MZpxnex1ycLb, 2026-12-19)
MATCH = {
 "lS2EKUiEhQJ7aiGlbI2u": "c7-zeynep-intro",
 "mJKHEfK7X7JxnCBJiJ6a": "c7-afi-intro",
 "8TaU7GIdw4vzh8YLg59S": "c7-safety",
 "22j8PAPxzqWfL7YgJ5oF": "c7-detail-road",
 "i9nSaJBbyhn15HATYgra": "c7-right-road",
 "S0YTqE4AcxA5JXxTdRhg": "c7-wrong-road",
 "tLKf2bGcffTbBrU3TqCn": "c7-why-road",
 "XJQqyxhgdzn8DZBsbKlf": "c7-hint-road-1",
 "snvXrM63MQJ0TjzciLMJ": "c7-hint-road-2",
 "8YHkb8aTMmdY5c1EwnEg": "c7-hint-road-3",
 "FNb8Sf27SjAoT85XO7wn": "c7-detail-slope",
 "fZ3G2HuZHiBVyfyQbuOx": "c7-right-slope",
 "6PmdfMAL6u6uh6k2zfM7": "c7-wrong-slope",
 "JnUcOvJ7krrGvZoO0g5v": "c7-why-slope",
 "hH5G47qHoJlK5eh0fnux": "c7-hint-slope-1",
 "VfxICljTOQsFIrttETeG": "c7-hint-slope-2",
 "huWwHgMYg8EKOdEECHqb": "c7-hint-slope-3",
 "Qp9hJ0xiK8Pc1oj1ZoTf": "c7-detail-sign",
 "31WajFOQ5lRu26ofMW09": "c7-right-sign",
 "WX2janEcRX0xJPfURvwQ": "c7-wrong-sign",
 "9CFl25cbqHtUE0IXQLL8": "c7-why-sign",
 "Q7MFLkAPSbFgUY0SR393": "c7-hint-sign-1",
 "N1e3nKpmhDG7x6u2x4v6": "c7-hint-sign-2",
 "DVsZ9PhWkuaSdcryOh1w": "c7-hint-sign-3",
 "2aqQlLnm9hEabzHQ4oNj": "c7-preparedness",
 "g6pHw08basmKRgPeLYZ6": "c7-run-before",
 "nVaiaxB3vTTzfs07cexw": "c7-run-after",
 "A2hmyg5RJ5smM8YxBCSS": "c7-conditions",
 "ChmqMGmIbgNRBcXbcRGx": "c7-result-monitoring",
 "xq6WFYRVRQ8aDIoBzhvS": "c7-result-closure",
 "KpPwAQa3a4V69lHMH8yi": "c7-result-education",
 "Z5NuyGUUlPJQqH1vcSn6": "c7-compare",
 "DAXbeiMIdK9X788G8nRH": "c7-complete",
 "b5GxIPTClHwE8ws74BFU": "c7-hint-general-3",
 "qCJDHaA9FCWYzIJOmUEI": "music-winter-1"
}
ROOT = Path(__file__).resolve().parent.parent


def normalise(src: Path, dst: Path):
    dst.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(src), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-ac", "1", "-ar", "44100", "-b:a", "96k", str(dst)], check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("zip")
    ap.add_argument("--music", type=int, choices=[1])
    a = ap.parse_args()
    seen = set()
    with zipfile.ZipFile(a.zip) as z, tempfile.TemporaryDirectory() as tmp:
        for info in z.infolist():
            gen = Path(info.filename).stem
            name = MATCH.get(gen)
            if not name:
                print("skip", info.filename)
                continue
            seen.add(gen)
            raw = Path(tmp) / info.filename
            raw.write_bytes(z.read(info))
            if name.startswith("music-"):
                dst = ROOT / "audio-incoming" / "music" / f"{name}.mp3"
                dst.parent.mkdir(parents=True, exist_ok=True)
                dst.write_bytes(raw.read_bytes())
            else:
                normalise(raw, ROOT / "public" / "assets" / "audio" / "ch7" / f"{name}.mp3")
    missing = sorted(MATCH[g] for g in set(MATCH) - seen)
    print(f"placed {len(seen)} of {len(MATCH)}", "missing:", missing)
    if a.music:
        make_loop(ROOT / "audio-incoming" / "music" / f"music-winter-{a.music}.mp3",
                  ROOT / "public" / "assets" / "audio" / "music" / "winter.mp3")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
