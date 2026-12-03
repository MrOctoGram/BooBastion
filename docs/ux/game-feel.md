# Game Feel

Game Feel ist das, was ein Spiel „poliert“ wirken lässt: Jede Aktion bekommt eine Antwort, die man sieht, hört und am Handy spürt. Boo Bastion ist ein Gruselspiel. Der große Schreck soll deshalb **körperlich** ankommen, die vielen kleinen Treffer dagegen dezent bleiben.

## Grundsätze

1. **Stärke folgt Bedeutung.** Ein abgebrühter Treffer (×½) blitzt kaum, ein Treffer mit Angst (×2) deutlich, der große Schreck mit Zeitlupe und Banner. Verlust am Herz wackelt am stärksten.
2. **Trauma statt fester Wackler.** Ereignisse addieren „Trauma“ (0 bis 1), es klingt von selbst ab. Die Wackelstärke ist Trauma², dadurch summieren sich viele kleine Treffer nicht zu Dauergewackel.
3. **Zeitlupe sparsam.** Höchstens alle 0,6 s, nur beim großen Schreck und bei der Niederlage. Sonst fühlt sich das Spiel zäh an.
4. **Vibration kurz.** 6 bis 60 ms, Muster nur für große Momente. Gedrosselt auf höchstens eine alle 70 ms.
5. **Alles abschaltbar.** Wackeln und Vibration im Pausenmenü. Bei „weniger Bewegung“ im Betriebssystem werden UI-Animationen fast sofort.
6. **Feedback nie nur in einem Kanal.** Was wackelt, blitzt auch auf. Später kommt Ton dazu (Schritt 3).
7. **Kein Splatter.** Rotes Aufblitzen am Rand steht für Gefahr, nicht für Blut.

## Was passiert wann

| Ereignis                        | Bild                                                        | Wackeln | Zeitlupe        | Vibration      |
| ------------------------------- | ----------------------------------------------------------- | ------- | --------------- | -------------- |
| Spuk aufgestellt                | Spukwesen poppt mit Überschwingen auf, heller Ring          | leicht  |                 | 12 ms          |
| Spuk abgebaut                   | schrumpft weg                                               |         |                 | 8 ms           |
| Spuk löst aus                   | Ring in der Farbe der Schreckensart, Spukwesen federt       |         |                 |                |
| Treffer ×½ / ×1 / ×2            | Figur blitzt in der Farbe der Art und zuckt, Zahl poppt auf | – / – / leicht |          | – / – / 6 ms   |
| Treffer mit Kette aus 3+ Arten  | wie oben, stärker                                           | mittel  | 0,07 s auf 25 % | 10 ms          |
| Besucher flieht                 | Figur springt vor Schreck hoch                              | leicht  |                 | 10 ms          |
| Flucht durch Kette aus 3+ Arten | Sprung, Banner „Großer Schreck!“                            | stark   | 0,2 s auf 15 %  | Muster         |
| Besucher erreicht das Herz      | roter Rand, Herzlicht flackert, Hausfrieden-Chip zittert    | stark   |                 | 60 ms          |
| Welle beginnt                   | Banner „Welle 3“ bzw. „Letzte Welle“                        |         |                 | 15 ms          |
| Schauder kommen dazu            | Zahl zählt hoch, Chip hüpft                                 |         |                 |                |
| Sieg                            | Endbildschirm                                               |         |                 | Muster         |
| Niederlage                      | Endbildschirm                                               | sehr stark | 0,5 s auf 20 % | langes Muster |

## Wo es im Code steht

- `src/feel/feel.ts`: Tabelle `FEEL` und Funktion `respond()` legen die Stärken fest. Hier wird abgestimmt. Getestet in `tests/feel.test.ts`.
- `src/render/manorView.ts`: Treffer-Blitz, Sprung, Aufpoppen, Wegschrumpfen, Herzlicht.
- `src/ui/gameUi.ts` und `src/style.css`: Banner, roter Rand, Chips, hochzählende Zahlen.
- `src/settings.ts`: Einstellungen Wackeln und Vibration.

## Abstimmen

Wackeln oder Zeitlupe zu stark? Nur die Zahlen in `respond()` bzw. `FEEL` ändern. Faustregel: Wenn Tester das Wackeln bemerken und kommentieren, ist es zu stark. Es soll man spüren, nicht sehen.
