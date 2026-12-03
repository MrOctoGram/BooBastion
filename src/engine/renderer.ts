import { ACESFilmicToneMapping, SRGBColorSpace, WebGLRenderer } from 'three';

/** Höchstens 2-fache Pixeldichte: auf Handys mit 3x-Displays spart das viel Rechenzeit. */
export const MAX_PIXEL_RATIO = 2;

export function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function createRenderer(container: HTMLElement): WebGLRenderer {
  const renderer = new WebGLRenderer({
    antialias: window.devicePixelRatio < 2, // bei hoher Pixeldichte reicht die Auflösung als Kantenglättung
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);
  return renderer;
}

/** Ruft `onResize` bei jeder Größenänderung (auch Drehen des Handys) mit Breite/Höhe in CSS-Pixeln auf. */
export function watchSize(
  element: HTMLElement,
  onResize: (width: number, height: number) => void,
): () => void {
  const observer = new ResizeObserver(() => {
    onResize(element.clientWidth, element.clientHeight);
  });
  observer.observe(element);
  onResize(element.clientWidth, element.clientHeight);
  return () => observer.disconnect();
}
