"""Stellt KI-Bilder frei (Hintergrund weg) und speichert sie als WebP fuer das Spiel.

Aufruf:  python freistellen.py eingabe.jpg ausgabe.webp [--hell|--dunkel] [--links 0.0] [--rechts 1.0] [--saum 0.0]
  --hell / --dunkel : Farbe des Hintergrunds, mit der das Pollinations-Wasserzeichen (unten rechts) uebermalt wird
  --links/--rechts  : Bild vorher seitlich beschneiden (Anteil 0..1), z. B. wenn eine zweite Figur daneben steht
  --saum            : Anteil der Hoehe, der unten weich ausgeblendet wird (z. B. 0.3 fuer Geister, die in Nebel auslaufen)
Benoetigt: pip install "rembg[cpu]" pillow numpy
"""
import argparse
import numpy as np
from PIL import Image, ImageDraw
from rembg import remove, new_session

p = argparse.ArgumentParser()
p.add_argument("ein"); p.add_argument("aus")
p.add_argument("--dunkel", action="store_true"); p.add_argument("--hell", action="store_true")
p.add_argument("--links", type=float, default=0.0); p.add_argument("--rechts", type=float, default=1.0)
p.add_argument("--saum", type=float, default=0.0)
a = p.parse_args()

im = Image.open(a.ein).convert("RGB"); w, h = im.size
ImageDraw.Draw(im).rectangle([int(w * .55), int(h * .95), w, h], fill=(0, 0, 0) if a.dunkel else (255, 255, 255))
im = im.crop((int(w * a.links), 0, int(w * a.rechts), h))
out = remove(im, session=new_session("isnet-general-use"))
out = out.crop(out.getbbox())
if a.saum > 0:
    px = np.asarray(out).astype(float); H = px.shape[0]
    px[..., 3] *= (np.clip((H - np.arange(H)) / (H * a.saum), 0, 1) ** 1.5)[:, None]
    out = Image.fromarray(px.astype(np.uint8))
out.save(a.aus, quality=88, method=6)
print(a.aus, out.size)
