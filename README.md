# Boo Bastion

Tower-Defense-Spiel, in dem du als Geist ein Spukhaus verteidigst und Besucher vertreibst. Isometrische Ansicht, modernes Setting, Browser (Handy im Querformat und PC), später Steam.

**Spielen:** https://mroctogram.github.io/BooBastion/ (jede Änderung auf `main` wird automatisch veröffentlicht)

**Roter Faden:** [`docs/boo-bastion-gesamtkonzept.md`](docs/boo-bastion-gesamtkonzept.md) enthält Vision, Setting, Mechaniken, Grafik, Technik, Entscheidungslog, Roadmap und offene Fragen. Wer am Projekt arbeitet, liest es zuerst.

## Aufbau

| Ordner                 | Was                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `src/engine/`          | Technik: Renderer, isometrische Kamera, Maus- und Touch-Steuerung.                                                 |
| `src/scenes/`          | Spielszenen. Zurzeit ein Testraum (Salon im Herrenhaus) zum Prüfen von Kamera, Licht und Leistung.                 |
| `src/i18n/`            | Mehrsprachigkeit. Texte in `locales/de.json` und `locales/en.json`.                                                |
| `src/ui/`              | Bedienelemente über dem Spielbild (HTML).                                                                          |
| `public/assets/`       | Bilder, die das Spiel lädt (Figuren usw.).                                                                         |
| `tests/`               | Automatische Tests (Vitest).                                                                                       |
| `prototyp/`            | Frühere Stilproben, unverändert. Im Netz erreichbar unter `/prototyp/iso-haus/` und `/prototyp/stilprobe-gothic/`. |
| `werkzeuge/ki-assets/` | Skripte zum Erzeugen und Freistellen von KI-Bildern.                                                               |
| `docs/kunst/`          | Stilregeln, Prompts und Seeds der verwendeten Bilder.                                                              |

## Entwickeln

Voraussetzung: Node.js 22 oder neuer.

```bash
npm install
npm run dev        # startet lokal, auch im WLAN fürs Handy erreichbar
npm test           # Tests
npm run lint       # Codestil prüfen
npm run build      # fertige Version nach dist/
```

Bei jedem Pull Request prüft GitHub automatisch Lint, Tests und Build.

## Technik-Entscheidungen

- **TypeScript + Three.js + Vite.** Läuft in jedem aktuellen Browser; Three.js wird als eigene Datei ausgeliefert und bleibt im Cache.
- **Isometrische Kamera** (`src/engine/isoCamera.ts`): orthografisch, 30° Neigung (klassische 2:1-Isometrie), 45° Drehung. Ein fester Bildausschnitt ist auf jedem Bildschirmformat ganz sichtbar.
- **Leistung auf dem Handy:** höchstens doppelte Pixeldichte, Kantenglättung nur bei niedriger Pixeldichte.
- **Querformat:** Auf Handys im Hochformat erscheint ein Dreh-Hinweis; im Vollbild (Android) wird das Querformat festgehalten. Als App installiert startet das Spiel quer.
- **Später Steam:** Durch relative Pfade (`base: './'`) lässt sich der Build ohne Änderungen in Electron verpacken. 3D-Modelle (glTF) lädt Three.js direkt.
- **Neue Sprache:** `src/i18n/locales/<code>.json` anlegen und in `src/i18n/index.ts` eintragen. Ein Test stellt sicher, dass keine Texte fehlen.
