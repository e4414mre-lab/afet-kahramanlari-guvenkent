#!/usr/bin/env python3
"""Place the chapter 5 ElevenLabs takes (one zip, entries named <generation id>.mp3) into the game.

    python3 scripts/import_chapter5_audio.py path/to/guvenkent-ch5-audio.zip [--music N]

Voice lines go to public/assets/audio/ch5/<id>.mp3, loudness-normalised like chapter 1.
Music takes are kept in audio-incoming/music/ for listening; --music N (1-4) turns take N
into the seamless forest loop at public/assets/audio/music/forest.mp3.
"""
import argparse, subprocess, sys, tempfile, zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from import_chapter1_audio import make_loop  # noqa: E402

# ElevenLabs generation id -> line id (flow m8iOGVW1MZpxnex1ycLb, 2026-12-17)
MATCH = {
 "sQ5laHpLnsOZjpIyh7N7": "c5-elif-intro",
 "eQq8TE7DLdsQQ1uctlou": "c5-afi-intro",
 "th0MvcEpXgd19UtBpjgm": "c5-safety",
 "YY9vh7Ew7DwPgdkFru8y": "c5-detail-embers",
 "xKSFsZ7kMD42JaNGj8HM": "c5-right-embers",
 "SJD8gkZa8WoIiIRQVLmA": "c5-wrong-embers",
 "5JUNyuRZEYEAkANxphh2": "c5-why-embers",
 "O0OW5qUVtGUBdrlFBBay": "c5-hint-embers-1",
 "CX2g945Uv5KhmtcqZRoT": "c5-hint-embers-2",
 "Rt08UtPRyBPeeazI7Ulp": "c5-hint-embers-3",
 "9LeiGrvoj5CiLZv19B8m": "c5-detail-brush",
 "viW7QHzJvpOB3ruYpcuX": "c5-right-brush",
 "TFeZshTzkCa81XAy4SEN": "c5-wrong-brush",
 "wx8iTqRJFv4YBKcDIn1f": "c5-why-brush",
 "YOfTagsLXilVRoZUw4hS": "c5-hint-brush-1",
 "EXXrnLgfAwI9vFpj0Tmw": "c5-hint-brush-2",
 "cUeUazZOV3vGcexXbwaY": "c5-hint-brush-3",
 "YKAkrIIL5qp3FsgC1tZs": "c5-detail-sign",
 "Sx1VmKJx285dwTDElfLC": "c5-right-sign",
 "MG4vLXb3Bi86T8xGdxlS": "c5-wrong-sign",
 "5rnBcHlaee6SqjM9jHdQ": "c5-why-sign",
 "tC8LE0InSYH3eAi9bByl": "c5-hint-sign-1",
 "NUXQYLIYlPooHbaDeWMf": "c5-hint-sign-2",
 "Vy8oNyuJKtH5sJh2XIYL": "c5-hint-sign-3",
 "dy3wG4SiZeLFKjMPpN6k": "c5-smoke",
 "clLkehipmRyfY5rGyla0": "c5-smoke-note",
 "Q3JC1anrmdOaf7Mi3gJw": "c5-right-smoke",
 "UQTqtcPGTHsIp3saKIBL": "c5-wrong-smoke",
 "N6A85ycyhIk3IXLUEfzx": "c5-hint-smoke",
 "pPE5kKyxmkOchef3BZv8": "c5-preparedness",
 "t5Ng02gkgSlYo7bjFWMt": "c5-run-before",
 "O2tNTbdNllG7tMPBzBi1": "c5-run-after",
 "dXfsFjY9HAlDdY7oBhZL": "c5-weather",
 "7F4lLIFWb1Tj9hlRswwd": "c5-result-routes",
 "aS30tfPnvXl6hg7uUzdX": "c5-result-maintenance",
 "WNLrLPbVACqfamQRAndK": "c5-result-watch",
 "Ce1EilqsXQUsGLo6OKF1": "c5-compare",
 "sgoqKbGajYARMyj5ag9S": "c5-complete",
 "uOkOU6FxJbonJlBfkGbh": "c5-hint-general-2",
 "3JPbrZMRg057i5g6qtap": "c5-hint-general-3",
 "99fFdrgOdahpOVFXGocb": "music-forest-1"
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
                normalise(raw, ROOT / "public" / "assets" / "audio" / "ch5" / f"{name}.mp3")
    missing = sorted(MATCH[g] for g in set(MATCH) - seen)
    print(f"placed {len(seen)} of {len(MATCH)}", "missing:", missing)
    if a.music:
        make_loop(ROOT / "audio-incoming" / "music" / f"music-forest-{a.music}.mp3",
                  ROOT / "public" / "assets" / "audio" / "music" / "forest.mp3")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
