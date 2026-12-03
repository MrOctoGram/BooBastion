# Barrierefreiheit

Boo Bastion soll für möglichst viele spielbar sein: mit Farbsehschwäche, mit kleinem Handy oder schlechten Augen, mit Bewegungsempfindlichkeit, ohne Ton und mit weniger schnellen Reaktionen. Früh eingeplant kostet das wenig, nachträglich viel.

Orientierung: [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/) (Stufe „Basic“ vollständig, „Intermediate“ wo sinnvoll) und WCAG 2.2 für die Bedienoberfläche.

## Einstellungen (Pausenmenü → Zugänglichkeit)

| Einstellung       | Werte                        | Wirkung                                                                                  |
| ----------------- | ---------------------------- | ---------------------------------------------------------------------------------------- |
| Textgröße         | A−, A, A+, A++ (90–130 %)    | alle Texte der Oberfläche über `--text-scale`                                            |
| Farben            | Standard, Farbenblind        | Schreckensarten in Okabe-Ito-Farben, unterscheidbar bei Rot-Grün- und Blau-Gelb-Schwäche |
| Spieltempo        | Ruhig (70 %), Normal         | das ganze Spiel läuft langsamer, mehr Zeit zum Reagieren                                 |
| Bewegung          | System, Weniger, Voll        | „Weniger“: keine Wackler, keine aufspringenden Animationen, Übergänge sofort             |
| Bildschirmwackeln | an/aus                       | unabhängig von „Bewegung“ abschaltbar                                                    |
| Vibration         | an/aus                       | nur auf Geräten, die vibrieren können                                                    |

Unter „Allgemein“: Hinweise an/aus, Einführung neu, Sprache. Unter „Ton“: drei getrennte Lautstärken.

## Regeln für alles Neue

1. **Nie nur Farbe.** Jede Schreckensart hat ein eigenes Symbol. Reaktionen stehen als „×2“, „×½“ und Herz da, nicht nur als Farbfläche. Ein Test prüft, dass alle Symbole verschieden sind.
2. **Kontrast.** Text mindestens 4,5:1, Symbole und Bedienelemente mindestens 3:1 gegen den Hintergrund. Tests prüfen beide Paletten.
3. **Nie nur Ton.** Jeder wichtige Klang hat eine sichtbare Entsprechung (Banner, Blitz, Zahl, roter Rand). Das Spiel ist ohne Ton vollständig spielbar.
4. **Schriftgrößen nur über Tokens** (`--fs-*`), damit die Textgröße überall wirkt.
5. **Bewegung über Tokens** (`--dur-*`) und das Attribut `data-motion="reduced"`. Neue Animationen brauchen eine ruhige Variante.
6. **Tippflächen 44 px**, Bedienung mit Finger, Maus und Tastatur (siehe [Leitfaden](leitfaden.md)).
7. **Zeitdruck abmildern.** Pause jederzeit, Bauphase ohne Zeitlimit, ruhiges Tempo wählbar.
8. **Bildschirmleser:** Knöpfe haben Beschriftungen, Werte im HUD haben versteckte Bezeichnungen, Meldungen laufen über `role="status"`.

## Noch offen

- Bauplätze lassen sich noch nicht per Tastatur wählen (nur Tippen/Klicken). Kommt mit dem Hausbuch: Pfeiltasten springen zwischen Plätzen.
- Zoomen geht nur mit zwei Fingern oder Mausrad. Geplant: Zoom-Knöpfe für Einhand-Bedienung.
- Untertitel für Atmosphäre-Klänge (z. B. „Holz knarrt“), falls Tester ohne Ton etwas vermissen.
- Hoher-Kontrast-Modus für das Spielbild (Figuren mit hellem Umriss), sobald die finale Grafik steht.

## Wo es im Code steht

- `src/settings.ts`: Einstellungen und erlaubte Werte
- `src/ui/access.ts`: setzt Textgröße, Bewegung, Farben auf der Seite um
- `src/ui/icons.ts`: Paletten `PALETTES`
- `tests/access.test.ts`: Symbole, Kontraste, ungültige Einstellungen
