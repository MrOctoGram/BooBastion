import type { IsoCamera } from './isoCamera';

/**
 * Steuerung für Maus und Touch:
 * ein Finger / linke Maustaste ziehen = verschieben, Mausrad / zwei Finger = zoomen.
 * Bewusst klein gehalten; Tippen auf Objekte kommt später über einen eigenen Raycaster.
 */
export function attachCameraControls(
  element: HTMLElement,
  iso: IsoCamera,
  bounds?: { minX: number; maxX: number; minZ: number; maxZ: number },
  onTap?: (clientX: number, clientY: number) => void,
): () => void {
  const pointers = new Map<number, { x: number; y: number }>();
  // Tippen = kurz und fast ohne Bewegung, sonst ist es Verschieben
  let tapStart: { x: number; y: number; time: number } | null = null;
  let moved = 0;
  let pinchStart = 0;
  let zoomStart = 1;

  const clampTarget = () => {
    if (!bounds) return;
    const t = iso.target;
    t.x = Math.min(bounds.maxX, Math.max(bounds.minX, t.x));
    t.z = Math.min(bounds.maxZ, Math.max(bounds.minZ, t.z));
    iso.lookAt(t.x, t.y, t.z);
  };

  const pinchDistance = () => {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  const onDown = (e: PointerEvent) => {
    element.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      tapStart = { x: e.clientX, y: e.clientY, time: performance.now() };
      moved = 0;
    } else {
      tapStart = null;
    }
    if (pointers.size === 2) {
      pinchStart = pinchDistance();
      zoomStart = iso.zoom;
    }
  };

  const onMove = (e: PointerEvent) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };
    pointers.set(e.pointerId, next);
    moved += Math.hypot(next.x - prev.x, next.y - prev.y);
    if (pointers.size === 1) {
      iso.panByPixels(next.x - prev.x, next.y - prev.y, element.clientHeight);
      clampTarget();
    } else if (pointers.size === 2 && pinchStart > 0) {
      iso.setZoom(zoomStart * (pinchDistance() / pinchStart));
    }
  };

  const onUp = (e: PointerEvent) => {
    const wasTracked = pointers.delete(e.pointerId);
    if (
      wasTracked &&
      e.type === 'pointerup' &&
      tapStart &&
      pointers.size === 0 &&
      moved < 10 &&
      performance.now() - tapStart.time < 500
    ) {
      onTap?.(e.clientX, e.clientY);
    }
    if (pointers.size === 0) tapStart = null;
    if (pointers.size < 2) pinchStart = 0;
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    iso.setZoom(iso.zoom * Math.exp(-e.deltaY * 0.0015));
  };

  element.addEventListener('pointerdown', onDown);
  element.addEventListener('pointermove', onMove);
  element.addEventListener('pointerup', onUp);
  element.addEventListener('pointercancel', onUp);
  element.addEventListener('wheel', onWheel, { passive: false });

  return () => {
    element.removeEventListener('pointerdown', onDown);
    element.removeEventListener('pointermove', onMove);
    element.removeEventListener('pointerup', onUp);
    element.removeEventListener('pointercancel', onUp);
    element.removeEventListener('wheel', onWheel);
  };
}
