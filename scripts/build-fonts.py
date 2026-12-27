# /// script
# requires-python = ">=3.11"
# dependencies = ["fonttools[woff]==4.60.1"]
# ///
"""Makes the exhibition's web fonts from the official downloads.

    uv run scripts/build-fonts.py <downloads>

Writes public/fonts/exhibition/*.woff2 and src/app/fonts.css; run Prettier on the
latter. It also asks Google Fonts which syllables are common, so a later run may
divide them over the files differently. <downloads> is a folder with these files:

    SpaceGrotesk-Bold.ttf         https://github.com/floriankarsten/space-grotesk/releases/tag/2.0.0
    NanumSquareNeo-dEb.ttf, -eHv  https://campaign.naver.com/nanumsquare_neo/
    SpoqaHanSansNeo-Regular.ttf,  https://github.com/spoqa/spoqa-han-sans/releases/tag/v3.3.0
      -Bold.ttf                     (SpoqaHanSansNeo_TTF_original.zip)
    MaruBuri-Regular.ttf          https://hangeul.naver.com/font
    CasquareCodeStd-Regular.ttf   https://github.com/Cywohoy/CasquareCode/releases/tag/v1.003

The Open Font License does not let a changed font keep a reserved name, and
leaving out characters is a change. So every font is named after its role.
"""

import re
import sys
import urllib.request
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).parent.parent
FONTS = ROOT / "public/fonts/exhibition"
STYLES = ROOT / "src/app/fonts.css"

SPACE = {0x20, 0xA0}
ASCII = set(range(0x21, 0x7F))
SYMBOLS = {*range(0xA1, 0x100), *map(ord, "–—‘’“”•…‰′″※€₩℃™←↑→↓↔−≈≠≤≥■□▲△▶▼◆◇○◎●★☆✓")}
KOREAN_SYMBOLS = set(map(ord, "、。〈〉《》「」『』【】〔〕㎜㎝㎞㎡㎥㎏"))
# The 2,350 syllables of KS X 1001, which cover ordinary Korean text.
HANGUL = {ord(bytes([lead, trail]).decode("euc_kr")) for lead in range(0xB0, 0xC9) for trail in range(0xA1, 0xFF)}
SYLLABLES_PER_FILE = 600


def hangul_by_frequency():
    """Google Fonts serves Korean fonts in files ordered from rare to common syllables."""
    request = urllib.request.Request(
        "https://fonts.googleapis.com/css2?family=Noto+Sans+KR",
        # Older browsers get one large file instead.
        headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36"},
    )
    css = urllib.request.urlopen(request).read().decode()
    ordered = []
    for ranges in reversed(re.findall(r"unicode-range: (.*?);", css)):
        for part in ranges.split(", "):
            first, _, last = part.removeprefix("U+").partition("-")
            ordered += range(int(first, 16), int(last or first, 16) + 1)
    ordered = [c for c in dict.fromkeys(ordered) if c in HANGUL]
    assert set(ordered) == HANGUL
    return ordered


def write_font(source, family, weight, characters, target):
    font = TTFont(source, recalcTimestamp=False)
    characters = characters & set(font.getBestCmap())
    options = subset.Options()
    options.hinting = False
    # Ligatures would turn dimensions and code into other signs.
    options.layout_features = ["ccmp", "kern", "locl", "mark", "mkmk"]
    options.name_IDs = [0]
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=characters)
    subsetter.subset(font)
    postscript_name = f"{family.replace(' ', '')}-{weight}"
    for name_id, text in {
        1: family,
        2: "Regular",
        3: postscript_name,
        4: f"{family} {weight}",
        6: postscript_name,
        13: "This Font Software is licensed under the SIL Open Font License, Version 1.1.",
        14: "https://openfontlicense.org",
    }.items():
        font["name"].setName(text, name_id, 3, 1, 0x409)
    font.flavor = "woff2"
    font.save(target)
    return characters


def unicode_range(characters):
    ranges = []
    for c in sorted(characters):
        if ranges and ranges[-1][1] == c - 1:
            ranges[-1][1] = c
        else:
            ranges.append([c, c])
    return ", ".join(f"U+{a:x}" if a == b else f"U+{a:x}-{b:x}" for a, b in ranges)


def main(downloads):
    ordered = hangul_by_frequency()
    common, *others = [set(ordered[i : i + SYLLABLES_PER_FILE]) for i in range(0, len(ordered), SYLLABLES_PER_FILE)]
    # The most common syllables share a file with the signs that every text needs.
    text = [common | SPACE | ASCII | SYMBOLS | KOREAN_SYMBOLS, *others]
    # Without ASCII, which the Latin display font draws. It keeps the space, so Korean
    # titles do not load the Latin font.
    korean_display = [common | SPACE | SYMBOLS | KOREAN_SYMBOLS, *others]
    faces = [
        ("Exhibition Latin Display", "latin-display", 700, "SpaceGrotesk-Bold.ttf", [ASCII]),
        ("Exhibition Korean Display", "korean-display", 800, "NanumSquareNeo-dEb.ttf", korean_display),
        ("Exhibition Korean Display", "korean-display", 900, "NanumSquareNeo-eHv.ttf", korean_display),
        ("Exhibition Body", "body", 400, "SpoqaHanSansNeo-Regular.ttf", text),
        ("Exhibition Body", "body", 700, "SpoqaHanSansNeo-Bold.ttf", text),
        ("Exhibition Quotation", "quotation", 400, "MaruBuri-Regular.ttf", text),
        # Casquare Code takes its Korean signs from NanumSquare Neo. Without them, the
        # file holds Cascadia Code's characters only, as its licence note says.
        ("Exhibition Mono", "mono", 400, "CasquareCodeStd-Regular.ttf", [SPACE | ASCII | SYMBOLS]),
    ]
    FONTS.mkdir(parents=True, exist_ok=True)
    for old in FONTS.glob("*.woff2"):
        old.unlink()
    css = ["/* Written by scripts/build-fonts.py. Do not edit. */\n"]
    for family, name, weight, source, parts in faces:
        for i, characters in enumerate(parts):
            file = f"{name}-{weight}{f'-{i + 1}' if len(parts) > 1 else ''}.woff2"
            included = write_font(downloads / source, family, weight, characters, FONTS / file)
            css.append(
                f'@font-face {{\n  font-family: "{family}";\n  font-weight: {weight};\n  font-display: swap;\n'
                f'  src: url("/fonts/exhibition/{file}") format("woff2");\n'
                f"  unicode-range: {unicode_range(included)};\n}}\n"
            )
    STYLES.write_text("\n".join(css))


main(Path(sys.argv[1]))
