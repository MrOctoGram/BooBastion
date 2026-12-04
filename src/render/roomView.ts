import type { MeshToonMaterial } from 'three';
import {
  AdditiveBlending,
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  ClampToEdgeWrapping,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RepeatWrapping,
  type Scene,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  rng,
  type FloorPattern,
  type Placement,
  type RoomLook,
  type WallMotif,
  type Wallpaper,
} from '../game/rooms';

/**
 * Zeichnet die individuell eingerichteten Räume: Boden, Tapete, Möbel, Bilder, Licht und
 * Spinnweben. Alles wird zu wenigen Meshes zusammengefasst (Leistungsbudget: pro Raum
 * ein Zeichenaufruf für die Tapete, alle Möbel zusammen einer).
 */

const WALL_FACE = 0.09 + 0.006;

function canvasTexture(
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

const shade = (hex: string, f: number) => {
  const c = new Color(hex);
  return `#${c.multiplyScalar(f).getHexString()}`;
};

// ---------- Böden ----------

function floorTexture(
  pattern: FloorPattern,
  color: string,
  decay: number,
  seed: number,
): CanvasTexture {
  const r = rng(seed);
  const S = 256;
  return canvasTexture(S, S, (g) => {
    g.fillStyle = color;
    g.fillRect(0, 0, S, S);
    const dark = 'rgba(0,0,0,0.28)';
    const light = 'rgba(255,240,220,0.05)';
    if (pattern === 'planks') {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? light : 'rgba(0,0,0,0.06)';
        g.fillRect(0, i * 32, S, 32);
        g.fillStyle = dark;
        g.fillRect(0, i * 32, S, 2);
        g.fillRect(Math.floor(r() * S), i * 32, 2, 32);
      }
    } else if (pattern === 'parquet') {
      // Fischgrät angedeutet: versetzte kurze Stäbe
      for (let y = 0; y < S; y += 16)
        for (let x = 0; x < S; x += 64) {
          const off = (y / 16) % 2 ? 32 : 0;
          g.fillStyle = (x / 64 + y / 16) % 2 ? light : 'rgba(0,0,0,0.08)';
          g.fillRect(x + off, y, 62, 14);
          g.fillStyle = dark;
          g.fillRect(x + off, y + 14, 64, 2);
          g.fillRect(x + off + 62, y, 2, 16);
        }
    } else if (pattern === 'checker') {
      const n = 4;
      const s = S / n;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          g.fillStyle = (x + y) % 2 ? 'rgba(0,0,0,0.38)' : 'rgba(255,245,225,0.12)';
          g.fillRect(x * s, y * s, s, s);
        }
      g.fillStyle = dark;
      for (let i = 0; i <= n; i++) {
        g.fillRect(i * s - 1, 0, 2, S);
        g.fillRect(0, i * s - 1, S, 2);
      }
    } else {
      const n = 8;
      const s = S / n;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,250,235'},${0.03 + r() * 0.06})`;
          g.fillRect(x * s, y * s, s, s);
        }
      g.fillStyle = 'rgba(0,0,0,0.35)';
      for (let i = 0; i <= n; i++) {
        g.fillRect(i * s - 1, 0, 2, S);
        g.fillRect(0, i * s - 1, S, 2);
      }
    }
    // Verfall: Staub, Flecken, Risse
    for (let i = 0; i < decay * 14; i++) {
      const x = r() * S;
      const y = r() * S;
      const rad = 10 + r() * 40;
      const grad = g.createRadialGradient(x, y, 0, x, y, rad);
      grad.addColorStop(0, `rgba(20,14,10,${0.15 + r() * 0.2})`);
      grad.addColorStop(1, 'rgba(20,14,10,0)');
      g.fillStyle = grad;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    g.strokeStyle = 'rgba(10,6,4,0.5)';
    g.lineWidth = 1.5;
    for (let i = 0; i < decay * 4; i++) {
      let x = r() * S;
      let y = r() * S;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (r() - 0.5) * 40;
        y += (r() - 0.5) * 40;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  });
}

// ---------- Tapeten ----------

/** Eine Kachel Tapete: 6 Felder breit, 2,6 Felder hoch (Wandhöhe außen). */
const WP_UNITS_W = 6;
const WP_UNITS_H = 2.6;

function motif(g: CanvasRenderingContext2D, m: WallMotif, ink: string, W: number, H: number): void {
  g.fillStyle = ink;
  g.strokeStyle = ink;
  const step = W / WP_UNITS_W / 2; // zwei Rapporte pro Feld
  if (m === 'stripes') {
    for (let x = 0; x < W; x += step) {
      g.fillRect(x, 0, step * 0.32, H);
      g.fillRect(x + step * 0.5, 0, 2, H);
    }
  } else if (m === 'diamonds') {
    g.lineWidth = 2;
    for (let y = 0; y < H + step; y += step)
      for (let x = 0; x < W + step; x += step) {
        g.beginPath();
        g.moveTo(x, y - step / 2);
        g.lineTo(x + step / 2, y);
        g.lineTo(x, y + step / 2);
        g.lineTo(x - step / 2, y);
        g.closePath();
        g.stroke();
      }
  } else if (m === 'tiles') {
    // Küche: helle Fliesen bis Schulterhöhe
    const tile = step * 0.5;
    const top = H * 0.45;
    for (let y = H - top; y < H; y += tile)
      for (let x = 0; x < W; x += tile) {
        g.globalAlpha = 0.5 + ((x * 7 + y * 3) % 5) / 12;
        g.fillRect(x + 1, y + 1, tile - 2, tile - 2);
      }
    g.globalAlpha = 1;
  } else {
    // Damast: stilisierte Blüten in versetztem Raster
    for (let y = step / 2, row = 0; y < H + step; y += step * 0.9, row++)
      for (let x = row % 2 ? step / 2 : 0; x < W + step; x += step) {
        g.beginPath();
        g.ellipse(x, y, step * 0.13, step * 0.28, 0, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.ellipse(x, y, step * 0.28, step * 0.1, 0, 0, Math.PI * 2);
        g.fill();
        g.fillRect(x - 1, y - step * 0.42, 2, step * 0.84);
      }
  }
}

function wallpaperTexture(wp: Wallpaper, decay: number, seed: number): CanvasTexture {
  const r = rng(seed);
  const W = 512;
  const H = 224;
  const tex = canvasTexture(W, H, (g) => {
    g.fillStyle = wp.base;
    g.fillRect(0, 0, W, H);
    motif(g, wp.motif, wp.ink, W, H);
    // Schatten von oben, wie unter einer Decke
    const top = g.createLinearGradient(0, 0, 0, H * 0.5);
    top.addColorStop(0, 'rgba(0,0,0,0.45)');
    top.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = top;
    g.fillRect(0, 0, W, H * 0.5);
    // Holzvertäfelung unten (0,45 Felder hoch) mit Handlauf
    const wain = H * (0.45 / WP_UNITS_H);
    g.fillStyle = '#2b1f17';
    g.fillRect(0, H - wain, W, wain);
    g.fillStyle = 'rgba(255,230,200,0.06)';
    for (let x = 8; x < W; x += 42) g.fillRect(x, H - wain + 6, 34, wain - 12);
    g.fillStyle = '#1a120d';
    g.fillRect(0, H - wain - 4, W, 5);
    // Verfall: Wasserflecken, abgelöste Bahnen, Risse
    for (let i = 0; i < decay * 6; i++) {
      const x = r() * W;
      const y = r() * (H - wain);
      const rad = 14 + r() * 36;
      const grad = g.createRadialGradient(x, y, rad * 0.4, x, y, rad);
      grad.addColorStop(0, 'rgba(40,30,15,0.28)');
      grad.addColorStop(0.85, 'rgba(25,18,8,0.45)');
      grad.addColorStop(1, 'rgba(25,18,8,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.ellipse(x, y, rad, rad * 1.4, 0, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < decay * 4 - 0.5; i++) {
      // abgerissene Ecke: Putz kommt hervor
      const x = r() * W;
      const y = r() * (H - wain) * 0.7;
      const w = 18 + r() * 26;
      const h = 30 + r() * 50;
      g.fillStyle = '#4d453a';
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + w, y + r() * 10);
      g.lineTo(x + w * 0.6, y + h);
      g.lineTo(x - w * 0.2, y + h * 0.7);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.5)';
      g.lineWidth = 2;
      g.stroke();
    }
  });
  tex.wrapS = RepeatWrapping;
  tex.wrapT = ClampToEdgeWrapping;
  return tex;
}

// ---------- Möbel aus einfachen Formen ----------

interface Part {
  geo: BufferGeometry;
  color: string;
}

const WOODS = ['#3a281c', '#4a3222', '#2e2018', '#563a24'];
const FABRICS = ['#6e1c26', '#2c4a3a', '#3a3560', '#5a4a2a', '#4a2a3a'];
const BOOKS = [
  '#6e1c26',
  '#2c4a3a',
  '#3a3560',
  '#7a5a2a',
  '#2a2a2a',
  '#5a3020',
  '#4a5a6a',
  '#8a7a5a',
];
const BRASS = '#b08a4a';
const MARBLE = '#a8a298';

function box(
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  color: string,
): Part {
  return { geo: new BoxGeometry(w, h, d).translate(x, y, z), color };
}
function cyl(
  rt: number,
  rb: number,
  h: number,
  x: number,
  y: number,
  z: number,
  color: string,
  seg = 10,
): Part {
  return { geo: new CylinderGeometry(rt, rb, h, seg).translate(x, y, z), color };
}

/** Teile eines Möbels in eigenen Koordinaten: Mitte der Grundfläche, Vorderseite nach +z. */
export function furnitureParts(item: string, seed: number, decay: number): Part[] {
  const r = rng(seed);
  const wood = WOODS[Math.floor(r() * WOODS.length)]!;
  const fabric = FABRICS[Math.floor(r() * FABRICS.length)]!;
  const p: Part[] = [];
  const legs = (w: number, d: number, h: number, t = 0.06) => {
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        p.push(box(t, h, t, (sx * (w - t)) / 2, h / 2, (sz * (d - t)) / 2, shade(wood, 0.8)));
  };
  switch (item) {
    case 'clock':
      p.push(box(0.5, 1.9, 0.35, 0, 0.95, 0, wood));
      p.push(box(0.56, 0.14, 0.4, 0, 1.97, 0, shade(wood, 0.7)));
      p.push({
        geo: new CylinderGeometry(0.17, 0.17, 0.03, 18)
          .rotateX(Math.PI / 2)
          .translate(0, 1.6, 0.18),
        color: '#d8ccb0',
      });
      p.push(box(0.04, 0.5, 0.02, 0, 1.05, 0.18, BRASS));
      p.push({
        geo: new CylinderGeometry(0.08, 0.08, 0.02, 12)
          .rotateX(Math.PI / 2)
          .translate(0, 0.78, 0.19),
        color: BRASS,
      });
      break;
    case 'console':
      p.push(box(1.1, 0.06, 0.42, 0, 0.78, 0, wood));
      legs(1.0, 0.36, 0.75);
      p.push(
        cyl(
          0.06,
          0.11,
          0.3,
          -0.3,
          0.96,
          0,
          ['#2a4a5a', '#7a2a2a', '#c8c0a8'][Math.floor(r() * 3)]!,
        ),
      );
      p.push(box(0.5, 0.35, 0.04, 0.2, 1.0, -0.18, BRASS));
      break;
    case 'bench':
      p.push(box(1.3, 0.1, 0.45, 0, 0.45, 0, fabric));
      legs(1.25, 0.4, 0.4);
      break;
    case 'coatrack':
      p.push(cyl(0.2, 0.22, 0.05, 0, 0.025, 0, shade(wood, 0.7)));
      p.push(cyl(0.035, 0.04, 1.7, 0, 0.85, 0, wood));
      p.push(box(0.5, 0.04, 0.04, 0, 1.65, 0, wood));
      p.push(
        box(
          0.32,
          0.75,
          0.16,
          0.12,
          1.22,
          0.06,
          ['#2a2a30', '#4a3a2a', '#3a1c22'][Math.floor(r() * 3)]!,
        ),
      );
      if (r() < 0.6)
        p.push(
          cyl(0.16, 0.16, 0.04, -0.15, 1.72, 0, '#1c1a1e'),
          cyl(0.1, 0.11, 0.12, -0.15, 1.78, 0, '#1c1a1e'),
        );
      break;
    case 'umbrella':
      p.push(cyl(0.15, 0.13, 0.55, 0, 0.275, 0, '#4a4a52'));
      for (let i = 0; i < 2; i++)
        p.push(cyl(0.015, 0.015, 0.75, (i - 0.5) * 0.08, 0.5, 0, i ? '#1c1a1e' : '#5a1c22', 6));
      break;
    case 'palm': {
      p.push(cyl(0.22, 0.16, 0.42, 0, 0.21, 0, '#8a4a2a'));
      const leaf = decay > 0.6 ? '#5a5a2a' : '#2f5a32';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + r();
        const g = new BoxGeometry(0.08, 0.9, 0.02)
          .translate(0, 0.45, 0)
          .rotateZ(0.6 + r() * 0.4)
          .rotateY(a)
          .translate(0, 0.42, 0);
        p.push({ geo: g, color: shade(leaf, 0.8 + r() * 0.4) });
      }
      break;
    }
    case 'sofa':
      p.push(box(1.9, 0.38, 0.8, 0, 0.27, 0, fabric));
      p.push(box(1.9, 0.5, 0.2, 0, 0.65, -0.3, shade(fabric, 0.85)));
      p.push(
        box(0.2, 0.25, 0.8, -0.85, 0.55, 0, shade(fabric, 0.9)),
        box(0.2, 0.25, 0.8, 0.85, 0.55, 0, shade(fabric, 0.9)),
      );
      legs(1.8, 0.7, 0.08, 0.08);
      break;
    case 'armchair':
      p.push(box(0.8, 0.38, 0.75, 0, 0.29, 0, fabric));
      p.push(box(0.8, 0.6, 0.18, 0, 0.75, -0.3, shade(fabric, 0.85)));
      p.push(
        box(0.15, 0.22, 0.75, -0.33, 0.58, 0, shade(fabric, 0.9)),
        box(0.15, 0.22, 0.75, 0.33, 0.58, 0, shade(fabric, 0.9)),
      );
      legs(0.75, 0.7, 0.1, 0.07);
      break;
    case 'lamptable':
      p.push(
        cyl(0.25, 0.25, 0.05, 0, 0.62, 0, wood),
        cyl(0.04, 0.06, 0.6, 0, 0.3, 0, wood),
        cyl(0.14, 0.16, 0.03, 0, 0.015, 0, wood),
      );
      p.push(cyl(0.03, 0.06, 0.3, 0, 0.8, 0, BRASS));
      p.push(cyl(0.1, 0.2, 0.25, 0, 1.05, 0, decay > 0.6 ? '#a09070' : '#e8c070', 12));
      break;
    case 'fireplace':
      p.push(box(1.5, 1.2, 0.5, 0, 0.6, 0, '#5a5550'));
      p.push(box(1.65, 0.1, 0.6, 0, 1.25, 0.02, '#3c3834'));
      p.push(box(0.8, 0.62, 0.05, 0, 0.36, 0.24, '#0d0a0a'));
      if (decay < 0.7) p.push(box(0.55, 0.1, 0.06, 0, 0.1, 0.25, '#ff7a2a'));
      p.push(
        cyl(0.05, 0.07, 0.22, -0.55, 1.41, 0, BRASS),
        cyl(0.05, 0.07, 0.22, 0.55, 1.41, 0, BRASS),
      );
      break;
    case 'shelf': {
      p.push(box(2.0, 2.1, 0.05, 0, 1.05, -0.2, shade(wood, 0.7)));
      p.push(box(0.06, 2.1, 0.45, -0.97, 1.05, 0, wood), box(0.06, 2.1, 0.45, 0.97, 1.05, 0, wood));
      const levels = [0.05, 0.55, 1.05, 1.55, 2.08];
      for (const y of levels) p.push(box(2.0, 0.05, 0.45, 0, y, 0, wood));
      for (let l = 0; l < 4; l++) {
        let x = -0.92;
        while (x < 0.9) {
          const bw = 0.04 + r() * 0.06;
          if (r() < 0.08 + decay * 0.15) {
            x += bw * 2; // Lücke
            continue;
          }
          const bh = 0.26 + r() * 0.16;
          if (x + bw > 0.92) break;
          const lean = r() < 0.06 ? 0.25 : 0;
          const g = new BoxGeometry(bw, bh, 0.3)
            .rotateZ(lean)
            .translate(x + bw / 2, levels[l]! + 0.025 + bh / 2, 0.02);
          p.push({ geo: g, color: BOOKS[Math.floor(r() * BOOKS.length)]! });
          x += bw + 0.005;
        }
      }
      break;
    }
    case 'desk':
      p.push(box(1.2, 0.06, 0.65, 0, 0.75, 0, wood));
      p.push(
        box(0.35, 0.72, 0.6, -0.4, 0.36, 0, shade(wood, 0.85)),
        box(0.35, 0.72, 0.6, 0.4, 0.36, 0, shade(wood, 0.85)),
      );
      p.push(box(0.4, 0.04, 0.3, 0.1, 0.8, 0.05, '#d8ccb0'));
      p.push(
        cyl(0.03, 0.03, 0.16, -0.4, 0.86, -0.15, '#e8e0c8', 6),
        cyl(0.0, 0.025, 0.06, -0.4, 0.97, -0.15, '#ffd070', 6),
      );
      break;
    case 'globe':
      p.push(cyl(0.18, 0.22, 0.05, 0, 0.025, 0, wood), cyl(0.03, 0.03, 0.5, 0, 0.3, 0, wood));
      p.push({ geo: new SphereGeometry(0.25, 14, 10).translate(0, 0.78, 0), color: '#4a6a6a' });
      p.push({
        geo: new CylinderGeometry(0.27, 0.27, 0.03, 20, 1, true)
          .rotateX(Math.PI / 2)
          .rotateY(0.4)
          .translate(0, 0.78, 0),
        color: BRASS,
      });
      break;
    case 'books': {
      let y = 0;
      const n = 3 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const h = 0.05 + r() * 0.05;
        p.push({
          geo: new BoxGeometry(0.3 + r() * 0.1, h, 0.22 + r() * 0.08)
            .rotateY((r() - 0.5) * 0.6)
            .translate(0, y + h / 2, 0),
          color: BOOKS[Math.floor(r() * BOOKS.length)]!,
        });
        y += h;
      }
      break;
    }
    case 'stove':
      p.push(box(1.1, 0.85, 0.65, 0, 0.425, 0, '#26221f'));
      p.push(box(1.16, 0.05, 0.7, 0, 0.875, 0, '#3a3532'));
      p.push(
        box(0.45, 0.35, 0.03, -0.2, 0.4, 0.33, '#141210'),
        box(0.25, 0.08, 0.03, 0.3, 0.6, 0.33, BRASS),
      );
      p.push(cyl(0.08, 0.08, 1.35, 0.35, 1.55, -0.2, '#26221f'));
      p.push(
        cyl(0.16, 0.14, 0.2, -0.25, 1.0, 0.05, ['#6a6a70', '#7a4a2a'][Math.floor(r() * 2)]!, 12),
      );
      if (decay < 0.6) p.push(box(0.3, 0.06, 0.04, -0.2, 0.25, 0.34, '#ff7a2a'));
      break;
    case 'dresser': {
      p.push(box(1.5, 0.85, 0.5, 0, 0.425, 0, wood));
      p.push(
        box(0.6, 0.6, 0.02, -0.35, 0.42, 0.25, shade(wood, 0.8)),
        box(0.6, 0.6, 0.02, 0.35, 0.42, 0.25, shade(wood, 0.8)),
      );
      p.push(box(1.5, 1.15, 0.05, 0, 1.42, -0.22, shade(wood, 0.75)));
      p.push(
        box(0.06, 1.15, 0.25, -0.72, 1.42, -0.1, wood),
        box(0.06, 1.15, 0.25, 0.72, 1.42, -0.1, wood),
      );
      const plate = r() < 0.5 ? '#d8d2c0' : '#a8b8c8';
      for (const y of [1.25, 1.65]) {
        p.push(box(1.5, 0.04, 0.25, 0, y - 0.15, -0.1, wood));
        for (let i = 0; i < 5; i++) {
          if (r() < decay * 0.35) continue; // zerbrochen, fehlt
          p.push({
            geo: new CylinderGeometry(0.12, 0.12, 0.02, 14)
              .rotateX(Math.PI / 2 - 0.2)
              .translate(-0.56 + i * 0.28, y, -0.08),
            color: plate,
          });
        }
      }
      p.push(box(1.6, 0.06, 0.3, 0, 2.02, -0.1, shade(wood, 0.7)));
      break;
    }
    case 'kitchentable':
      p.push(box(1.5, 0.07, 0.85, 0, 0.75, 0, wood));
      legs(1.4, 0.75, 0.72, 0.08);
      p.push(cyl(0.1, 0.08, 0.06, 0.3, 0.82, 0.1, '#d8d2c0', 12));
      break;
    case 'barrel':
      p.push(cyl(0.25, 0.25, 0.85, 0, 0.425, 0, wood, 12));
      p.push(
        cyl(0.265, 0.265, 0.05, 0, 0.2, 0, '#2a2828', 12),
        cyl(0.265, 0.265, 0.05, 0, 0.65, 0, '#2a2828', 12),
      );
      break;
    case 'chair':
      p.push(box(0.45, 0.05, 0.45, 0, 0.45, 0, wood));
      legs(0.42, 0.42, 0.43, 0.05);
      p.push(box(0.45, 0.45, 0.05, 0, 0.72, -0.2, wood));
      break;
    case 'bust':
      p.push(
        box(0.4, 1.0, 0.4, 0, 0.5, 0, MARBLE),
        box(0.46, 0.08, 0.46, 0, 1.04, 0, shade(MARBLE, 0.85)),
      );
      p.push(box(0.36, 0.18, 0.2, 0, 1.17, 0, '#c0b8ac'));
      p.push({
        geo: new SphereGeometry(0.13, 12, 10).scale(1, 1.2, 1).translate(0, 1.4, 0),
        color: '#c0b8ac',
      });
      break;
    case 'vase':
      p.push(cyl(0.15, 0.17, 0.7, 0, 0.35, 0, MARBLE));
      p.push(
        cyl(0.1, 0.17, 0.4, 0, 0.9, 0, ['#2a4a5a', '#5a2a2a', '#2a3a2a'][Math.floor(r() * 3)]!, 12),
      );
      for (let i = 0; i < 4; i++) {
        const g = new BoxGeometry(0.015, 0.4, 0.015)
          .translate(0, 0.2, 0)
          .rotateZ((r() - 0.5) * 0.7)
          .rotateY(r() * 6)
          .translate(0, 1.08, 0);
        p.push({ geo: g, color: '#5a4a32' });
      }
      break;
    case 'stairs': {
      // Treppe ins Obergeschoss: steigt nach hinten an, Läufer auf den Stufen, Geländer links
      const steps = 10;
      const rise = 2.4 / steps;
      const run = 3.2 / steps;
      for (let i = 0; i < steps; i++) {
        const top = (i + 1) * rise;
        const z = 1.6 - (i + 0.5) * run;
        p.push(box(1.6, top, run, 0, top / 2, z, i % 2 ? wood : shade(wood, 0.9)));
        p.push(box(0.9, 0.02, run * 0.92, 0.1, top + 0.01, z, '#6e1c26'));
      }
      for (let i = 0; i <= steps; i += 2) {
        const top = Math.max(1, i) * rise;
        p.push(box(0.06, 0.85, 0.06, -0.74, top + 0.42, 1.6 - (i + 0.5) * run, shade(wood, 0.8)));
      }
      const rail = new BoxGeometry(0.08, 0.07, Math.hypot(3.2, 2.4))
        .rotateX(Math.atan2(2.4, 3.2))
        .translate(-0.74, 0.85 + 1.2 + rise / 2, 0);
      p.push({ geo: rail, color: shade(wood, 0.7) });
      // Antrittspfosten mit Kugel
      p.push(box(0.14, 1.0, 0.14, -0.74, 0.5, 1.5, shade(wood, 0.8)));
      p.push({
        geo: new SphereGeometry(0.09, 10, 8).translate(-0.74, 1.08, 1.5),
        color: '#b08a4a',
      });
      break;
    }
    case 'diningtable': {
      // Lange Tafel mit Tischdecke und Kerzenleuchter, Stühle an den Längsseiten
      p.push(box(2.4, 0.07, 0.8, 0, 0.76, 0, wood));
      legs(2.3, 0.7, 0.73, 0.08);
      p.push(box(2.0, 0.015, 0.82, 0, 0.8, 0, '#d8d2c0'));
      p.push(cyl(0.05, 0.09, 0.05, 0, 0.83, 0, '#b08a4a', 10));
      p.push(cyl(0.02, 0.02, 0.3, 0, 0.98, 0, '#b08a4a', 6));
      for (const x of [-0.18, 0, 0.18]) p.push(cyl(0.025, 0.025, 0.14, x, 1.18, 0, '#e8e0c8', 6));
      p.push(box(0.4, 0.02, 0.02, 0, 1.11, 0, '#b08a4a'));
      for (const x of [-0.75, 0, 0.75])
        for (const side of [-1, 1]) {
          p.push(box(0.42, 0.05, 0.36, x, 0.45, side * 0.55, wood));
          p.push(box(0.42, 0.5, 0.05, x, 0.72, side * 0.71, wood));
        }
      break;
    }
    case 'sideboard':
      p.push(box(1.6, 0.85, 0.48, 0, 0.47, 0, wood));
      p.push(box(1.66, 0.05, 0.52, 0, 0.92, 0, shade(wood, 0.75)));
      for (const x of [-0.4, 0.4]) p.push(box(0.6, 0.55, 0.02, x, 0.5, 0.25, shade(wood, 1.15)));
      p.push(cyl(0.12, 0.12, 0.02, -0.4, 0.96, 0, '#d8d2c0', 14));
      p.push(cyl(0.07, 0.09, 0.28, 0.45, 1.08, 0, '#8a8a92', 10));
      break;
  }
  return p;
}

function colorize(geo: BufferGeometry, color: string): BufferGeometry {
  const c = new Color(color);
  const n = geo.getAttribute('position').count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new Float32BufferAttribute(arr, 3));
  // Alle Teile müssen dieselben Attribute haben, damit sie zusammengefasst werden können
  return geo.index ? geo.toNonIndexed() : geo;
}

function placeParts(parts: Part[], p: Placement): BufferGeometry[] {
  return parts.map((part) => colorize(part.geo.rotateY(p.yaw).translate(p.x, 0, p.z), part.color));
}

function cobwebTexture(): Texture {
  return canvasTexture(128, 128, (g) => {
    g.strokeStyle = 'rgba(220,220,230,0.55)';
    g.lineWidth = 1.2;
    const ox = 0;
    const oy = 0;
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * (Math.PI / 2);
      g.beginPath();
      g.moveTo(ox, oy);
      g.lineTo(ox + Math.cos(a) * 128, oy + Math.sin(a) * 128);
      g.stroke();
    }
    for (let rad = 18; rad < 128; rad += 16) {
      g.beginPath();
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * (Math.PI / 2);
        const sag = i % 2 ? 0.9 : 1;
        const x = ox + Math.cos(a) * rad * sag;
        const y = oy + Math.sin(a) * rad * sag;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
  });
}

function lightTexture(): Texture {
  return canvasTexture(128, 128, (g) => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  });
}

export interface RoomVisuals {
  /** Flackern verfallener Räume */
  update(time: number): void;
}

export function buildRooms(
  scene: Scene,
  looks: RoomLook[],
  toon: (opts: {
    map?: Texture;
    vertexColors?: boolean;
    color?: string | number;
  }) => MeshToonMaterial,
  seed: number,
): RoomVisuals {
  const furnitureGeos: BufferGeometry[] = [];
  const webGeos: BufferGeometry[] = [];
  const pools: { mat: MeshBasicMaterial; base: number; flicker: number; phase: number }[] = [];
  const lightTex = lightTexture();

  looks.forEach((look, i) => {
    const { room } = look;
    // Boden
    const ftex = floorTexture(look.kind.floorPattern, look.floor, look.decay, seed * 13 + i);
    ftex.wrapS = ftex.wrapT = RepeatWrapping;
    ftex.repeat.set(room.w / 2, room.d / 2);
    const floor = new Mesh(new PlaneGeometry(room.w, room.d), toon({ map: ftex }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(room.x + room.w / 2, 0, room.z + room.d / 2);
    floor.receiveShadow = true;
    scene.add(floor);

    // Tapete auf Rück- und linker Wand, als ein Mesh pro Raum
    const wtex = wallpaperTexture(look.wallpaper, look.decay, seed * 17 + i);
    const panels: BufferGeometry[] = [];
    for (const run of look.walls) {
      const len = run.to - run.from;
      const g = new PlaneGeometry(len, run.height);
      const uv = g.getAttribute('uv');
      const pos = g.getAttribute('position');
      for (let k = 0; k < uv.count; k++) {
        // Westwände werden um 90° gedreht, dabei kehrt sich die Richtung um
        const along = run.from + len / 2 + (run.edge === 'north' ? 1 : -1) * pos.getX(k);
        const y = run.height / 2 + pos.getY(k);
        uv.setXY(k, along / WP_UNITS_W, y / WP_UNITS_H);
      }
      g.translate(0, run.height / 2, 0);
      if (run.edge === 'north') g.translate(run.from + len / 2, 0, room.z + WALL_FACE);
      else g.rotateY(Math.PI / 2).translate(room.x + WALL_FACE, 0, run.from + len / 2);
      panels.push(g);
    }
    if (panels.length > 0) {
      const wall = new Mesh(mergeGeometries(panels), toon({ map: wtex }));
      wall.receiveShadow = true;
      scene.add(wall);
    }

    // Möbel
    for (const f of look.furniture)
      furnitureGeos.push(...placeParts(furnitureParts(f.item, f.seed, look.decay), f));

    // Bilderrahmen, in verfallenen Räumen schief
    for (const fr of look.frames) {
      const r = rng(fr.seed);
      const tilt = r() < look.decay ? (r() - 0.5) * 0.35 : 0;
      const frameColor = r() < 0.6 ? BRASS : '#2e2018';
      const canvas = ['#3a3028', '#2a3038', '#40302a', '#283028', '#4a4038'][Math.floor(r() * 5)]!;
      const parts: Part[] = [
        {
          geo: new BoxGeometry(fr.w, fr.h, 0.05).rotateZ(tilt).translate(0, fr.y, 0.025),
          color: frameColor,
        },
        {
          geo: new BoxGeometry(fr.w - 0.12, fr.h - 0.12, 0.02)
            .rotateZ(tilt)
            .translate(0, fr.y, 0.055),
          color: canvas,
        },
        // angedeutetes Gesicht: heller Fleck oben in der Mitte
        {
          geo: new BoxGeometry(fr.w * 0.25, fr.h * 0.22, 0.01)
            .rotateZ(tilt)
            .translate(0, fr.y + fr.h * 0.12, 0.068),
          color: '#8a7a68',
        },
      ];
      const place: Placement =
        fr.edge === 'north'
          ? { item: 'frame', x: fr.at, z: room.z + WALL_FACE, yaw: 0, seed: fr.seed }
          : { item: 'frame', x: room.x + WALL_FACE, z: fr.at, yaw: Math.PI / 2, seed: fr.seed };
      furnitureGeos.push(...placeParts(parts, place));
    }

    // Spinnweben in den Ecken
    const heightAt = (edge: 'north' | 'west') =>
      Math.min(...look.walls.filter((w) => w.edge === edge).map((w) => w.height), 9);
    for (const c of look.cobwebs) {
      const h =
        c === 'nw'
          ? Math.max(heightAt('north'), heightAt('west'))
          : heightAt(c === 'ne' ? 'north' : 'west');
      if (!isFinite(h) || h > 5) continue;
      const size = 0.7;
      const g = new PlaneGeometry(size, size);
      // Textur hat die Ecke oben links; je nach Ecke spiegeln
      if (c === 'ne') g.scale(-1, 1, 1);
      g.rotateY(Math.PI / 4);
      const x = c === 'ne' ? room.x + room.w - 0.3 : room.x + 0.3;
      const z = c === 'sw' ? room.z + room.d - 0.3 : room.z + 0.3;
      g.translate(x, h - size / 2 + 0.02, z);
      webGeos.push(g);
    }

    // Lichtfarbe des Raums als weicher Lichtfleck (billiger als eine Punktlampe pro Raum)
    const mat = new MeshBasicMaterial({
      map: lightTex,
      color: look.kind.light,
      transparent: true,
      opacity: 0.22,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const pool = new Mesh(new PlaneGeometry(room.w * 1.1, room.d * 1.1), mat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(room.x + room.w / 2, 0.02, room.z + room.d / 2);
    pool.renderOrder = 1;
    scene.add(pool);
    const base = 0.26 - look.decay * 0.1;
    pools.push({ mat, base, flicker: look.decay > 0.6 ? look.decay : 0, phase: i * 1.7 });
  });

  if (furnitureGeos.length > 0) {
    const mesh = new Mesh(
      mergeGeometries(furnitureGeos),
      toon({ vertexColors: true, color: 0xffffff }),
    );
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
  if (webGeos.length > 0) {
    const webs = new Mesh(
      mergeGeometries(webGeos),
      new MeshBasicMaterial({
        map: cobwebTexture(),
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
      }),
    );
    scene.add(webs);
  }

  return {
    update(time: number) {
      for (const p of pools) {
        if (p.flicker === 0) {
          p.mat.opacity = p.base;
          continue;
        }
        // Verfallene Räume: das Licht stottert ab und zu
        const s = Math.sin(time * 2.3 + p.phase) + Math.sin(time * 7.1 + p.phase * 2);
        p.mat.opacity =
          s > 1.6 ? p.base * 0.3 : p.base * (0.85 + Math.sin(time * 13 + p.phase) * 0.08);
      }
    },
  };
}
