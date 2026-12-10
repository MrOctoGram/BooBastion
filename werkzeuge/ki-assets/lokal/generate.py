"""Boo Bastion: erzeugt Grafik-Assets ueber eine lokal laufende ComfyUI.

Aufruf (ComfyUI muss laufen, Standard http://127.0.0.1:8188):
    python generate.py assets.json            # alle Assets aus der Liste
    python generate.py assets.json graefin    # nur Assets, deren id "graefin" enthaelt

Ergebnis: output/<id>_<nr>.png (Rohbild) und output/<id>_<nr>_cut.png (freigestellt),
wenn rembg in der Python-Umgebung installiert ist.
"""
import json
import random
import sys
import time
import urllib.request
from pathlib import Path

HERE = Path(__file__).parent
SERVER = "http://127.0.0.1:8188"
OUT = HERE / "output"

STYLE = (
    "gothic horror comic illustration, heavy black ink outlines, bold inked linework, "
    "cel shading with hard shadows, near-black desaturated palette with deep red accents, "
    "hand-drawn graphic novel style, clean readable silhouette, dark victorian mood, "
    "crisp details, no fog"
)
NEGATIVE = (
    "blood, gore, wounds, (photo, photorealistic, 3d render, cgi, octane render, product photo:1.3), blurry, soft, fog, haze, "
    "text, watermark, signature, frame, border, cropped, extra limbs, deformed hands, "
    "busy background, scenery"
)


def workflow(prompt, negative, width, height, seed, steps, cfg, ckpt):
    return {
        "1": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": ckpt}},
        "2": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt, "clip": ["1", 1]}},
        "3": {"class_type": "CLIPTextEncode", "inputs": {"text": negative, "clip": ["1", 1]}},
        "4": {"class_type": "EmptyLatentImage", "inputs": {"width": width, "height": height, "batch_size": 1}},
        "5": {"class_type": "KSampler", "inputs": {
            "model": ["1", 0], "positive": ["2", 0], "negative": ["3", 0], "latent_image": ["4", 0],
            "seed": seed, "steps": steps, "cfg": cfg, "sampler_name": "dpmpp_sde",
            "scheduler": "karras", "denoise": 1.0}},
        "6": {"class_type": "VAEDecode", "inputs": {"samples": ["5", 0], "vae": ["1", 2]}},
        "7": {"class_type": "SaveImage", "inputs": {"images": ["6", 0], "filename_prefix": "boobastion"}},
    }


def call(path, data=None):
    req = urllib.request.Request(SERVER + path, data=json.dumps(data).encode() if data else None,
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req) as r:
        return r.read()


def render(wf):
    pid = json.loads(call("/prompt", {"prompt": wf}))["prompt_id"]
    while True:
        hist = json.loads(call(f"/history/{pid}"))
        if pid in hist:
            break
        time.sleep(1)
    for node in hist[pid]["outputs"].values():
        for img in node.get("images", []):
            q = f"/view?filename={img['filename']}&subfolder={img['subfolder']}&type={img['type']}"
            return call(q)
    raise RuntimeError("Kein Bild erhalten")


def cut_out(src, dst):
    try:
        from rembg import new_session, remove
    except ImportError:
        print("  (rembg fehlt, kein Freisteller)")
        return
    global _SESSION
    if "_SESSION" not in globals():
        _SESSION = new_session("birefnet-general")
    dst.write_bytes(remove(src.read_bytes(), session=_SESSION))


def main():
    cfg = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    flt = sys.argv[2] if len(sys.argv) > 2 else ""
    OUT.mkdir(exist_ok=True)
    ckpt = cfg.get("checkpoint", "DreamShaperXL_Turbo_v2_1.safetensors")
    for a in cfg["assets"]:
        if flt not in a["id"]:
            continue
        for n in range(a.get("count", 2)):
            seed = random.randint(0, 2**32 - 1)
            # Stil zuerst und verstaerkt, sonst kippt das Modell bei langen Motiv-Beschreibungen ins Fotorealistische
            style = a.get("style", cfg.get("style", STYLE))
            prompt = f"({style}:{a.get('style_weight', 1.3)}), {a['prompt']}, {a.get('extra', '')}"
            if a.get("kind") == "object":
                # Gegenstaende: eigener Stiltext ohne "horror/victorian mood", sonst erfindet das Modell Figuren und Szenen dazu
                prompt = f"({style}:{a.get('style_weight', 1.3)}), {a['prompt']}"
            neg = f"{cfg.get('negative', NEGATIVE)}, {a.get('negative', '')}"
            if a.get("kind") == "object":
                neg += ", (person, people, human, man, woman, character, figure:1.4)"
            w, h = a.get("size", [1024, 1024])
            print(f"{a['id']} #{n + 1} (seed {seed}) ...", flush=True)
            png = render(workflow(prompt, neg, w, h, seed, cfg.get("steps", 8), cfg.get("cfg", 2.0), ckpt))
            raw = OUT / f"{a['id']}_{n + 1}.png"
            raw.write_bytes(png)
            # Herkunft festhalten (Seed, Prompt, Modell), damit gute Bilder nachvollziehbar bleiben
            (OUT / f"{a['id']}_{n + 1}.json").write_text(json.dumps(
                {"seed": seed, "prompt": prompt, "negative": neg, "checkpoint": ckpt,
                 "steps": cfg.get("steps", 8), "cfg": cfg.get("cfg", 2.0), "size": [w, h]},
                ensure_ascii=False, indent=2), encoding="utf-8")
            if a.get("cutout", True):
                cut_out(raw, OUT / f"{a['id']}_{n + 1}_cut.png")


if __name__ == "__main__":
    main()
