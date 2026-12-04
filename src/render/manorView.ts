import {
  AmbientLight,
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DataTexture,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  NearestFilter,
  PlaneGeometry,
  PointLight,
  Raycaster,
  RingGeometry,
  Scene,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  type Texture,
  TextureLoader,
  TorusGeometry,
  Vector2,
  Vector3,
  type Camera,
} from 'three';
import type { Game, GameEvent, Haunt, Visitor } from '../game/simulation';
import { SCARE_TYPES, type MapDef, type ScareType, type VisitorDef } from '../game/types';
import { drawIcon, SCARE_COLORS } from '../ui/icons';
import { drawMirror, MIRROR } from '../ui/mirror';
import { furnish } from '../game/rooms';
import { doorInfos, doorOffsets, DOOR_WIDTH, type DoorInfo } from '../game/navigation';
import type { Vec2 } from '../game/types';
import { fearOf, fearStage, pulseOf, type FearStage } from '../game/fear';
import { buildRooms, type RoomVisuals } from './roomView';
import type { VisitorReaction } from '../game/reactions';

/**
 * Grafik der Graubox: baut das Herrenhaus aus einfachen Formen und zeigt den
 * Spielzustand an. Liest nur aus `Game`, verändert ihn nie.
 */

const WALL_HEIGHT = { outer: 2.6, inner: 1.1, cut: 0.35 } as const;
const WALL_THICKNESS = 0.18;
/** Türflügel: so weit schwingt er beim Öffnen auf (fast flach an die Wand) */
const DOOR_SWING = Math.PI * 0.94;
/** Bildschirm-rechts bei 45°-Kamera: (+x, −z) */
const SCREEN_RIGHT = new Vector3(1, 0, -1).normalize();

function toonGradient(): DataTexture {
  const tex = new DataTexture(
    new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]),
    3,
    1,
  );
  tex.minFilter = tex.magFilter = NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

interface VisitorView {
  root: Group;
  figure: Sprite;
  material: SpriteMaterial;
  badge: Sprite;
  /** Sprechblase neben dem Kopf: ? (nervös), Schweißtropfen (zittert), ! (flieht) */
  bubble: Sprite;
  stage: FearStage;
  /** Herzschlag: zählt Schläge hoch, die Blase pocht im Takt */
  beat: number;
  /** Aufpoppen der Blase bei neuer Angststufe 1 → 0 */
  pop: number;
  /** Nervöses Umsehen: Restdauer des Blicks zurück und Zeit bis zum nächsten */
  glance: number;
  nextGlance: number;
  facingRight: boolean;
  phase: number;
  /** Treffer-Blitz 1 → 0 und Farbe der Schreckensart */
  hit: number;
  hitColor: Color;
  /** Schreck-Sprung bei Flucht 1 → 0 */
  jump: number;
}

/** Ease-out mit Überschwingen: für Aufpoppen */
function easeOutBack(t: number): number {
  const c = 1.9;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
}

interface DoorView {
  info: DoorInfo;
  /** Drehpunkt am Scharnier */
  hinge: Group;
  closedAngle: number;
  openAngle: number;
  /** Schwelle: leuchtet in der Bauphase, blitzt rot bei „geht nicht“ */
  sill: Mesh;
  sillMat: MeshBasicMaterial;
  /** Symbol über der Tür in der Bauphase: Tür (offen) oder Schloss (zu) */
  icon: Sprite;
  shownOpen: boolean | null;
  shownDenied: boolean;
  /** Rütteln bei verweigertem Schließen 1 → 0 */
  rattle: number;
  /** Rotes Aufleuchten 1 → 0 */
  deny: number;
}

interface Pulse {
  mesh: Mesh;
  age: number;
  life: number;
  maxScale: number;
}

export class ManorView {
  readonly scene = new Scene();
  private readonly gradientMap = toonGradient();
  private readonly loader = new TextureLoader();
  private readonly figureTextures = new Map<string, { right: Texture; left: Texture }>();
  private readonly figureAspect = new Map<string, number>();
  private readonly badgeTextures = new Map<string, Texture>();
  private readonly bubbleTextures = new Map<FearStage, Texture>();
  private readonly visitorViews = new Map<number, VisitorView>();
  private readonly hauntViews = new Map<number, Group>();
  private readonly slotRings: Mesh[] = [];
  private readonly slotPick: Mesh[] = [];
  private readonly pulses: Pulse[] = [];
  private readonly rangeRing: Mesh;
  private readonly raycaster = new Raycaster();
  private readonly ringGeometry = new RingGeometry(0.85, 1, 48);
  private readonly heartLight: PointLight;
  private time = 0;
  /** Zusammenrücken je Besuchsgruppe 1 → 0 und Mittelpunkt der Gruppe */
  private readonly huddle = new Map<number, number>();
  private readonly partyCenter = new Map<number, { x: number; z: number }>();
  private readonly floating: Sprite[] = [];
  /** abgebaute Spukwesen, die gerade verschwinden */
  private readonly dying: { view: Group; age: number }[] = [];
  private heartFlash = 0;
  /** Spiegel der Gräfin: Textur mit Rissen, wird bei Schaden neu gezeichnet */
  private mirrorTexture: CanvasTexture | null = null;
  private mirrorHealth = -1;
  /** Besucher, durch dessen Augen gerade geschaut wird (First-Person), wird nicht gezeichnet */
  private hiddenVisitor: number | null = null;
  /** Hinweis-Ring der Einführung auf einem Bauplatz */
  private readonly coachRing: Mesh;
  private rooms: RoomVisuals | null = null;
  private readonly doorViews: DoorView[] = [];
  private readonly doorPick: Mesh[] = [];
  private readonly doorIcons = new Map<string, Texture>();
  /** Teppich auf dem aktuellen Weg: wird neu gelegt, wenn eine Tür auf- oder zugeht */
  private readonly runner = new Group();
  private readonly runnerMat: MeshToonMaterial;
  private runnerGlow = 0;

  constructor(
    private readonly game: Game,
    private readonly assetBase: string,
  ) {
    this.scene.background = new Color(0x0b090e);
    this.runnerMat = this.mat(0x5a1820);
    this.scene.add(this.runner);
    this.buildHouse(game.map);
    this.buildDoors(game.map);
    this.buildSlots(game.map);
    this.heartLight = this.buildHeart(game.map);
    this.buildLights(game.map);

    this.rangeRing = new Mesh(
      new RingGeometry(0.96, 1, 64),
      new MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    );
    this.rangeRing.rotation.x = -Math.PI / 2;
    this.rangeRing.position.y = 0.03;
    this.rangeRing.visible = false;
    this.scene.add(this.rangeRing);

    this.coachRing = new Mesh(
      new RingGeometry(0.55, 0.72, 48),
      new MeshBasicMaterial({ color: 0xf0c93c, transparent: true, depthWrite: false }),
    );
    this.coachRing.rotation.x = -Math.PI / 2;
    this.coachRing.position.y = 0.035;
    this.coachRing.visible = false;
    this.scene.add(this.coachRing);
  }

  /** Einführung: Bauplatz golden pulsieren lassen (null = aus). */
  setCoachSlot(slot: number | null): void {
    this.coachRing.visible = slot !== null;
    if (slot === null) return;
    const s = this.game.map.slots[slot]!;
    this.coachRing.position.x = s.x;
    this.coachRing.position.z = s.z;
  }

  /** Weltposition eines Bauplatzes bzw. Besuchers für Hinweise auf dem Bildschirm. */
  anchorOf(
    target:
      | { kind: 'slot'; slot: number }
      | { kind: 'visitor'; id: number }
      | { kind: 'door'; door: number },
  ) {
    if (target.kind === 'door') {
      const d = this.game.map.doors[target.door]!;
      return { x: d.x, y: WALL_HEIGHT.inner + 0.2, z: d.z };
    }
    if (target.kind === 'slot') {
      const s = this.game.map.slots[target.slot]!;
      return { x: s.x, y: 0.3, z: s.z };
    }
    const v = this.game.visitors.find((x) => x.id === target.id);
    return v ? { x: v.x, y: v.def.height + 0.8, z: v.z } : null;
  }

  private mat(color: string | number): MeshToonMaterial {
    return new MeshToonMaterial({ color, gradientMap: this.gradientMap });
  }

  // ---------- Haus ----------

  private buildHouse(map: MapDef): void {
    // dunkler Grund rund ums Haus
    const ground = new Mesh(new PlaneGeometry(60, 60), this.mat(0x15121a));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(map.focus.x, -0.02, map.focus.z);
    ground.receiveShadow = true;
    this.scene.add(ground);

    this.layRunner(this.game.path.points);

    const wallMats = {
      outer: this.mat(0x4d4652),
      inner: this.mat(0x5d5560),
      cut: this.mat(0x2a2530),
    };
    const capMat = this.mat(0x1c171f);
    for (const wall of map.walls) {
      const [x0, z0] = wall.from;
      const [x1, z1] = wall.to;
      const len = Math.hypot(x1 - x0, z1 - z0);
      const ux = (x1 - x0) / len;
      const uz = (z1 - z0) / len;
      const h = WALL_HEIGHT[wall.kind];
      // Wand in Stücke zwischen den Türen teilen
      const cuts = doorOffsets(map, wall.from, wall.to);
      let start = 0;
      const pieces: [number, number][] = [];
      for (const d of cuts) {
        pieces.push([start, d - DOOR_WIDTH / 2]);
        start = d + DOOR_WIDTH / 2;
      }
      pieces.push([start, len]);
      for (const [s, e] of pieces) {
        if (e - s <= 0.01) continue;
        const pl =
          e - s + (s === 0 ? WALL_THICKNESS / 2 : 0) + (e === len ? WALL_THICKNESS / 2 : 0);
        const mid = (s + e) / 2;
        const horizontal = Math.abs(ux) > Math.abs(uz);
        const geo = horizontal
          ? new BoxGeometry(pl, h, WALL_THICKNESS)
          : new BoxGeometry(WALL_THICKNESS, h, pl);
        const mesh = new Mesh(geo, wallMats[wall.kind]);
        mesh.position.set(x0 + ux * mid, h / 2, z0 + uz * mid);
        mesh.castShadow = wall.kind !== 'cut';
        mesh.receiveShadow = true;
        this.scene.add(mesh);
        const cap = new Mesh(
          horizontal
            ? new BoxGeometry(pl, 0.06, WALL_THICKNESS + 0.04)
            : new BoxGeometry(WALL_THICKNESS + 0.04, 0.06, pl),
          capMat,
        );
        cap.position.set(mesh.position.x, h + 0.03, mesh.position.z);
        this.scene.add(cap);
      }
    }

    // Individuelle Räume: Boden, Tapete, Möbel, Licht (src/render/roomView.ts)
    this.rooms = buildRooms(
      this.scene,
      furnish(map, this.game.seed),
      (o) => new MeshToonMaterial({ ...o, gradientMap: this.gradientMap }),
      this.game.seed,
    );
  }

  /** Laufweg als Teppich, damit man sieht, wo die Besucher gehen. */
  private layRunner(pts: readonly Vec2[]): void {
    for (const child of this.runner.children) (child as Mesh).geometry.dispose();
    this.runner.clear();
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!;
      const b = pts[i]!;
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const strip = new Mesh(new PlaneGeometry(0.9, len + 0.9), this.runnerMat);
      strip.rotation.x = -Math.PI / 2;
      strip.rotation.z = Math.atan2(b.x - a.x, b.z - a.z);
      // leicht gestaffelte Höhe, damit sich überlappende Stücke nicht flackern
      strip.position.set((a.x + b.x) / 2, 0.01 + (i % 2) * 0.002, (a.z + b.z) / 2);
      strip.receiveShadow = true;
      this.runner.add(strip);
    }
  }

  /** Türflügel, Schwelle und Tipp-Fläche für jede umstellbare Tür. */
  private buildDoors(map: MapDef): void {
    const wood = this.mat(0x4a3022);
    const panel = this.mat(0x3a2418);
    const brass = this.mat(0xc9a35a);
    const pickMat = new MeshBasicMaterial({ visible: false });
    // Tipp-Fläche größer als die Tür: gut mit dem Finger zu treffen
    const pickGeo = new BoxGeometry(1.5, 2.0, 1.5);
    const leafW = DOOR_WIDTH - 0.06;
    const leafH = WALL_HEIGHT.inner - 0.05;
    for (const info of doorInfos(map)) {
      if (info.def.fixed) continue;
      const hinge = new Group();
      const leaf = new Mesh(
        new BoxGeometry(leafW, leafH, 0.07).translate(leafW / 2, leafH / 2, 0),
        wood,
      );
      leaf.castShadow = true;
      // zwei Kassetten und ein Messingknauf, damit es nach Tür aussieht
      for (const y of [0.3, 0.75]) {
        const p = new Mesh(new BoxGeometry(leafW * 0.7, 0.3, 0.09), panel);
        p.position.set(leafW / 2, y, 0);
        leaf.add(p);
      }
      const knob = new Mesh(
        new CylinderGeometry(0.045, 0.045, 0.16, 8).rotateX(Math.PI / 2),
        brass,
      );
      knob.position.set(leafW - 0.14, 0.55, 0);
      leaf.add(knob);
      hinge.add(leaf);
      // Scharnier an der Westseite bzw. Nordseite der Öffnung, Flügel bündig zur Kameraseite
      const off = WALL_THICKNESS / 2 + 0.04;
      if (info.alongX) hinge.position.set(info.x - DOOR_WIDTH / 2 + 0.03, 0, info.z + off);
      else hinge.position.set(info.x + off, 0, info.z - DOOR_WIDTH / 2 + 0.03);
      const closedAngle = info.alongX ? 0 : -Math.PI / 2;
      const openAngle = info.alongX ? -DOOR_SWING : -Math.PI / 2 + DOOR_SWING;
      const isOpen = this.game.doorsOpen[info.index]!;
      hinge.rotation.y = isOpen ? openAngle : closedAngle;
      this.scene.add(hinge);

      const sillMat = new MeshBasicMaterial({
        color: 0xf0c93c,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sill = new Mesh(
        new PlaneGeometry(info.alongX ? DOOR_WIDTH : 1.0, info.alongX ? 1.0 : DOOR_WIDTH),
        sillMat,
      );
      sill.rotation.x = -Math.PI / 2;
      sill.position.set(info.x, 0.03, info.z);
      this.scene.add(sill);

      const icon = new Sprite(new SpriteMaterial({ depthTest: false, transparent: true }));
      icon.scale.set(0.5, 0.5, 1);
      icon.position.set(info.x, WALL_HEIGHT.inner + 0.45, info.z);
      icon.renderOrder = 11;
      this.scene.add(icon);

      const pick = new Mesh(pickGeo, pickMat);
      pick.position.set(info.x, 1.0, info.z);
      pick.userData.door = info.index;
      this.scene.add(pick);
      this.doorPick.push(pick);
      this.doorViews.push({
        info,
        hinge,
        closedAngle,
        openAngle,
        sill,
        sillMat,
        icon,
        shownOpen: null,
        shownDenied: false,
        rattle: 0,
        deny: 0,
      });
    }
  }

  /** Rundes Symbol über einer Tür: offen = Tür, zu = Schloss, rot = geht gerade nicht. */
  private doorIcon(open: boolean, denied = false): Texture {
    const key = denied ? 'denied' : open ? 'open' : 'closed';
    const cached = this.doorIcons.get(key);
    if (cached) return cached;
    const tex = canvasTexture(64, 64, (c) => {
      c.fillStyle = 'rgba(12,10,14,0.85)';
      c.beginPath();
      c.arc(32, 32, 29, 0, Math.PI * 2);
      c.fill();
      const color = denied ? '#ff6a5a' : open ? '#f0c93c' : '#e8e2d6';
      c.strokeStyle = color;
      c.lineWidth = denied ? 5 : 3;
      c.stroke();
      drawIcon(c, denied || !open ? 'lock' : 'door', 14, 14, 36, color);
    });
    this.doorIcons.set(key, tex);
    return tex;
  }

  private buildHeart(map: MapDef): PointLight {
    const end = map.goal;
    // Der Spiegel der Gräfin an der Rückwand der Galerie: das Ziel der Besucher
    // Ovaler Messingrahmen: flacher Zylinder, quer gelegt und in die Höhe gezogen
    const frameGeo = new CylinderGeometry(0.52, 0.52, 0.1, 40);
    frameGeo.scale(1.3, 1, 1);
    const frame = new Mesh(frameGeo, this.mat(0xb08a4a));
    frame.rotation.z = Math.PI / 2;
    frame.position.set(0.12, 1.55, end.z);
    this.scene.add(frame);
    const crown = new Mesh(new BoxGeometry(0.1, 0.18, 0.36), this.mat(0xb08a4a));
    crown.position.set(0.12, 2.3, end.z);
    this.scene.add(crown);
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = Math.round((200 * MIRROR.h) / MIRROR.w);
    this.mirrorTexture = new CanvasTexture(canvas);
    this.mirrorTexture.colorSpace = SRGBColorSpace;
    this.redrawMirror();
    const glass = new Mesh(
      new PlaneGeometry(1.1, (1.1 * MIRROR.h) / MIRROR.w),
      new MeshBasicMaterial({ map: this.mirrorTexture, transparent: true }),
    );
    glass.rotation.y = Math.PI / 2;
    glass.position.set(0.19, 1.55, end.z);
    this.scene.add(glass);
    const light = new PointLight(0xbfd0ff, 5, 5, 1.5);
    light.position.set(1, 1.4, end.z);
    this.scene.add(light);
    // die Gräfin selbst schwebt vor ihrem Bild
    this.loadFigure('geist', (tex, aspect) => {
      const ghost = new Sprite(new SpriteMaterial({ map: tex, transparent: true, opacity: 0.85 }));
      ghost.center.set(0.5, 0);
      ghost.scale.set(1.7 * aspect, 1.7, 1);
      ghost.position.set(0.9, 0.25, end.z);
      this.floating.push(ghost);
      this.scene.add(ghost);
    });
    return light;
  }

  /** Risse im Spiegel nachzeichnen, wenn sich der Hausfrieden ändert */
  private redrawMirror(): void {
    const tex = this.mirrorTexture;
    if (!tex || this.mirrorHealth === this.game.houseHealth) return;
    this.mirrorHealth = this.game.houseHealth;
    const ctx = (tex.image as HTMLCanvasElement).getContext('2d');
    if (ctx) drawMirror(ctx, 1 - this.game.heartStrength);
    tex.needsUpdate = true;
  }

  private buildLights(map: MapDef): void {
    this.scene.add(new AmbientLight(0x7a80b0, 1.4));
    const moon = new DirectionalLight(0xa8b8ff, 1.3);
    moon.position.set(map.focus.x + 10, 16, map.focus.z + 4);
    moon.target.position.set(map.focus.x, 0, map.focus.z);
    moon.castShadow = true;
    moon.shadow.mapSize.set(1024, 1024);
    Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 50 });
    this.scene.add(moon, moon.target);
    // warmes Gegenlicht statt einer Lampe pro Raum: jede Punktlampe kostet auf dem Handy Leistung
    const warm = new DirectionalLight(0xffa04a, 0.6);
    warm.position.set(map.focus.x - 8, 6, map.focus.z - 10);
    this.scene.add(warm);
  }

  private buildSlots(map: MapDef): void {
    const pickMat = new MeshBasicMaterial({ visible: false });
    const pickGeo = new CircleGeometry(0.75, 16);
    map.slots.forEach((s, i) => {
      const ring = new Mesh(
        new RingGeometry(0.42, 0.55, 32),
        new MeshBasicMaterial({ color: 0xe8e2d6, transparent: true, opacity: 0.6 }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(s.x, 0.025, s.z);
      this.scene.add(ring);
      this.slotRings.push(ring);
      const pick = new Mesh(pickGeo, pickMat);
      pick.rotation.x = -Math.PI / 2;
      pick.position.set(s.x, 0.05, s.z);
      pick.userData.slot = i;
      this.scene.add(pick);
      this.slotPick.push(pick);
    });
  }

  // ---------- Figuren ----------

  private loadFigure(name: string, done: (tex: Texture, aspect: number) => void): void {
    this.loader.load(`${this.assetBase}assets/figuren/${name}.webp`, (tex) => {
      tex.colorSpace = SRGBColorSpace;
      const img = tex.image as { width: number; height: number };
      done(tex, img.width / img.height);
    });
  }

  private figureTexture(def: VisitorDef, right: boolean): Texture | null {
    const entry = this.figureTextures.get(def.sprite);
    if (entry) return right ? entry.right : entry.left;
    if (!this.figureAspect.has(def.sprite)) {
      this.figureAspect.set(def.sprite, 0); // lädt gerade
      this.loadFigure(def.sprite, (tex, aspect) => {
        const left = tex.clone();
        left.repeat.x = -1;
        left.offset.x = 1;
        left.needsUpdate = true;
        this.figureTextures.set(def.sprite, { right: tex, left });
        this.figureAspect.set(def.sprite, aspect);
      });
    }
    return null;
  }

  /** Kleines Schild über dem Kopf: Symbole der Arten, vor denen der Typ Angst hat (×2) bzw. die ihn faszinieren (♥). */
  private badgeTexture(def: VisitorDef): Texture {
    const cached = this.badgeTextures.get(def.id);
    if (cached) return cached;
    const items = SCARE_TYPES.filter((t) => def.reactions[t] === 2 || def.reactions[t] === 'lure');
    const size = 64;
    const tex = canvasTexture(size * 4, size, (g) => {
      const startX = ((4 - items.length) * size) / 2;
      items.forEach((t, i) => {
        const x = startX + i * size;
        g.fillStyle = 'rgba(12,10,14,0.85)';
        g.beginPath();
        g.arc(x + size / 2, size / 2, size / 2 - 3, 0, Math.PI * 2);
        g.fill();
        const lure = def.reactions[t] === 'lure';
        drawIcon(g, t, x + 12, 12, size - 24, SCARE_COLORS[t]);
        if (lure) drawIcon(g, 'heart', x + size - 28, size - 30, 26, '#ff7aa8');
      });
    });
    this.badgeTextures.set(def.id, tex);
    return tex;
  }

  private createVisitorView(v: Visitor): VisitorView {
    const root = new Group();
    const material = new SpriteMaterial({ transparent: true, alphaTest: 0.05 });
    const figure = new Sprite(material);
    figure.center.set(0.5, 0);
    figure.visible = false;
    root.add(figure);

    const top = v.def.height + 0.1;
    const badge = new Sprite(
      new SpriteMaterial({ map: this.badgeTexture(v.def), depthTest: false }),
    );
    badge.scale.set(1.1, 0.275, 1);
    badge.position.set(0, top + 0.12, 0);
    badge.renderOrder = 12;
    // Angst-Blase rechts neben dem Kopf (Bildschirm-rechts)
    const bubble = new Sprite(new SpriteMaterial({ depthTest: false, transparent: true }));
    bubble.center.set(0, 0);
    bubble.position
      .copy(SCREEN_RIGHT)
      .multiplyScalar(0.22)
      .setY(v.def.height - 0.15);
    bubble.renderOrder = 13;
    bubble.visible = false;
    bubble.userData.base = 0.42;
    root.add(badge, bubble);
    figure.userData.visitor = v.id;
    this.scene.add(root);
    return {
      root,
      figure,
      material,
      badge,
      bubble,
      stage: 'calm',
      beat: 0,
      pop: 0,
      glance: 0,
      nextGlance: 1 + ((v.id * 0.61) % 1.5),
      facingRight: true,
      phase: (v.id * 0.37) % (Math.PI * 2),
      hit: 0,
      hitColor: new Color(1, 1, 1),
      jump: 0,
    };
  }

  /** Sprechblase je Angststufe: Form und Farbe zugleich, damit sie auch ohne Farbe lesbar ist. */
  private bubbleTexture(stage: FearStage): Texture | null {
    if (stage === 'calm') return null;
    const cached = this.bubbleTextures.get(stage);
    if (cached) return cached;
    const tex = canvasTexture(96, 96, (g) => {
      g.fillStyle = 'rgba(12,10,14,0.9)';
      g.strokeStyle = stage === 'fleeing' ? '#ff8a7a' : '#e8e2d6';
      g.lineWidth = 4;
      g.beginPath();
      g.ellipse(52, 42, 38, 34, 0, 0, Math.PI * 2);
      g.moveTo(24, 66);
      g.lineTo(10, 92);
      g.lineTo(40, 74);
      g.fill();
      g.stroke();
      g.fillStyle = 'rgba(12,10,14,0.9)';
      g.beginPath();
      g.ellipse(52, 42, 35, 31, 0, 0, Math.PI * 2);
      g.fill();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      if (stage === 'nervous') {
        g.fillStyle = '#f0c93c';
        g.font = 'bold 54px Alegreya, Georgia, serif';
        g.fillText('?', 52, 45);
      } else if (stage === 'fleeing') {
        g.fillStyle = '#ff6a5a';
        g.font = 'bold 60px Alegreya, Georgia, serif';
        g.fillText('!', 52, 45);
      } else {
        // Schweißtropfen
        const drop = (x: number, y: number, r: number) => {
          g.beginPath();
          g.moveTo(x, y - r * 2.1);
          g.quadraticCurveTo(x + r * 1.1, y - r * 0.4, x + r, y + r * 0.2);
          g.arc(x, y + r * 0.2, r, 0, Math.PI);
          g.quadraticCurveTo(x - r * 1.1, y - r * 0.4, x, y - r * 2.1);
          g.fill();
        };
        g.fillStyle = '#8fd0ff';
        drop(40, 44, 11);
        drop(66, 52, 8);
        g.fillStyle = 'rgba(255,255,255,0.8)';
        g.fillRect(36, 42, 3, 8);
      }
    });
    this.bubbleTextures.set(stage, tex);
    return tex;
  }

  // ---------- Spukwesen ----------

  private createHauntView(h: Haunt): Group {
    const g = new Group();
    const color = SCARE_COLORS[h.def.type];
    const accent = new MeshToonMaterial({
      color,
      emissive: new Color(color).multiplyScalar(0.35),
      gradientMap: this.gradientMap,
    });
    const dark = this.mat(0x2a2228);
    const brass = this.mat(0xb08a4a);
    const add = (mesh: Mesh, x: number, y: number, z: number) => {
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      g.add(mesh);
    };
    switch (h.def.id) {
      case 'bells':
        add(new Mesh(new BoxGeometry(0.7, 1.0, 0.12), dark), 0, 0.5, 0);
        for (let i = 0; i < 3; i++)
          add(
            new Mesh(new CylinderGeometry(0.06, 0.12, 0.16, 10), accent),
            -0.2 + i * 0.2,
            0.8,
            0.1,
          );
        break;
      case 'organ':
        add(new Mesh(new BoxGeometry(1.0, 0.7, 0.5), dark), 0, 0.35, 0);
        for (let i = 0; i < 5; i++)
          add(
            new Mesh(new CylinderGeometry(0.06, 0.06, 0.6 + i * 0.12, 8), accent),
            -0.36 + i * 0.18,
            0.7 + (0.6 + i * 0.12) / 2,
            -0.15,
          );
        break;
      case 'candles':
        add(new Mesh(new CylinderGeometry(0.06, 0.12, 0.9, 8), brass), 0, 0.45, 0);
        for (let i = -1; i <= 1; i++)
          add(new Mesh(new CylinderGeometry(0.05, 0.05, 0.25, 8), accent), i * 0.18, 1.0, 0);
        break;
      case 'portrait':
        add(new Mesh(new BoxGeometry(0.1, 1.6, 0.1), dark), 0, 0.8, 0);
        add(new Mesh(new BoxGeometry(0.75, 0.95, 0.08), brass), 0, 1.35, 0.06);
        add(new Mesh(new BoxGeometry(0.55, 0.75, 0.04), accent), 0, 1.35, 0.11);
        break;
      case 'chandelier':
        add(new Mesh(new CylinderGeometry(0.02, 0.02, 0.8, 4), dark), 0, 2.2, 0);
        add(new Mesh(new TorusGeometry(0.4, 0.06, 8, 20).rotateX(Math.PI / 2), brass), 0, 1.8, 0);
        add(new Mesh(new CylinderGeometry(0.1, 0.2, 0.3, 10), accent), 0, 1.7, 0);
        add(new Mesh(new CircleGeometry(0.3, 16).rotateX(-Math.PI / 2), accent), 0, 0.03, 0);
        break;
      case 'armor':
        add(new Mesh(new BoxGeometry(0.4, 0.15, 0.4), dark), 0, 0.075, 0);
        add(new Mesh(new CylinderGeometry(0.18, 0.14, 0.9, 8), this.mat(0x8a8a92)), 0, 0.6, 0);
        add(new Mesh(new CylinderGeometry(0.14, 0.16, 0.3, 8), this.mat(0x8a8a92)), 0, 1.2, 0);
        add(new Mesh(new BoxGeometry(0.05, 1.3, 0.05), accent), 0.3, 0.75, 0);
        break;
      case 'crockery': {
        // Tellerbord, dessen Geschirr in der Luft schwebt
        add(new Mesh(new BoxGeometry(0.8, 0.9, 0.3), dark), 0, 0.45, -0.1);
        add(new Mesh(new BoxGeometry(0.8, 0.05, 0.3), brass), 0, 0.92, -0.1);
        const plate = this.mat(0xd8d2c0);
        for (let i = 0; i < 4; i++) {
          const p = new Mesh(new CylinderGeometry(0.13, 0.13, 0.025, 14), i % 2 ? accent : plate);
          p.rotation.set(0.6 + i * 0.5, i * 0.9, 0.3 * i);
          add(p, -0.3 + i * 0.2, 1.15 + (i % 2) * 0.25, 0.1);
        }
        add(new Mesh(new CylinderGeometry(0.07, 0.05, 0.12, 10), plate), 0.15, 1.6, 0.05);
        break;
      }
    }
    // Symbol der Schreckensart über dem Spukwesen
    const icon = new Sprite(
      new SpriteMaterial({
        map: canvasTexture(64, 64, (c) => {
          c.fillStyle = 'rgba(12,10,14,0.85)';
          c.beginPath();
          c.arc(32, 32, 29, 0, Math.PI * 2);
          c.fill();
          drawIcon(c, h.def.type, 12, 12, 40, color);
        }),
        depthTest: false,
        // im fremden Raum wirkt der Spuk schwächer: Symbol blasser
        opacity: h.fits ? 1 : 0.55,
        transparent: true,
      }),
    );
    icon.scale.set(0.4, 0.4, 1);
    icon.position.set(0, h.def.id === 'chandelier' ? 2.75 : 1.95, 0);
    icon.renderOrder = 9;
    g.add(icon);
    const slot = this.game.map.slots[h.slot]!;
    g.position.set(slot.x, 0, slot.z);
    // zur Kamera drehen, damit Bilder und Klingeln sichtbar sind
    g.rotation.y = Math.PI / 4;
    g.userData.spawn = 0;
    g.scale.setScalar(0.01);
    this.scene.add(g);
    return g;
  }

  private pulse(x: number, z: number, type: ScareType | null, radius: number): void {
    const mesh = new Mesh(
      this.ringGeometry,
      new MeshBasicMaterial({
        color: type ? SCARE_COLORS[type] : 0xece5d8,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.04, z);
    mesh.scale.setScalar(0.1);
    this.scene.add(mesh);
    this.pulses.push({ mesh, age: 0, life: 0.5, maxScale: radius });
  }

  // ---------- pro Bild ----------

  /** Verarbeitet Spielereignisse, die Grafik brauchen: Pulse, Treffer-Blitze, Sprünge. */
  handleEvents(events: GameEvent[]): void {
    for (const e of events) {
      if (e.kind === 'fire') {
        const h = this.game.haunts.find((x) => x?.id === e.haunt);
        if (!h) continue;
        const slot = this.game.map.slots[h.slot]!;
        this.pulse(slot.x, slot.z, h.def.type, h.def.area ? h.def.range : 0.8);
        const view = this.hauntViews.get(h.id);
        if (view) view.userData.kick = 1;
      } else if (e.kind === 'scare') {
        const view = this.visitorViews.get(e.visitor);
        if (!view) continue;
        // schwache Treffer (abgebrüht) blitzen kaum, starke kräftig
        view.hit = e.reaction === 2 ? 1 : e.reaction === 1 ? 0.7 : 0.35;
        view.hitColor.set(SCARE_COLORS[e.type]);
      } else if (e.kind === 'flee') {
        const view = this.visitorViews.get(e.visitor);
        if (view) view.jump = 1;
      } else if (e.kind === 'build') {
        const slot = this.game.map.slots[e.slot]!;
        this.pulse(slot.x, slot.z, null, 1.2);
      } else if (e.kind === 'heart') {
        this.heartFlash = 1;
      } else if (e.kind === 'door') {
        this.layRunner(this.game.path.points);
        this.runnerGlow = 1;
      } else if (e.kind === 'doorDenied') {
        const view = this.doorViews.find((d) => d.info.index === e.door);
        if (view) {
          view.rattle = 1;
          view.deny = 1;
        }
      }
    }
  }

  /** Reaktionen der Gruppen: zusammenzucken, verzaubert stehen, zusammenrücken. */
  react(reactions: VisitorReaction[]): void {
    for (const r of reactions) {
      if (r.huddle > 0) this.huddle.set(r.party, Math.max(this.huddle.get(r.party) ?? 0, r.huddle));
      const view = this.visitorViews.get(r.visitor);
      if (!view) continue;
      // Zusammenzucken: kleiner Hüpfer und die Blase poppt auf
      if (r.kind === 'yelp' || r.kind === 'panic') view.jump = Math.max(view.jump, 0.55);
      if (r.kind !== 'shrug') view.pop = 1;
    }
  }

  /** First-Person-Vorbereitung: diese Figur ausblenden, weil die Kamera in ihr steckt. */
  get hiddenVisitorId(): number | null {
    return this.hiddenVisitor;
  }

  setHiddenVisitor(id: number | null): void {
    this.hiddenVisitor = id;
  }

  setSelectedSlot(slot: number | null, range = 0): void {
    if (slot === null) {
      this.rangeRing.visible = false;
      return;
    }
    const s = this.game.map.slots[slot]!;
    this.rangeRing.visible = range > 0;
    this.rangeRing.position.x = s.x;
    this.rangeRing.position.z = s.z;
    this.rangeRing.scale.setScalar(range);
  }

  update(dt: number): void {
    this.time += dt;
    const game = this.game;

    // Plätze leuchten in der Bauphase stärker
    const glow = game.phase === 'build' ? 0.45 + Math.sin(this.time * 3) * 0.25 : 0.18;
    this.slotRings.forEach((ring, i) => {
      ring.visible = game.haunts[i] === null;
      (ring.material as MeshBasicMaterial).opacity = glow;
    });

    // Spukwesen abgleichen
    const alive = new Set<number>();
    for (const h of game.haunts) {
      if (!h) continue;
      alive.add(h.id);
      let view = this.hauntViews.get(h.id);
      if (!view) {
        view = this.createHauntView(h);
        this.hauntViews.set(h.id, view);
      }
      // Aufpoppen beim Aufstellen, danach Ausschlag beim Auslösen
      const spawn = Math.min(1, ((view.userData.spawn as number) ?? 1) + dt / 0.35);
      view.userData.spawn = spawn;
      const base = easeOutBack(spawn);
      const kick = (view.userData.kick as number | undefined) ?? 0;
      if (kick > 0) view.userData.kick = Math.max(0, kick - dt * 4);
      const s = 1 + Math.sin(kick * Math.PI) * 0.18;
      view.scale.set(base * s, base / s, base * s);
    }
    for (const [id, view] of this.hauntViews) {
      if (!alive.has(id)) {
        this.dying.push({ view, age: 0 });
        this.hauntViews.delete(id);
      }
    }
    // Abgebautes schrumpft weg statt zu verschwinden
    for (let i = this.dying.length - 1; i >= 0; i--) {
      const d = this.dying[i]!;
      d.age += dt;
      const t = Math.min(1, d.age / 0.25);
      d.view.scale.set(1 - t, (1 - t) * (1 + t * 0.4), 1 - t);
      if (t >= 1) {
        this.scene.remove(d.view);
        this.dying.splice(i, 1);
      }
    }

    // Gruppen rücken nach einem Schreck zusammen und lösen sich langsam wieder
    this.partyCenter.clear();
    const counts = new Map<number, number>();
    for (const v of game.visitors) {
      if (!v.party || v.state === 'fleeing' || !this.huddle.has(v.party)) continue;
      const c = this.partyCenter.get(v.party) ?? { x: 0, z: 0 };
      c.x += v.x;
      c.z += v.z;
      this.partyCenter.set(v.party, c);
      counts.set(v.party, (counts.get(v.party) ?? 0) + 1);
    }
    for (const [party, c] of this.partyCenter) {
      const n = counts.get(party)!;
      c.x /= n;
      c.z /= n;
    }
    for (const [party, h] of this.huddle) {
      const next = h - dt * 0.35;
      if (next <= 0) this.huddle.delete(party);
      else this.huddle.set(party, next);
    }

    // Besucher abgleichen
    const present = new Set<number>();
    for (const v of game.visitors) {
      present.add(v.id);
      let view = this.visitorViews.get(v.id);
      if (!view) {
        view = this.createVisitorView(v);
        this.visitorViews.set(v.id, view);
      }
      this.updateVisitorView(view, v, dt);
      view.root.visible = v.id !== this.hiddenVisitor;
    }
    for (const [id, view] of this.visitorViews) {
      if (!present.has(id)) {
        this.scene.remove(view.root);
        view.material.dispose();
        this.visitorViews.delete(id);
      }
    }

    // Pulse
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i]!;
      p.age += dt;
      const t = p.age / p.life;
      p.mesh.scale.setScalar(0.1 + (p.maxScale - 0.1) * Math.min(1, t * 1.4));
      (p.mesh.material as MeshBasicMaterial).opacity = 0.8 * (1 - t);
      if (t >= 1) {
        this.scene.remove(p.mesh);
        (p.mesh.material as MeshBasicMaterial).dispose();
        this.pulses.splice(i, 1);
      }
    }

    this.updateDoors(dt, glow);

    if (this.coachRing.visible) {
      const p = (this.time * 1.6) % 1;
      this.coachRing.scale.setScalar(1 + p * 0.6);
      (this.coachRing.material as MeshBasicMaterial).opacity = 1 - p;
    }
    this.rooms?.update(this.time);
    this.heartFlash = Math.max(0, this.heartFlash - dt * 2.5);
    this.redrawMirror();
    // Je zerbrochener der Spiegel, desto schwächer und unruhiger flackert sein Schimmer
    const strength = this.game.heartStrength;
    const flicker = strength < 0.5 ? Math.sin(this.time * 17) * 0.6 * (1 - strength) : 0;
    this.heartLight.intensity =
      1.5 + strength * 3 + Math.sin(this.time * 1.4) * 0.8 + flicker + this.heartFlash * 14;
    for (const o of this.floating) o.position.y = 0.25 + Math.sin(this.time * 1.3) * 0.1;
  }

  private updateDoors(dt: number, glow: number): void {
    const build = this.game.phase === 'build';
    for (const d of this.doorViews) {
      const open = this.game.doorsOpen[d.info.index]!;
      // Flügel schwingt weich in die neue Lage
      const target = open ? d.openAngle : d.closedAngle;
      const k = 1 - Math.exp(-dt * 9);
      d.hinge.rotation.y += (target - d.hinge.rotation.y) * k;
      // Rütteln am Schloss, wenn das Schließen verweigert wird
      if (d.rattle > 0) {
        d.rattle = Math.max(0, d.rattle - dt * 2.2);
        d.hinge.rotation.y += Math.sin(d.rattle * 40) * d.rattle * 0.12;
      }
      d.deny = Math.max(0, d.deny - dt * 1.8);
      d.sillMat.color.set(d.deny > 0 ? 0xff7a40 : 0xf0c93c);
      d.sillMat.opacity = Math.max(build ? glow * 0.55 : 0, d.deny * 0.8);
      d.icon.visible = build || d.deny > 0;
      const denied = d.deny > 0.05;
      if (d.shownOpen !== open || d.shownDenied !== denied) {
        d.shownOpen = open;
        d.shownDenied = denied;
        d.icon.material.map = this.doorIcon(open, denied);
        d.icon.material.needsUpdate = true;
      }
      const s = 0.5 * (1 + Math.sin(d.deny * Math.PI) * 0.6);
      d.icon.scale.set(s, s, 1);
    }
    // Neuer Teppich leuchtet kurz auf, damit man sieht, wo es jetzt langgeht
    this.runnerGlow = Math.max(0, this.runnerGlow - dt * 1.2);
    this.runnerMat.emissive.setRGB(
      0.5 * this.runnerGlow,
      0.28 * this.runnerGlow,
      0.1 * this.runnerGlow,
    );
  }

  private updateVisitorView(view: VisitorView, v: Visitor, dt: number): void {
    const def = v.def;
    const fear = fearOf(v);
    const stage = fearStage(v);
    const calmMotion = document.documentElement.dataset.motion === 'reduced';

    // Neue Angststufe: Blase wechselt und poppt kurz auf
    if (stage !== view.stage) {
      const worse = stage !== 'calm' && view.stage !== 'fleeing';
      view.stage = stage;
      const tex = this.bubbleTexture(stage);
      view.bubble.visible = tex !== null;
      if (tex) {
        view.bubble.material.map = tex;
        view.bubble.material.needsUpdate = true;
      }
      if (worse) view.pop = 1;
    }

    // Blickrichtung: nach Bildschirm-rechts oder -links laufen
    const screenDx = v.dx * SCREEN_RIGHT.x + v.dz * SCREEN_RIGHT.z;
    if (Math.abs(screenDx) > 0.2) view.facingRight = screenDx > 0;
    // Nervös: ab und zu über die Schulter zurückschauen, je mehr Angst, desto öfter
    if ((stage === 'nervous' || stage === 'trembling') && v.state !== 'fascinated') {
      view.nextGlance -= dt;
      if (view.nextGlance <= 0) {
        view.glance = 0.35 + Math.random() * 0.2;
        view.nextGlance = (stage === 'trembling' ? 0.8 : 1.6) + Math.random() * 1.2;
      }
    }
    view.glance = Math.max(0, view.glance - dt);
    const facing = view.glance > 0 ? !view.facingRight : view.facingRight;
    const tex = this.figureTexture(def, facing);
    if (tex && view.material.map !== tex) {
      view.material.map = tex;
      view.material.needsUpdate = true;
      if (!view.figure.visible) {
        const aspect = this.figureAspect.get(def.sprite) ?? 0.6;
        view.figure.scale.set(def.height * aspect, def.height, 1);
        view.figure.visible = true;
      }
    }

    // Mit der Angst werden die Schritte hastiger
    view.phase += dt * (v.state === 'fleeing' ? 18 : 9 * (1 + fear * 0.5)) * def.speed;
    const walking = v.state === 'walking' || v.state === 'fleeing';
    // Schreck-Sprung: Figur hüpft hoch, bevor sie wegrennt
    view.jump = Math.max(0, view.jump - dt * 3);
    const hop = Math.sin(view.jump * Math.PI) * 0.45;
    // Zittern: kleines, schnelles Beben quer zur Blickrichtung
    const shiver =
      stage === 'trembling' && !calmMotion ? Math.sin(this.time * 47 + view.phase) * 0.022 : 0;
    // Zusammenrücken: zur Mitte der Gruppe ziehen (nur Darstellung, Spiellogik bleibt gleich)
    let px = v.x;
    let pz = v.z;
    const center = v.state !== 'fleeing' ? this.partyCenter.get(v.party) : undefined;
    if (center) {
      const pull = Math.min(1, this.huddle.get(v.party) ?? 0) * 0.45;
      px += (center.x - v.x) * pull;
      pz += (center.z - v.z) * pull;
    }
    view.root.position.set(
      px + SCREEN_RIGHT.x * shiver,
      (walking ? Math.abs(Math.sin(view.phase)) * 0.05 : 0) + hop,
      pz + SCREEN_RIGHT.z * shiver,
    );

    if (v.state === 'fascinated') {
      view.material.color.setRGB(1, 0.85, 0.95);
    } else if (v.state === 'fleeing') {
      view.material.color.setRGB(0.75, 0.75, 0.8);
      view.material.opacity = Math.min(1, v.dist / 3);
    } else if (stage === 'trembling') {
      // blass vor Angst
      view.material.color.setRGB(0.88, 0.92, 1);
    } else {
      view.material.color.setRGB(1, 1, 1);
    }
    // Treffer: kurz in der Farbe der Schreckensart aufblitzen und zusammenzucken
    view.hit = Math.max(0, view.hit - dt * 5);
    if (view.hit > 0) {
      view.material.color.lerp(view.hitColor, view.hit * 0.8);
      view.material.color.multiplyScalar(1 + view.hit * 0.8);
    }
    const aspect = this.figureAspect.get(def.sprite) || 0.6;
    // geduckte Haltung, je mehr Angst
    const crouch = stage === 'trembling' ? 0.94 : stage === 'nervous' ? 0.975 : 1;
    const squash = (1 - view.hit * 0.12 + Math.sin(view.jump * Math.PI) * 0.1) * crouch;
    if (view.figure.visible)
      view.figure.scale.set(def.height * aspect * (2 - squash), def.height * squash, 1);

    // Herzschlag: die Blase pocht im Puls des Besuchers (doppelter Schlag: ba-dum)
    if (view.bubble.visible) {
      view.beat += dt * (pulseOf(v) / 60);
      const p = view.beat % 1;
      const thump = calmMotion
        ? 0
        : Math.exp(-p * 12) + 0.6 * (p > 0.2 ? Math.exp(-(p - 0.2) * 12) : 0);
      view.pop = Math.max(0, view.pop - dt * 4);
      const size =
        (view.bubble.userData.base as number) *
        (1 + thump * 0.14 + Math.sin(view.pop * Math.PI) * 0.5);
      view.bubble.scale.set(size, size, 1);
      view.bubble.material.opacity = v.state === 'fleeing' ? Math.min(1, v.dist / 3) : 1;
    }
    view.badge.visible = v.state !== 'fleeing';
  }

  /** Welcher Besucher ist unter dem Bildschirmpunkt? (für genaue Werte per Halten/Zeigen) */
  pickVisitor(ndcX: number, ndcY: number, camera: Camera): number | null {
    this.raycaster.setFromCamera(new Vector2(ndcX, ndcY), camera);
    const figures = [...this.visitorViews.values()]
      .filter((view) => view.figure.visible && view.root.visible)
      .map((view) => view.figure);
    const hit = this.raycaster.intersectObjects(figures, false)[0];
    return hit ? (hit.object.userData.visitor as number) : null;
  }

  /**
   * Was liegt unter dem Bildschirmpunkt: ein Bauplatz oder eine Tür?
   * Treffen beide, gewinnt, wessen Mitte näher am Fingerpunkt auf dem Boden liegt.
   */
  pick(ndcX: number, ndcY: number, camera: Camera): { slot: number } | { door: number } | null {
    this.raycaster.setFromCamera(new Vector2(ndcX, ndcY), camera);
    const slotHit = this.raycaster.intersectObjects(this.slotPick, false)[0];
    const doorHit = this.raycaster.intersectObjects(this.doorPick, false)[0];
    if (!doorHit) return slotHit ? { slot: slotHit.object.userData.slot as number } : null;
    const door = doorHit.object.userData.door as number;
    if (!slotHit) return { door };
    const slot = slotHit.object.userData.slot as number;
    const p = slotHit.point;
    const s = this.game.map.slots[slot]!;
    const d = this.game.map.doors[door]!;
    return Math.hypot(p.x - s.x, p.z - s.z) <= Math.hypot(p.x - d.x, p.z - d.z)
      ? { slot }
      : { door };
  }

  /** Welche Bauplatz-Nummer liegt unter dem Bildschirmpunkt? */
  pickSlot(ndcX: number, ndcY: number, camera: Camera): number | null {
    this.raycaster.setFromCamera(new Vector2(ndcX, ndcY), camera);
    const hit = this.raycaster.intersectObjects(this.slotPick, false)[0];
    return hit ? (hit.object.userData.slot as number) : null;
  }

  /** Bildschirmposition (CSS-Pixel) eines Weltpunkts. */
  project(x: number, y: number, z: number, camera: Camera, width: number, height: number) {
    const p = new Vector3(x, y, z).project(camera);
    return { x: ((p.x + 1) / 2) * width, y: ((1 - p.y) / 2) * height };
  }
}
