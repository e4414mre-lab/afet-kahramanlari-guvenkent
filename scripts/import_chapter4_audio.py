#!/usr/bin/env python3
"""Place the chapter 4 ElevenLabs takes (one zip, entries named <generation id>.mp3) into the game.

    python3 scripts/import_chapter4_audio.py path/to/guvenkent-ch4-audio.zip [--music N]

Voice lines go to public/assets/audio/ch4/<id>.mp3, loudness-normalised like chapter 1.
Music takes are kept in audio-incoming/music/ for listening; --music N (1-4) turns take N
into the seamless flood loop at public/assets/audio/music/flood.mp3.
"""
import argparse, subprocess, sys, tempfile, zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from import_chapter1_audio import make_loop  # noqa: E402

# ElevenLabs generation id -> line id (flow m8iOGVW1MZpxnex1ycLb, 2026-12-17)
MATCH = {
 "UKDaUGVMaxY8YmKiQ7Pp": "c4-regions",
 "cItE84W9NxKuDfKrsMeC": "c4-hasan-intro",
 "lw6UUApK1EUif6c7xAXP": "c4-afi-intro",
 "wFCpGuABAUaysDA8lGG9": "c4-safety",
 "iDV1HGuGz3yKgUGSSthL": "c4-detail-storage",
 "gPGf1Jv9EUdbmOZ48E65": "c4-right-storage",
 "AJdReiHZZSWz9hQUAHOa": "c4-wrong-storage",
 "CLviT7A6lbXKN9xrJa4r": "c4-why-storage",
 "rHNjt8wUlTljhGInEE7K": "c4-hint-storage-1",
 "VIm86WxXC2Oc7hyDD7Lj": "c4-hint-storage-2",
 "MSpugkeBFAe0yRXblOm7": "c4-hint-storage-3",
 "5SPir0nQakeZep4hx9OY": "c4-detail-drain",
 "jfb3Mp7nbB5nuhjv3ize": "c4-right-drain",
 "219fjumzentV8r1VlngR": "c4-wrong-drain",
 "2eSLCYjfAVGTAVoBoIYF": "c4-why-drain",
 "JMe30bYzHbr0pYP3mpan": "c4-hint-drain-1",
 "6B5EqPZS5QKmWi3g2eOC": "c4-hint-drain-2",
 "StalKvo05z2X1mBkIINw": "c4-hint-drain-3",
 "Xesv28PpqibnyGBHqGAI": "c4-detail-bridge",
 "7z44p0d04SPh6zNV2wi0": "c4-right-bridge",
 "ydkQ6A4Ze13wn50VL1jZ": "c4-wrong-bridge",
 "EbOos8x91s6UOnvH8GDo": "c4-why-bridge",
 "0gstrJzBH9VAYOMs6Mmu": "c4-hint-bridge-1",
 "gAGFmlx7G29EsmmbQW8G": "c4-hint-bridge-2",
 "gqXMNUu3a6pLOPu4iRGk": "c4-hint-bridge-3",
 "TsP9rFaTyaGuSaT7M286": "c4-preparedness",
 "VwQpyPRVBBmJau8na44m": "c4-toggle",
 "Hu9SD6xOcs7IS8nScmq6": "c4-wrong-unsafe",
 "KSfuWUQlweiUnC9spOef": "c4-run-before",
 "H1zi2SZgtepvhMOLsjvY": "c4-run-after",
 "u1AhInndgPy9gJyWOBYU": "c4-closed",
 "u0UppuBtq2LZg7We8QDZ": "c4-result-maintenance",
 "5ADsDSZbufAhORxaUfYp": "c4-result-planning",
 "3dv6Ky4dcTugCT1MORnz": "c4-result-warning",
 "qqrXsPKNDdW6XjaItSq9": "c4-compare",
 "vg7OaVLzOcctpFe1l4Ic": "c4-complete",
 "fyAXWkgPphOdc4xsX2vb": "c4-hint-general-1",
 "KQxp2UeQcZSx7BCcJw1x": "c4-hint-general-2",
 "dDFNVc3DuFhVYZsKAYFi": "c4-hint-general-3",
 "lBWNFMNzjjnAOg9m9GGI": "music-flood-1",
 "vFve37DvT5eaZAz1FAug": "music-home-2"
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
                normalise(raw, ROOT / "public" / "assets" / "audio" / "ch4" / f"{name}.mp3")
    missing = sorted(MATCH[g] for g in set(MATCH) - seen)
    print(f"placed {len(seen)} of {len(MATCH)}", "missing:", missing)
    if a.music:
        make_loop(ROOT / "audio-incoming" / "music" / f"music-flood-{a.music}.mp3",
                  ROOT / "public" / "assets" / "audio" / "music" / "flood.mp3")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
