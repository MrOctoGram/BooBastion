import {
  AmbientLight,
  BoxGeometry,
  Color,
  DataTexture,
  DirectionalLight,
  Group,
  Mesh,
  MeshToonMaterial,
  NearestFilter,
  PlaneGeometry,
  PointLight,
  Scene,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  TextureLoader,
  Vector3,
} from 'three';

/**
 * Testraum für das Fundament: ein Salon im Herrenhaus aus einfachen Klötzen,
 * dazu zwei gezeichnete Figuren aus dem Prototyp. Dient nur dazu, Kamera, Licht,
 * Größenverhältnisse und Leistung auf echten Geräten zu prüfen.
 * Die richtige Graubox mit Wegen und Räumen folgt in der nächsten Phase.
 */

export const ROOM = { width: 8, depth: 6, wallHeight: 2.6 };

/** Drei harte Helligkeitsstufen: gibt den gezeichneten Comic-Look statt weicher Verläufe. */
function toonGradient(): DataTexture {
  const tex = new DataTexture(
    new Uint8Array([60, 60, 60, 255, 150, 150, 150, 255, 255, 255, 255, 255]),
    3,
    1,
  );
  tex.minFilter = tex.magFilter = NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function box(
  w: number,
  h: number,
  d: number,
  material: MeshToonMaterial,
  x: number,
  z: number,
  y = 0,
): Mesh {
  const mesh = new Mesh(new BoxGeometry(w, h, d), material);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

function figure(url: string, height: number, aspect: number): Sprite {
  const texture = new TextureLoader().load(url);
  texture.colorSpace = SRGBColorSpace;
  const sprite = new Sprite(new SpriteMaterial({ map: texture, transparent: true }));
  sprite.center.set(0.5, 0); // Füße stehen auf dem Boden
  sprite.scale.set(height * aspect, height, 1);
  return sprite;
}

/** Spiegelt eine Figur über die Textur (negative Sprite-Skalierung ignoriert Three.js). */
function faceRight(sprite: Sprite, right: boolean): void {
  const map = sprite.material.map;
  if (!map) return;
  map.repeat.x = right ? 1 : -1;
  map.offset.x = right ? 0 : 1;
}

export interface TestScene {
  scene: Scene;
  focus: Vector3;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  update(dt: number, time: number): void;
}

export function createTestScene(assetBase: string): TestScene {
  const scene = new Scene();
  scene.background = new Color(0x0b090e);

  const gradientMap = toonGradient();
  const mat = (color: number) => new MeshToonMaterial({ color, gradientMap });
  const M = {
    floor: mat(0x4a3526),
    wall: mat(0x4d4652),
    trim: mat(0x231d22),
    sofa: mat(0x6e1c26),
    wood: mat(0x3d2a1e),
    stone: mat(0x6b6660),
    brass: mat(0xb08a4a),
  };

  const room = new Group();
  const floor = new Mesh(new PlaneGeometry(ROOM.width, ROOM.depth), M.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(ROOM.width / 2, 0, ROOM.depth / 2);
  floor.receiveShadow = true;
  room.add(floor);

  // Nur die beiden hinteren Wände: die vorderen sind "aufgeschnitten", damit man hineinsieht.
  const t = 0.2;
  room.add(box(ROOM.width, ROOM.wallHeight, t, M.wall, ROOM.width / 2, -t / 2));
  room.add(box(t, ROOM.wallHeight, ROOM.depth, M.wall, -t / 2, ROOM.depth / 2));
  room.add(box(ROOM.width, 0.15, t + 0.02, M.trim, ROOM.width / 2, -t / 2, ROOM.wallHeight));
  room.add(box(t + 0.02, 0.15, ROOM.depth, M.trim, -t / 2, ROOM.depth / 2, ROOM.wallHeight));

  // Möbel: Kamin, Bücherregal, Sofa, Tisch, Kandelaber
  room.add(box(1.6, 1.3, 0.5, M.stone, 2.2, 0.25));
  room.add(box(0.9, 0.6, 0.1, M.trim, 2.2, 0.51, 0.15));
  room.add(box(0.5, 2.1, 1.8, M.wood, 0.25, 3.6));
  room.add(box(2.0, 0.5, 0.8, M.sofa, 3.6, 2.6));
  room.add(box(2.0, 0.5, 0.25, M.sofa, 3.6, 2.2, 0.5));
  room.add(box(1.0, 0.45, 0.6, M.wood, 3.6, 3.9));
  room.add(box(0.12, 1.1, 0.12, M.brass, 5.6, 0.6));
  scene.add(room);

  // Licht: schwaches kaltes Mondlicht + warme, flackernde Kerze
  scene.add(new AmbientLight(0x6670a0, 1.0));
  const moon = new DirectionalLight(0x9fb0ff, 1.2);
  moon.position.set(10, 14, 6);
  moon.target.position.set(ROOM.width / 2, 0, ROOM.depth / 2);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  scene.add(moon, moon.target);
  const candle = new PointLight(0xffa04a, 6, 7, 1.6);
  candle.position.set(5.6, 1.35, 0.6);
  scene.add(candle);

  // Figuren aus dem Prototyp (Seitenverhältnis der Bilder)
  const ghost = figure(`${assetBase}assets/figuren/geist.webp`, 1.9, 607 / 896);
  ghost.position.set(1.6, 0.3, 1.6);
  const agent = figure(`${assetBase}assets/figuren/maklerin.webp`, 1.75, 596 / 952);
  scene.add(ghost, agent);

  // Maklerin läuft zwischen Tür und Kamin hin und her.
  const pathA = new Vector3(7.2, 0, 4.8);
  const pathB = new Vector3(4.8, 0, 1.2);
  // Bildschirm-rechts bei 45°-Blick: (+x, -z). Figuren schauen im Bild nach rechts.
  const screenRight = new Vector3(1, 0, -1).normalize();
  const walkDir = pathB.clone().sub(pathA);

  return {
    scene,
    focus: new Vector3(ROOM.width / 2, 0.8, ROOM.depth / 2),
    bounds: { minX: 0, maxX: ROOM.width, minZ: 0, maxZ: ROOM.depth },
    update(_dt, time) {
      const phase = (Math.sin(time * 0.5) + 1) / 2;
      agent.position.lerpVectors(pathA, pathB, phase);
      const movingForward = Math.cos(time * 0.5) > 0;
      const facesRight = walkDir.dot(screenRight) > 0 === movingForward;
      faceRight(agent, facesRight);
      agent.position.y = Math.abs(Math.sin(time * 6)) * 0.04; // leichtes Wippen beim Gehen

      ghost.position.y = 0.3 + Math.sin(time * 1.3) * 0.12;
      candle.intensity = 5.5 + Math.sin(time * 13) * 0.4 + Math.sin(time * 7.3) * 0.5;
    },
  };
}
