#!/usr/bin/env python3
"""Place the chapter 8 ElevenLabs takes (one zip, entries named <generation id>.mp3) into the game.

    python3 scripts/import_chapter8_audio.py path/to/guvenkent-ch8-audio.zip [--music N]

Voice lines go to public/assets/audio/ch8/<id>.mp3, loudness-normalised like chapter 1.
Music takes are kept in audio-incoming/music/ for listening; --music N (1-4) turns take N
into the seamless planning loop at public/assets/audio/music/planning.mp3.
"""
import argparse, subprocess, sys, tempfile, zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from import_chapter1_audio import make_loop  # noqa: E402

# ElevenLabs generation id -> line id (flow m8iOGVW1MZpxnex1ycLb, 2026-12-19)
MATCH = {
 "i8dYEkShiRAiV1kMwgYe": "c8-afi-briefing",
 "HV8e7xnfjUB7mTNGlw5l": "c8-mayor-briefing",
 "KRpFuo1nz9pEJyjaBgrU": "c8-safety",
 "CwjPowSERsBOsOP0Jzfq": "c8-expert-flood",
 "ooQiEpFX8ReHl0BM8c4z": "c8-expert-wildfire",
 "v84M1BFDIXZic5MFFQjo": "c8-expert-landslide",
 "uFAlBgDCgrCIjPsim4cs": "c8-expert-avalanche",
 "PaBwWla4EsDEbQ54XKKt": "c8-consult-note",
 "ExytimnPPFo4xAGSwpto": "c8-consult-hint",
 "DMxVFCHLrvGV4jkZt93H": "c8-total-cost",
 "hBB2gPT6GBr8P85Dvf7g": "c8-all-regions",
 "bMSqvxF3FCX6Qu9I84bl": "c8-unfunded-flood",
 "RDiCnUZ0jYWp99dpIP3H": "c8-unfunded-wildfire",
 "koQLX5QaJCiDBv6Scoyc": "c8-unfunded-landslide",
 "PHAjW12Qp0AXjfA15DTX": "c8-unfunded-avalanche",
 "nGylSxEAo3nnv0qJ4AJW": "c8-feedback-1",
 "S3FEaphMXpzXspScp5ff": "c8-feedback-2",
 "v4ydjG4jLJI26nsMp2Ld": "c8-feedback-3",
 "vIU3bfwr8EszyCEuIvs3": "c8-feedback-4",
 "rYCZ6T4NWinr24nVIjEN": "c8-feedback-5",
 "4zsXyRad10eonAqehU99": "c8-feedback-6",
 "ga795CpZLDK3KTK01bGL": "c8-feedback-7",
 "b8CatUADlPIJPyCmxUz1": "c8-sim-conditions",
 "fKwqZbw0bfQpRl0KG51u": "c8-sim-note",
 "PoI5GDSUtOTG1x1DF5ix": "c8-final-prompt",
 "IgMi1YjXMXB11ahhDRTJ": "c8-residual",
 "R6m85kgpgdIvh0GQfPs8": "c8-finalized",
 "SaZlhfe7XVGxI0MnsBAH": "music-planning-1"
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
                normalise(raw, ROOT / "public" / "assets" / "audio" / "ch8" / f"{name}.mp3")
    missing = sorted(MATCH[g] for g in set(MATCH) - seen)
    print(f"placed {len(seen)} of {len(MATCH)}", "missing:", missing)
    if a.music:
        make_loop(ROOT / "audio-incoming" / "music" / f"music-planning-{a.music}.mp3",
                  ROOT / "public" / "assets" / "audio" / "music" / "planning.mp3")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
