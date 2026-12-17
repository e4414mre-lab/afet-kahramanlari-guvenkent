#!/usr/bin/env python3
"""Place the chapter 2 ElevenLabs takes (one zip, entries named <generation id>.mp3) into the game.

    python3 scripts/import_chapter2_audio.py path/to/guvenkent-ch2-audio.zip [--music N]

Voice lines go to public/assets/audio/ch2/<id>.mp3, loudness-normalised like chapter 1.
Music takes are kept in audio-incoming/music/ for listening; --music N (1-4) turns take N
into the seamless classroom loop at public/assets/audio/music/classroom.mp3.
"""
import argparse, subprocess, sys, tempfile, zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from import_chapter1_audio import make_loop  # noqa: E402

# ElevenLabs generation id -> line id (flow m8iOGVW1MZpxnex1ycLb, 2026-12-17)
MATCH = {
 "TXaAfcKIzh4MDqTp0kHf": "c2-wrong-bookshelf-distractor",
 "R9Vrmoht0O9QsEx6zJbf": "c2-assign",
 "lz4za4ol5Kht4P2325Hk": "c2-detail-heavy_boxes",
 "BKG1kzkDSXdcLU5XQWzc": "c2-intro-2",
 "VcN7RfXc56Hkw7Z6n4a8": "c2-q-why",
 "RVzwsQet22ciez8Rm0Fj": "c2-summary-1",
 "zIuHQULFKJBFhp3cUqeN": "c2-reason-bookshelf",
 "vfHodAj5TtOansVWGcyo": "c2-hint-bookshelf-1",
 "2BEC71IPRcUJNuLLPcr0": "c2-hint-bookshelf-3",
 "LiHemstG2k53qDblfQCi": "c2-hint-heavy_boxes-3",
 "V8fWhK0yqVPVdYrXf1Aa": "c2-wrong-bookshelf-lift",
 "bzpM1pKMN6VqfyKmXCSD": "c2-fix-bookshelf",
 "zRilbQsl03qnV549xhvR": "c2-hint-heavy_boxes-1",
 "LCkNTOoSFUN1SmvxQhWK": "c2-guided-next",
 "BlhDcf3YHIFvf7AOxBT9": "c2-q-safe",
 "s8PlNLsLfIqjQZeO6VTG": "c2-reason-window_heavy",
 "MpIcXeUryPsZGl6gO07J": "c2-detail-safe_bags",
 "HEXruMbV9RDcEipOyG1k": "c2-detail-safe_board",
 "20e9xh1m2h2anOK5XJml": "c2-intro-1",
 "kudCCXUiMyCftZING7aO": "c2-all-done",
 "jTo7egNDKpZRueBY0Scg": "c2-wrong-bookshelf-ignore",
 "Iy5c4D8qZu4f9QizJpgG": "c2-fix-exit_bags",
 "RS94mboIAbXOyaT9dgWW": "c2-detail-window_heavy",
 "sha48FlcGqmYg2Rc5cq8": "c2-guided-done",
 "eVaOaNPbPgbJll12SbFS": "c2-summary-2",
 "7TgjJ4J375UNg2ZZHUjz": "c2-safe-safe_shelf",
 "CrWWXQWRbMfNMT7LLIcX": "c2-q-what",
 "b65egBqcVX2bUCHZfc1n": "c2-verified",
 "KBwnoY8sS3KJsSzl9ynR": "c2-detail-bookshelf",
 "OwTQHIGC56LglsAV0ewn": "c2-reason-tall_cabinet",
 "IqONeiHRd6rwJPJAswt4": "c2-wrong-exit_bags-distractor",
 "9zNzs2jFNyfqc6zcwjSO": "c2-fix-heavy_boxes",
 "1TzjAvSbfKUhzmCVc0GF": "c2-detail-wall_board",
 "FRFEEcDf5iFYFd7KOBq3": "c2-right-bookshelf-adult",
 "KopUUrCOiCdQHQhu07z7": "c2-detail-tall_cabinet",
 "V6FcZAyeOfrRNxw5AWfM": "c2-hint-bookshelf-2",
 "JUwlDHedo5HqVxenAfdC": "c2-hint-window_heavy-3",
 "YiEqjNKC3kaT9ffcSsbz": "c2-detail-exit_bags",
 "YTK0UXRBTFrF8Q7PztpA": "c2-reason-exit_bags",
 "FAMbgTOD5P8i4RDJ1AxY": "c2-hint-exit_bags-1",
 "PRoueHbzZJfC23PjOmRD": "c2-wrong-exit_bags-run",
 "nQQsgs8x5UhaqWnuicsb": "c2-fix-tall_cabinet",
 "XTtmuY3n7Fl9mzMEYl4g": "c2-hint-exit_bags-2",
 "suF0IEVO4nkgvrWY89BY": "c2-hint-exit_bags-3",
 "CZNptcTXoAhyaFQbEsYs": "c2-hint-wall_board-3",
 "7SOimHR9O73zFNhsrjxO": "c2-reason-heavy_boxes",
 "V3ROor5ufho86XSJuZMO": "c2-hint-heavy_boxes-2",
 "ccTnBBjkYoPcgII0RQlN": "c2-hint-tall_cabinet-3",
 "ef3VESW3TzqG7wlpwagP": "c2-hint-tall_cabinet-1",
 "vLGXmQ7pQhjrQoNuTLtJ": "c2-hint-tall_cabinet-2",
 "bX6qrlSds0zAIATmciG0": "c2-wrong-exit_bags-ignore",
 "ItlhL2LhnKTcc6aTkzEJ": "c2-fix-window_heavy",
 "tar89Xu0P0e15tMXtxL2": "c2-hint-window_heavy-2",
 "pG0doRXFUgMg5096fZPo": "c2-hint-window_heavy-1",
 "wLq1mHtBn50IozIoCyCO": "c2-reason-wall_board",
 "mmvXJlbFmBnmqrF8FQYR": "c2-hint-wall_board-1",
 "edo8szQx4ioOuC2mXo33": "c2-hint-wall_board-2",
 "Xdldbq6Hgu2KibJkhZNH": "c2-detail-safe_shelf",
 "pJMkG3n7uO1gETP0Khm3": "c2-safe-safe_bags",
 "nk0THdStEM7xXeMofOCl": "c2-detail-safe_box",
 "sVckjSMDNSyQkYIJ2VvG": "c2-wrong-heavy_boxes-distractor",
 "zeP1tTEGy89t1SBnRLmS": "c2-fix-wall_board",
 "HR4ZIupNwtl0iR551mIP": "c2-safe-safe_box",
 "iRSYKD7d2Wx8r23RRtjC": "c2-safe-safe_board",
 "SnrBzmeuEQ6NIGLEC1wp": "c2-wrong-heavy_boxes-climb",
 "13zHU209AjNFrO0h6TuX": "c2-wrong-heavy_boxes-hold",
 "vwutMjeLFE8Q1qHu89aJ": "c2-wrong-tall_cabinet-distractor",
 "1F8bXGHHENN0LGSESOwY": "c2-wrong-tall_cabinet-fix",
 "gz7w2rTcGFeiQVGHIm9Z": "c2-wrong-tall_cabinet-lean",
 "ljO4PDmNBv95wsU9J0TT": "c2-wrong-window_heavy-distractor",
 "hHMgnoKsifJPdrzyhzow": "c2-wrong-window_heavy-move",
 "BFsklwbvM2VkaQc3Ys3G": "c2-wrong-window_heavy-catch",
 "IbiAE4yi75LmOLAQbZL1": "c2-wrong-wall_board-distractor",
 "ZEAddxeh3lpdY2ak93Fe": "c2-wrong-wall_board-pull",
 "NQ56iON7cocoReq7Qepv": "c2-wrong-wall_board-climb",
 "VUx1klGBOmpaVdFCPUU4": "music-classroom-1",
 "FKt4x3VAXIJNDHzYYeBM": "music-classroom-2",
 "mcKwwXCFZepsLivM53O7": "music-classroom-3",
 "WySSg0UfZyybcHgjFp69": "music-classroom-4"
}
ROOT = Path(__file__).resolve().parent.parent


def normalise(src: Path, dst: Path):
    dst.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(src), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-ac", "1", "-ar", "44100", "-b:a", "96k", str(dst)], check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("zip")
    ap.add_argument("--music", type=int, choices=[1, 2, 3, 4])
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
                normalise(raw, ROOT / "public" / "assets" / "audio" / "ch2" / f"{name}.mp3")
    missing = sorted(MATCH[g] for g in set(MATCH) - seen)
    print(f"placed {len(seen)} of {len(MATCH)}", "missing:", missing)
    if a.music:
        make_loop(ROOT / "audio-incoming" / "music" / f"music-classroom-{a.music}.mp3",
                  ROOT / "public" / "assets" / "audio" / "music" / "classroom.mp3")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
