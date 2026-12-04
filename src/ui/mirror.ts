/**
 * Der Spiegel der Gräfin: Er ersetzt die „Lebenspunkte“ des Hauses.
 * Jeder Besucher, der bis in die Ahnengalerie kommt, schlägt einen Riss hinein.
 * Bei 0 Hausfrieden zerspringt er.
 *
 * Die Risse sind feste, zufällig wirkende Linien. HUD (SVG) und Spielszene (Canvas-Textur)
 * zeichnen dieselben Linien, damit beide denselben Zustand zeigen.
 */

/** Spiegelglas: Oval in einem 100 × 130 großen Feld */
export const MIRROR = { w: 100, h: 130, cx: 50, cy: 65, rx: 40, ry: 54 } as const;

type Pt = [number, number];

/** Kleiner, fester Zufallsgenerator: gleiche Risse bei jedem Start */
function rng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function inside([x, y]: Pt): boolean {
  return ((x - MIRROR.cx) / MIRROR.rx) ** 2 + ((y - MIRROR.cy) / MIRROR.ry) ** 2 <= 1;
}

/**
 * Risse in der Reihenfolge, in der sie erscheinen. Zuerst Strahlen vom Einschlag aus,
 * dann Querrisse zwischen den Strahlen, die das Glas in Scherben teilen.
 */
export const CRACKS: Pt[][] = (() => {
  const r = rng(7);
  const impact: Pt = [44, 52];
  const rays: Pt[][] = [];
  const count = 9;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + r() * 0.5;
    const line: Pt[] = [impact];
    let [x, y] = impact;
    let dir = a;
    for (let step = 0; step < 12; step++) {
      dir += (r() - 0.5) * 0.5;
      const len = 5 + r() * 5;
      const next: Pt = [x + Math.cos(dir) * len, y + Math.sin(dir) * len];
      if (!inside(next)) break;
      line.push(next);
      [x, y] = next;
    }
    rays.push(line);
  }
  // Querrisse: verbinden Punkte benachbarter Strahlen in verschiedenen Abständen
  const rings: Pt[][] = [];
  for (const depth of [1, 3, 2, 4]) {
    for (let i = 0; i < count; i++) {
      const a = rays[i]![depth];
      const b = rays[(i + 1) % count]![depth];
      if (!a || !b || r() < 0.35) continue;
      const mid: Pt = [(a[0] + b[0]) / 2 + (r() - 0.5) * 4, (a[1] + b[1]) / 2 + (r() - 0.5) * 4];
      rings.push([a, mid, b]);
    }
  }
  // Erst wenige lange Strahlen, dann abwechselnd mehr Strahlen und Querrisse
  const order: Pt[][] = [];
  const rayOrder = [0, 4, 7, 2, 5, 8, 1, 6, 3];
  rayOrder.forEach((ri, k) => {
    order.push(rays[ri]!);
    if (k >= 2) order.push(...rings.splice(0, 2));
  });
  order.push(...rings);
  return order;
})();

/** Wie viele Risse bei diesem Zustand (0 = heil, 1 = zersprungen) zu sehen sind */
export function crackCount(damage: number): number {
  if (damage <= 0) return 0;
  return Math.max(1, Math.min(CRACKS.length, Math.round(damage * CRACKS.length)));
}

const toPath = (line: Pt[]) =>
  line.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');

/**
 * Spiegel als SVG fürs HUD.
 * @param damage 0 = heil, 1 = zersprungen
 */
export function mirrorSvg(damage: number, size = 64): string {
  const { w, h, cx, cy, rx, ry } = MIRROR;
  const n = crackCount(damage);
  const cracks = CRACKS.slice(0, n).map(toPath).join('');
  const broken = damage >= 1;
  // Ornamentrahmen: zwei Ovale, Krone oben, Zapfen unten
  return `<svg class="mirror-svg" width="${size}" height="${Math.round((size * h) / w)}" viewBox="-6 -10 ${w + 12} ${h + 18}" aria-hidden="true">
  <defs>
    <radialGradient id="mg-glass" cx="0.38" cy="0.3" r="0.85">
      <stop offset="0" stop-color="${broken ? '#3a3440' : '#c9d4e6'}"/>
      <stop offset="0.45" stop-color="${broken ? '#201c26' : '#59657d'}"/>
      <stop offset="1" stop-color="#14111a"/>
    </radialGradient>
    <linearGradient id="mg-frame" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#d9b77a"/>
      <stop offset="0.5" stop-color="#8a6a3c"/>
      <stop offset="1" stop-color="#3e2e1a"/>
    </linearGradient>
    <clipPath id="mg-clip"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath>
  </defs>
  <path d="M${cx - 14} ${cy - ry - 4} Q${cx} ${cy - ry - 20} ${cx + 14} ${cy - ry - 4} Q${cx} ${cy - ry - 10} ${cx - 14} ${cy - ry - 4}Z" fill="url(#mg-frame)" stroke="#000" stroke-width="2"/>
  <circle cx="${cx}" cy="${cy - ry - 12}" r="3.5" fill="#a3162c" stroke="#000" stroke-width="1.5"/>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx + 8}" ry="${ry + 8}" fill="url(#mg-frame)" stroke="#000" stroke-width="2.5"/>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx + 3}" ry="${ry + 3}" fill="none" stroke="#2a1d10" stroke-width="2"/>
  <path d="M${cx - 8} ${cy + ry + 6} L${cx} ${cy + ry + 15} L${cx + 8} ${cy + ry + 6}Z" fill="url(#mg-frame)" stroke="#000" stroke-width="2"/>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#mg-glass)" stroke="#000" stroke-width="2"/>
  <g clip-path="url(#mg-clip)">
    <path class="mirror-shine" d="M${cx - 26} ${cy - 30} Q${cx - 18} ${cy - 46} ${cx - 2} ${cy - 50}" fill="none" stroke="#fff" stroke-opacity="${broken ? 0 : 0.45}" stroke-width="4" stroke-linecap="round"/>
    <g fill="none" stroke-linejoin="round" stroke-linecap="round">
      <path d="${cracks}" stroke="#000" stroke-width="3.2" stroke-opacity="0.85"/>
      <path d="${cracks}" stroke="#e8eefc" stroke-width="1.1"/>
    </g>
  </g>
</svg>`;
}

/** Zeichnet Glas und Risse in einen Canvas (Textur für den Spiegel in der Szene). */
export function drawMirror(ctx: CanvasRenderingContext2D, damage: number): void {
  const { w, h, cx, cy, rx, ry } = MIRROR;
  const s = ctx.canvas.width / w;
  ctx.save();
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.scale(s, ctx.canvas.height / h);
  const g = ctx.createRadialGradient(cx - 10, cy - 20, 4, cx, cy, ry);
  const broken = damage >= 1;
  g.addColorStop(0, broken ? '#3a3440' : '#d5def0');
  g.addColorStop(0.5, broken ? '#201c26' : '#5d6984');
  g.addColorStop(1, '#14111a');
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const [width, color] of [
    [3.2, 'rgba(0,0,0,0.85)'],
    [1.1, '#e8eefc'],
  ] as const) {
    ctx.beginPath();
    for (const line of CRACKS.slice(0, crackCount(damage))) {
      line.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    }
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  ctx.restore();
}
