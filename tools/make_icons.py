"""Generate the MICT EDMS icon set from the Zimbabwe coat of arms.

The source PNG is 398x309 with transparent padding and a wide, side-on
composition, so a plain circle crop puts the kudu on the edges. Each icon
composites the crest at its own scale inside its own disc (dark for the browser
tab, white with a gold ring for the app mark) so it stays legible at 16 px.

    python tools/make_icons.py        (needs Pillow: pip install pillow)

Outputs
  public/favicon.svg         sharp browser-tab icon (128px ahead of .ico)
  public/favicon.ico         16/32/48 fallback
  public/apple-touch-icon.png iOS home screen
  public/icon-192.png         PWA
  public/icon-512.png         PWA
  public/icon-maskable.png    PWA maskable (safe zone respected)
  public/icon-light.png       light-background mark, for docs
  src/assets/crest.png        in-app mark (2x, for the rail and sign-in)
"""

from __future__ import annotations

import base64
import io
import sys
from pathlib import Path

try:
    from PIL import Image, ImageDraw
except ImportError:  # pragma: no cover - tooling only
    sys.exit("Install Pillow first:  pip install pillow")


def remove_background(crest: Image.Image, tolerance: int = 18) -> Image.Image:
    """Make the plain white page behind the crest transparent.

    The supplied PNG is fully opaque with a white margin. A flood fill from the
    border is used rather than "replace every white pixel", so the white ribbon,
    book and tusk *inside* the crest remain part of the artwork.
    """
    rgb = crest.convert("RGB")
    width, height = rgb.size
    pixels = rgb.load()

    def near_white(x: int, y: int) -> bool:
        red, green, blue = pixels[x, y]
        return red >= 255 - tolerance and green >= 255 - tolerance and blue >= 255 - tolerance

    transparent = Image.new("L", (width, height), 255)  # 255 = keep
    mask = transparent.load()
    stack = [(x, y) for x in range(width) for y in (0, height - 1)]
    stack += [(x, y) for y in range(height) for x in (0, width - 1)]
    seen: set[tuple[int, int]] = set()
    while stack:
        x, y = stack.pop()
        if (x, y) in seen or not (0 <= x < width and 0 <= y < height):
            continue
        seen.add((x, y))
        if not near_white(x, y):
            continue
        mask[x, y] = 0  # 0 = remove
        stack.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))

    out = crest.copy()
    out.putalpha(transparent)
    return out

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "public" / "coatOfArms.png"
PUBLIC = ROOT / "public"
ASSETS = ROOT / "src" / "assets"

INK = (13, 20, 16, 255)  # ink-950 — the rail and tab colour
PAPER = (250, 249, 246, 255)  # paper-raised
GOLD = (215, 179, 64, 255)  # gold-300
CLEAR = (0, 0, 0, 0)


def load_crest() -> Image.Image:
    crest = remove_background(Image.open(SRC).convert("RGBA"))
    bbox = crest.getchannel("A").getbbox()  # trim the now-transparent margin
    return crest.crop(bbox) if bbox else crest


def disc(size: int, background, ring=None) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), CLEAR)
    draw = ImageDraw.Draw(canvas)
    draw.ellipse((0, 0, size - 1, size - 1), fill=background)
    if ring:
        width = max(2, round(size * 0.04))
        draw.ellipse(
            (width, width, size - 1 - width, size - 1 - width),
            outline=ring,
            width=width,
        )
    return canvas


def compose(size: int, crest: Image.Image, *, background, ring=None, scale=0.82) -> Image.Image:
    canvas = disc(size, background, ring)
    target_w = round(size * scale)
    ratio = target_w / crest.width
    target_h = max(1, round(crest.height * ratio))
    resized = crest.resize((target_w, target_h), Image.LANCZOS)
    canvas.alpha_composite(resized, ((size - target_w) // 2, (size - target_h) // 2))
    return canvas


def write_svg(crest: Image.Image) -> None:
    """Self-contained SVG: ink disc, gold ring, crest embedded as a data URI."""
    crest_png = compose(256, crest, background=CLEAR, scale=0.9)
    buffer = io.BytesIO()
    crest_png.save(buffer, format="PNG")
    encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" '
        'aria-label="MICT EDMS — Ministry of ICT, Postal and Courier Services">\n'
        '  <circle cx="32" cy="32" r="32" fill="#0d1410"/>\n'
        '  <circle cx="32" cy="32" r="30.25" fill="none" stroke="#d7b340" stroke-width="1.9"/>\n'
        f'  <image x="6" y="11" width="52" height="42" preserveAspectRatio="xMidYMid meet" '
        f'href="data:image/png;base64,{encoded}"/>\n'
        "</svg>\n"
    )
    (PUBLIC / "favicon.svg").write_text(svg, encoding="utf-8")


def main() -> None:
    crest = load_crest()
    ASSETS.mkdir(exist_ok=True)

    compose(512, crest, background=INK, ring=GOLD).save(PUBLIC / "icon-512.png")
    compose(192, crest, background=INK, ring=GOLD).save(PUBLIC / "icon-192.png")
    compose(512, crest, background=PAPER, ring=GOLD).save(PUBLIC / "icon-light.png")

    # Maskable icon: keep the crest inside the central 80% safe zone.
    compose(512, crest, background=INK, scale=0.62).save(PUBLIC / "icon-maskable.png")

    # Apple touch icon: opaque, iOS rounds the corners itself.
    apple = Image.new("RGBA", (180, 180), INK)
    apple.alpha_composite(compose(180, crest, background=INK, scale=0.86))
    apple.convert("RGB").save(PUBLIC / "apple-touch-icon.png")

    # .ico fallback for older browsers.
    compose(256, crest, background=INK, ring=GOLD, scale=0.9).save(
        PUBLIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)]
    )

    # In-app mark at 2x for crisp rendering on the rail and sign-in panel.
    compose(160, crest, background=PAPER, ring=GOLD, scale=0.86).save(ASSETS / "crest.png")

    write_svg(crest)
    print("icons written to", PUBLIC)


if __name__ == "__main__":
    main()
