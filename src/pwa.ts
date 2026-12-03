/**
 * Offline-Speicher: Ein Service Worker hält das Spiel im Speicher des Geräts,
 * damit es als Web-App vom Home-Bildschirm schnell und auch ohne Netz startet.
 * Nur in der veröffentlichten Version aktiv, nicht beim lokalen Entwickeln.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // Ohne Service Worker läuft das Spiel trotzdem, nur nicht offline.
    });
  });
}
