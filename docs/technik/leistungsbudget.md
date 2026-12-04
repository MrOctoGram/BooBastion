# Leistungsbudget

Feste Grenzen, damit Boo Bastion auch auf einem älteren Handy flüssig bleibt und nicht mit jeder neuen Funktion schleichend langsamer wird. Jede Grenze wird entweder automatisch geprüft oder ist mit `?perf` sichtbar.

## Referenzgeräte

| Klasse            | Beispiel                                  | Ziel                                   |
| ----------------- | ----------------------------------------- | -------------------------------------- |
| Mindestens        | iPhone XR / 11, Samsung Galaxy A51 (2020) | 60 fps normal, nie unter 30 fps        |
| Mittelklasse heute| iPhone 13, Pixel 7a                       | 60 fps auch im Stresstest mit 100 Besuchern |
| PC                | beliebiger Laptop der letzten 6 Jahre     | 60 fps bei voller Auflösung            |

## Grenzen

### Laden (automatisch geprüft in CI)

`npm run budget` prüft nach jedem Build die Dateigrößen nach gzip gegen `scripts/leistungsbudget.json`. Überschreitung lässt den Pull Request rot werden.

| Gruppe            | Grenze  | Stand v0.3 |
| ----------------- | ------- | ---------- |
| Spielcode (JS)    | 60 KB   | ≈ 30 KB    |
| Three.js          | 150 KB  | ≈ 131 KB   |
| Stile (CSS)       | 15 KB   | ≈ 5 KB     |
| Schriften         | 120 KB  | ≈ 102 KB   |
| Figuren (Bilder)  | 400 KB, je Bild höchstens 120 KB | ≈ 276 KB |
| **Gesamt beim Start** | **900 KB** | ≈ 670 KB |

Ziel daraus: **spielbereit in unter 3 Sekunden über 4G**, unter 5 Sekunden über langsames 3G. Danach lädt der Service Worker alles aus dem Speicher (Start unter 1 Sekunde).

### Laufzeit (sichtbar mit `?perf`, gemessen im Testbericht)

| Messwert                      | Grenze                                   |
| ----------------------------- | ---------------------------------------- |
| Bildrate normal               | 60 fps, schlechteste Sekunde ≥ 45 fps    |
| Bildrate Stresstest (100 Besucher) | ≥ 45 fps auf Mittelklasse            |
| Bildzeit (95 %)               | ≤ 20 ms                                  |
| Zeichenaufrufe (Draw Calls)   | ≤ 150 normal, ≤ 300 bei 100 Besuchern    |
| Dreiecke                      | ≤ 100 000                                |
| Schwebende Zahlen im HTML     | ≤ 40 gleichzeitig (älteste fallen weg)   |
| Gleichzeitige Klänge          | begrenzt pro Klang (siehe Sound-Richtung) |
| Spiellogik                    | feste 30 Schritte pro Sekunde, unabhängig von der Bildrate |

## Was das Spiel selbst tut

1. **Dynamische Auflösung.** Hält ein Gerät 2 Sekunden lang keine 48 fps, senkt das Spiel die Pixeldichte stufenweise (2 → 1,5 → 1,25 → 1). Nach 10 Sekunden mit über 58 fps geht es wieder hoch. Spieler merken davon nur, dass es flüssig bleibt. Logik: `src/engine/quality.ts`, Tests: `tests/quality.test.ts`.
2. **Schatten nur bei Änderung.** Wände und Spukwesen stehen still, die Schattenkarte wird nur nach Bauen oder Abbauen neu gezeichnet statt in jedem Bild.
3. **Pause spart Akku.** In der Pause zeichnet das Spiel nur 10 Bilder pro Sekunde, im Hintergrund gar nicht.
4. **Kein Mutbalken.** Angst zeigt die Figur selbst; die Angst-Blase erscheint erst ab „nervös“. Weniger Sprites pro Besucher, weniger Zeichenaufrufe und ein ruhigeres Bild. Möbel aller Räume sind ein einziges Mesh (ein Zeichenaufruf), Tapete ein Mesh pro Raum.
5. **Höchstens doppelte Pixeldichte**, Kantenglättung nur bei niedriger Pixeldichte (seit dem Fundament).

## Messen

- `?perf` an die Adresse hängen: Bildrate, 95-%-Bildzeit, Zeichenaufrufe, Dreiecke, Qualitätsstufe, Besucherzahl, Zeit bis zum ersten Bild.
- `?stress=100&perf`: Stresstest mit 100 Besuchern.
- **Testbericht:** Die Code-Zeile enthält `fps58/41 q0 lade1.8s`, also durchschnittliche Bildrate in den Wellen, schlechteste Sekunde, schlechteste Qualitätsstufe und Ladezeit. So liefern die Handys des Testkreises echte Zahlen.

## Wenn eine Grenze reißt

1. Erst messen (`?perf`), dann ändern.
2. Nächste Hebel, in dieser Reihenfolge: Besucher-Sprites bündeln (Instancing, ein Zeichenaufruf für alle Figuren eines Typs) → Figuren als Texturatlas → Schriften auf eine reduzieren → Three.js-Module gezielter laden.
3. Eine Grenze nur bewusst erhöhen und im Entscheidungslog des Gesamtkonzepts vermerken.
