"""Refresh the optional, self-hosted variable fonts.

Use the Google Fonts variable TTFs (Manrope and Noto Sans SC, TC and JP).
Rename the files to Manrope.ttf, NotoSansSC.ttf, NotoSansTC.ttf and NotoSansJP.ttf.
With Python and fonttools[woff] installed, run from any directory:
  python scripts/subset_fonts.py path/to/ttfs

The WOFF2 files are committed so normal builds never need font tooling or a network.
"""
from argparse import ArgumentParser
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/fonts"


def build(source, filename, points):
    with TTFont(source, recalcTimestamp=False) as font:
        available = set(font.getBestCmap()) & points
        options = subset.Options()
        options.hinting = False
        options.name_IDs = ["*"]
        options.layout_features = ["ccmp", "kern", "liga", "clig", "mark", "mkmk", "tnum"]
        options.drop_tables += ["BASE", "vhea", "vmtx"]
        cut = subset.Subsetter(options=options)
        cut.populate(unicodes=available)
        cut.subset(font)
        font.flavor = "woff2"
        font.save(OUT / filename)
    with TTFont(OUT / filename) as check:
        assert set(check.getBestCmap()) == available
        assert "gvar" in check and check["fvar"].axes[0].axisTag == "wght"
    print(filename, len(available), "codepoints,", (OUT / filename).stat().st_size, "bytes")
    return available


def main(font_dir):
    source = [ROOT / "index.html"]
    source += [f for f in (ROOT / "src").rglob("*") if f.suffix in {".ts", ".tsx", ".css"}]
    copy = "".join(f.read_text(encoding="utf-8") for f in source)
    # Keep a whole Latin keyboard and common punctuation for names and typed lessons.
    latin = set(range(32, 0x250)) | set(range(0x2000, 0x2070)) | set(range(0x20A0, 0x20D0))
    latin |= {ord(c) for c in copy if 0x2070 <= ord(c) < 0x3000}
    base = build(font_dir / "Manrope.ttf", "manrope.woff2", latin)
    cjk = {ord(c) for c in copy if ord(c) > 127} - base
    for region in ["SC", "TC", "JP"]:
        build(font_dir / f"NotoSans{region}.ttf", f"noto-{region.lower()}.woff2", cjk)


if __name__ == "__main__":
    args = ArgumentParser(description=__doc__)
    args.add_argument("font_dir", type=Path)
    main(args.parse_args().font_dir)
