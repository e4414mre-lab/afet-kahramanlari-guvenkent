#!/usr/bin/env python3
"""Place the chapter 3 ElevenLabs takes (one zip, entries named <generation id>.mp3) into the game.

    python3 scripts/import_chapter3_audio.py path/to/guvenkent-ch3-audio.zip [--music N]

Voice lines go to public/assets/audio/ch3/<id>.mp3, loudness-normalised like chapter 1.
Music takes are kept in audio-incoming/music/ for listening; --music N (1-4) turns take N
into the seamless home loop at public/assets/audio/music/home.mp3.
"""
import argparse, subprocess, sys, tempfile, zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from import_chapter1_audio import make_loop  # noqa: E402

# ElevenLabs generation id -> line id (flow m8iOGVW1MZpxnex1ycLb, 2026-12-17)
MATCH = {
 "2eMmapeatmxTNPiYpwfJ": "c3-intro",
 "WNPcyw47zl7AcpnRdmrV": "c3-safety",
 "EANMS8y11oRX7WHq6JAT": "c3-q-risk",
 "EoIZhCaBVpHRtCE7NvMb": "c3-detail-bookshelf",
 "8lKre4SDdtb3vXoJzbur": "c3-right-bookshelf",
 "NLnqHIpS8dZud1x2Xtjt": "c3-wrong-bookshelf",
 "uSDalGghXokIN9Sg4MBA": "c3-fix-bookshelf",
 "NdL4UDlE9TpsKytdlYbM": "c3-detail-decor",
 "hU5zWWXnQMI13rLd4CbG": "c3-right-decor",
 "4oCaqJfKEyWqZNv1wxb7": "c3-wrong-decor",
 "cZJquexJPbVwKFDpu6fy": "c3-fix-decor",
 "MMeuQq31uiZYpgvx0dxI": "c3-detail-heavy",
 "UbBiZbueF9qdoEisJU9g": "c3-right-heavy",
 "gkF3wczIBS5D450nbQnF": "c3-wrong-heavy",
 "a1ySwybrrB4mlyiEUofJ": "c3-fix-heavy",
 "BzEKFJa2cCzpKdB634Kd": "c3-detail-sofa",
 "8JV212k8GkotSG6ee91w": "c3-right-sofa",
 "Zl7t8ec1FflVZTmAeBAN": "c3-wrong-sofa",
 "8Fupg10f9uNJeoWmjoYo": "c3-fix-sofa",
 "iD9Jx7APaMM6gxbfUAjT": "c3-detail-table",
 "VJxzTIznCtGxyAGm4yoX": "c3-right-table",
 "nF3ZlWqt1r372N14t80d": "c3-detail-bag",
 "s3hOemi80CCbgVNfOACf": "c3-right-bag",
 "TOnbKaD4LXsMKyjF8S7C": "c3-ready",
 "Jm9OMpVGvFPe2O3Wpe38": "c3-quake",
 "atbdUbVINb76zVRAilrm": "c3-protect",
 "W8lPCzdBfsgvex4SpbvZ": "c3-wrong-window",
 "NxTqsmPYw8zKdtXC2bUo": "c3-wrong-stairs",
 "4C4nZbmtiy0eGVJUbtDJ": "c3-wrong-lift",
 "hPizfU5NO7E5HvvGfxUZ": "c3-ended",
 "xYRgCUqnCNOUPoGniC7v": "c3-evacuate",
 "F6DJp7q7pzznuU0TBeoF": "c3-wrong-return",
 "WHFMqfrZVjeyjSzC2GJM": "c3-complete",
 "8dk9InOwyfps5RtuBuSx": "c3-call112",
 "wXN9C8VCBylI8iu0UoVb": "c3-hint-1",
 "9FSJdMzRPvQZaosHwOYC": "c3-hint-2",
 "TFjtuJgblC87cmHUNJW9": "c3-hint-3",
 "api8Dp9ZyGQy29dqVbXm": "music-home-1",
 "vFve37DvT5eaZAz1FAug": "music-home-2",
 "LbfqbWga3OUTnMCLPaua": "music-home-3",
 "bltdRpgB98xXLPkxP3GM": "music-home-4"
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
                normalise(raw, ROOT / "public" / "assets" / "audio" / "ch3" / f"{name}.mp3")
    missing = sorted(MATCH[g] for g in set(MATCH) - seen)
    print(f"placed {len(seen)} of {len(MATCH)}", "missing:", missing)
    if a.music:
        make_loop(ROOT / "audio-incoming" / "music" / f"music-home-{a.music}.mp3",
                  ROOT / "public" / "assets" / "audio" / "music" / "home.mp3")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
