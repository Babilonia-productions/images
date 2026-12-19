#!/usr/bin/env python3
"""Generate 1200x630 Open Graph preview images.

Link previews on WhatsApp, Slack, iMessage, LinkedIn and X all want a
landscape image around 1200x630. Our campaign stills are mostly portrait and
some run past 1MB, which WhatsApp in particular quietly refuses to render.
This script crops a chosen still per page down to a consistent 1200x630 card
and keeps it under MAX_KB so every platform renders it.

Run from the repo root after adding a campaign:

    python3 tools/generate-og-images.py

Add an entry to CARDS below for each new page. `focal_y` is where the crop
window sits vertically: 0.0 keeps the top of the frame, 1.0 the bottom, and
0.5 centres it. Portraits usually want ~0.35 so faces survive the crop.
"""

import os
import sys

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("Pillow is required:  python3 -m pip install Pillow")

OUT_DIR = "assets/img/og"
WIDTH, HEIGHT = 1200, 630
MAX_KB = 300

# name -> (source image, focal_y)
CARDS = {
    # Case studies
    "babilonia-productions-prostandard-nfl-flamengo-beachfront-rio": ("assets/img/babilonia-productions-prostandard-nfl-flamengo-full-cast-beachfront-rio.jpg", 0.45),
    "babilonia-productions-magali-pascal-alegria-praia-vermelha-rio": ("assets/img/babilonia-productions-magali-pascal-alegria-crochet-look-praia-vermelha-rio.jpg", 0.00),
    "babilonia-productions-floyd-chess-ipanema-rio": ("assets/img/babilonia-productions-floyd-chess-player-ipanema-beach-rio.jpg", 0.10),
    "babilonia-productions-nike-nocta-babilonia-favela-rio": ("assets/img/babilonia-productions-nike-nocta-babilonia-favela-neck-tattoo-rio.png", 0.18),
    "babilonia-productions-soli-sun-street-market-rio": ("assets/img/babilonia-productions-soli-sun-street-market-rio.jpg", 0.05),
    "babilonia-productions-ernest-leoty-grumari-rio": ("assets/img/babilonia-productions-ernest-leoty-grumari-alto-risco-flag-rio.jpg", 0.20),
    "babilonia-productions-casa-rosa-red-wall-rio": ("assets/img/babilonia-productions-casa-rosa-print-dress-red-wall-rio.jpg", 0.42),
    "babilonia-productions-coolway-favela-brick-wall-rio": ("assets/img/babilonia-productions-coolway-favela-brick-wall-rio.jpg", 0.38),
    "babilonia-productions-dsquared2-babilonia-favela-rio": ("assets/img/babilonia-productions-dsquared2-babilonia-favela-night-party-rio.jpg", 0.00),
    # Site-level cards
    "babilonia-productions-default-magali-pascal-praia-vermelha-rio": ("assets/img/babilonia-productions-magali-pascal-alegria-crochet-look-praia-vermelha-rio.jpg", 0.00),
    "babilonia-productions-work-prostandard-nfl-flamengo-rio": ("assets/img/babilonia-productions-prostandard-nfl-flamengo-full-cast-beachfront-rio.jpg", 0.45),
    "babilonia-productions-blog-floyd-chess-ipanema-rio": ("assets/img/babilonia-productions-floyd-chess-player-ipanema-beach-rio.jpg", 0.10),
    # Blog posts
    "babilonia-productions-blog-brazil-moment-magali-pascal-rio": ("assets/img/babilonia-productions-magali-pascal-alegria-crochet-look-praia-vermelha-rio.jpg", 0.00),
    "babilonia-productions-blog-ss2027-prostandard-court-rio": ("assets/img/babilonia-productions-prostandard-nfl-flamengo-american-football-court-rio.jpg", 0.45),
    "babilonia-productions-blog-favela-dsquared2-babilonia-rio": ("assets/img/babilonia-productions-dsquared2-babilonia-favela-rooftop-dancing-rio.jpg", 0.00),
    "babilonia-productions-blog-storytelling-ernest-leoty-grumari-rio": ("assets/img/babilonia-productions-ernest-leoty-grumari-alto-risco-flag-rio.jpg", 0.20),
}


def build(name, source, focal_y):
    if not os.path.exists(source):
        print(f"  !! missing source: {source}")
        return False

    img = Image.open(source)
    img = ImageOps.exif_transpose(img)
    if img.mode != "RGB":
        img = img.convert("RGB")

    src_w, src_h = img.size
    target_ratio = WIDTH / HEIGHT

    # Take the largest window of the right aspect ratio, then place it
    # vertically (or horizontally) according to the focal point.
    if src_w / src_h > target_ratio:
        crop_h = src_h
        crop_w = round(src_h * target_ratio)
        left = round((src_w - crop_w) / 2)
        top = 0
    else:
        crop_w = src_w
        crop_h = round(src_w / target_ratio)
        left = 0
        top = round((src_h - crop_h) * focal_y)

    card = img.crop((left, top, left + crop_w, top + crop_h))
    card = card.resize((WIDTH, HEIGHT), Image.LANCZOS)

    out = os.path.join(OUT_DIR, f"{name}.jpg")
    for quality in (88, 84, 80, 76, 72, 68):
        card.save(out, "JPEG", quality=quality, optimize=True, progressive=True)
        kb = os.path.getsize(out) / 1024
        if kb <= MAX_KB:
            break

    upscaled = " (upscaled)" if crop_w < WIDTH else ""
    print(f"  {name:24} {kb:5.0f}KB  q{quality}  <- {source}{upscaled}")
    return True


def main():
    if not os.path.isdir("assets/img"):
        sys.exit("Run this from the repository root.")
    os.makedirs(OUT_DIR, exist_ok=True)
    print(f"Writing {WIDTH}x{HEIGHT} cards to {OUT_DIR}/")
    ok = sum(build(n, s, f) for n, (s, f) in sorted(CARDS.items()))
    print(f"Done: {ok}/{len(CARDS)} cards.")


if __name__ == "__main__":
    main()
