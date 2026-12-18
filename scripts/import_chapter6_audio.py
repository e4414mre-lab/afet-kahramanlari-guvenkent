#!/usr/bin/env python3
"""Place the chapter 6 ElevenLabs takes (one zip, entries named <generation id>.mp3) into the game.

    python3 scripts/import_chapter6_audio.py path/to/guvenkent-ch6-audio.zip [--music N]

Voice lines go to public/assets/audio/ch6/<id>.mp3, loudness-normalised like chapter 1.
Music takes are kept in audio-incoming/music/ for listening; --music N (1-4) turns take N
into the seamless slope loop at public/assets/audio/music/slope.mp3.
"""
import argparse, subprocess, sys, tempfile, zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from import_chapter1_audio import make_loop  # noqa: E402

# ElevenLabs generation id -> line id (flow m8iOGVW1MZpxnex1ycLb, 2026-12-19)
MATCH = {
 "bAJfYoiyaQ7DZaxeju75": "c6-murat-intro",
 "FPrySi5h3YXEMFWn6CbS": "c6-afi-intro",
 "K6tOIVdtHoW0QTNN2HK9": "c6-safety",
 "YBXuJuLj1JHu85JeXDoc": "c6-detail-crack",
 "E0WiBQds2KT9kyoGmKaL": "c6-right-crack",
 "bI87pdKWNER9W3KPJVsE": "c6-wrong-crack",
 "PUcnIvpMUofQDPbGrO07": "c6-why-crack",
 "4OF6zz1drKHOjHvedi1u": "c6-hint-crack-1",
 "nmV0qcLvoqhJiPSjF7fN": "c6-hint-crack-2",
 "P0mTEZVbtGGw2GSvSRvB": "c6-hint-crack-3",
 "Y9TD8BJZztdQ1pCNLEMw": "c6-detail-house",
 "tImrA9zREZaEWnNg1VP6": "c6-right-house",
 "Qxb0UKL6LnDSV1ejDapy": "c6-wrong-house",
 "XHd8za0n02dq2U6G1SZz": "c6-why-house",
 "FdnU9tJkxp73fpdSDrcd": "c6-hint-house-1",
 "isuacwZrHAsxB7mfhICi": "c6-hint-house-2",
 "Q8VR3LmZ9bQoiGOGS58d": "c6-hint-house-3",
 "4Y10K2MI2ZxgxMAFaWJt": "c6-detail-drain",
 "JOGOtk5Ty3Ic0w3aBEdb": "c6-right-drain",
 "BNVyszbx7F2rHdiJm1HW": "c6-wrong-drain",
 "9I2MuZf6PudJMlsGvzMv": "c6-why-drain",
 "BA2tP29sqG7BPOLx5EcZ": "c6-hint-drain-1",
 "ABW9cYGz14q7NMQM7S5c": "c6-hint-drain-2",
 "0Dz5Adhuo18QlfUCd5aT": "c6-hint-drain-3",
 "4Tdwn8pclIgvBhkCSdrq": "c6-gate",
 "p2lQ5eEXJzynSpEK6Kxe": "c6-preparedness",
 "YL5V0pJGbOaJJj8DWopZ": "c6-run-before",
 "CiXhgKEF4RkxYdU8RJYJ": "c6-run-after",
 "7Y4fkB4YVskyARzY1VWQ": "c6-conditions",
 "IcNfFgWe42UkZjs043ws": "c6-result-survey",
 "AeJ5RhoeCktYcy4L1Kwd": "c6-result-engineering",
 "OcSKfxX3QYOKmohzNveh": "c6-result-warning",
 "6DaK9AzHgzTOMREi1fSg": "c6-compare",
 "WN9TqHzSptVKiitnyaJX": "c6-complete",
 "BiD5wH3qSjzTENPLXHaF": "c6-hint-general-2",
 "wkXhx0znQoCwqWYUi658": "c6-hint-general-3",
 "RABHgghtZDq0LKZZgzAm": "music-slope-1"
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
                normalise(raw, ROOT / "public" / "assets" / "audio" / "ch6" / f"{name}.mp3")
    missing = sorted(MATCH[g] for g in set(MATCH) - seen)
    print(f"placed {len(seen)} of {len(MATCH)}", "missing:", missing)
    if a.music:
        make_loop(ROOT / "audio-incoming" / "music" / f"music-slope-{a.music}.mp3",
                  ROOT / "public" / "assets" / "audio" / "music" / "slope.mp3")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
