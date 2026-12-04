# Boo Bastion

Tower-Defense-Spiel, in dem du als Geist ein Spukhaus verteidigst und Besucher vertreibst. Isometrische Ansicht, modernes Setting, Browser (Handy im Querformat und PC), später Steam.

**Spielen:** https://mroctogram.github.io/BooBastion/ (jede Änderung auf `main` wird automatisch veröffentlicht)

**Roter Faden:** [`docs/boo-bastion-gesamtkonzept.md`](docs/boo-bastion-gesamtkonzept.md) enthält Vision, Setting, Mechaniken, Grafik, Technik, Entscheidungslog, Roadmap und offene Fragen. Wer am Projekt arbeitet, liest es zuerst.

## Aufbau

| Ordner                 | Was                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `src/game/`            | Spiellogik ohne Grafik: Besucher, Spukwesen, Wellen, Mut, Schauerketten. Zahlen in `src/game/data/*.json`.         |
| `src/render/`          | Grafik der Graubox (Herrenhaus aus einfachen Formen, Figuren, Effekte).                                            |
| `src/engine/`          | Technik: Renderer, isometrische Kamera, Maus- und Touch-Steuerung.                                                 |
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

## Auf dem iPhone als App

In **Safari** die Spielseite öffnen, unten auf **Teilen** tippen und **Zum Home-Bildschirm** wählen. Danach startet Boo Bastion vom Home-Bildschirm im Vollbild ohne Browserleiste und lädt auch ohne Netz. Querformat lässt sich auf dem iPhone nicht erzwingen; im Hochformat erscheint ein Dreh-Hinweis.

## Bedienung und UX

Regeln für Bedienung, Design-Tokens und UI-Bausteine: [`docs/ux/leitfaden.md`](docs/ux/leitfaden.md). Tastenkürzel am PC: `Leertaste` Welle starten bzw. Tempo, `1`–`6` Spuk wählen, `B` Besucher, `Esc`/`P` Pause.

## Testen und Balancing

- **Testkreis:** Am Ende jeder Runde gibt es einen Testbericht zum Teilen. Ablauf, Fragen und die Bedeutung der Code-Zeile stehen in [`docs/playtest/feedbackbogen.md`](docs/playtest/feedbackbogen.md).

- `?stress=100` an die Adresse hängen: Leistungstest mit 100 Besuchern und Bildrate.
- `?perf` zeigt Bildrate, Bildzeit, Zeichenaufrufe und Qualitätsstufe. Grenzen und Messmethode: [`docs/technik/leistungsbudget.md`](docs/technik/leistungsbudget.md).
- Spielstand: ein versionierter Stand mit Sicherung, Migrationen und Export. Regeln: [`docs/technik/speicherstand.md`](docs/technik/speicherstand.md).
- `npm run budget` prüft nach dem Build die Dateigrößen (läuft auch in CI).
- `tests/balance.test.ts` spielt die Mission ohne Bildschirm mit verschiedenen Strategien durch (ohne Spuk verloren, gemischter Spuk gewinnt).

## Technik-Entscheidungen

- **TypeScript + Three.js + Vite.** Läuft in jedem aktuellen Browser; Three.js wird als eigene Datei ausgeliefert und bleibt im Cache.
- **Isometrische Kamera** (`src/engine/isoCamera.ts`): orthografisch, 30° Neigung (klassische 2:1-Isometrie), 45° Drehung. Ein fester Bildausschnitt ist auf jedem Bildschirmformat ganz sichtbar.
- **Leistung auf dem Handy:** höchstens doppelte Pixeldichte, Kantenglättung nur bei niedriger Pixeldichte.
- **Querformat:** Auf Handys im Hochformat erscheint ein Dreh-Hinweis; im Vollbild (Android) wird das Querformat festgehalten. Als App installiert startet das Spiel quer.
- **Später Steam:** Durch relative Pfade (`base: './'`) lässt sich der Build ohne Änderungen in Electron verpacken. 3D-Modelle (glTF) lädt Three.js direkt.
- **Neue Sprache:** `src/i18n/locales/<code>.json` anlegen und in `src/i18n/index.ts` eintragen. Ein Test stellt sicher, dass keine Texte fehlen.
