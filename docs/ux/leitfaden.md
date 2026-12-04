# UX-Leitfaden

Gilt für jeden Bildschirm und jedes Bedienelement in Boo Bastion. Ziel: ein Spiel, das sich auf Handy und PC gleich selbstverständlich anfühlt und bei dem jede Berührung eine sichtbare Antwort bekommt.

## 1. Bestandsaufnahme der Graubox (Stand v0.2, Dezember 2026)

| Problem                                                                       | Wirkung                                                 | Lösung                                                     | Stand         |
| ----------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------- | ------------- |
| Keine Pause, kein Menü                                                        | Anruf oder Ablenkung kostet die Runde                   | Pausenknopf, Esc/P, automatische Pause beim App-Wechsel    | erledigt      |
| Werte oben nur als Symbol, Erklärung nur per Maus-Tooltip                     | Auf dem Handy bleibt unklar, was Herz und Geist bedeuten | Tooltips per langem Drücken, Hover und Tastaturfokus       | erledigt      |
| Spuk wird beim ersten Tippen sofort gekauft, Reichweite nur per Maus sichtbar | Fehlkäufe auf dem Handy, keine Vorschau                 | Touch: erst antippen (Vorschau), dann nochmal tippen       | erledigt      |
| Zu teure Karten sind ausgegraut und reagieren nicht                           | Spieler weiß nicht, warum                               | Karte zeigt „fehlen 15“, Antippen erklärt es               | erledigt      |
| Knopf „Tempo ×1“ an derselben Stelle wie „Welle starten“                      | Bedeutung wechselt unbemerkt                            | Eigener Tempo-Knopf mit Symbol                             | erledigt      |
| Sprache und Vollbild belegen den besten Platz oben rechts                     | Wichtiges (Besucher, Pause) rutscht weg                 | Ins Pausenmenü verschoben                                  | erledigt      |
| Keine Tastenkürzel                                                            | PC-Spieler müssen alles klicken                         | Kürzel, am PC als kleine Tastensymbole sichtbar            | erledigt      |
| Kein Feedback beim Drücken                                                    | Wirkt träge                                                 | Knöpfe und Karten sinken beim Drücken ein                  | erledigt      |
| Systemschrift Georgia                                                         | sieht auf jedem Gerät anders aus                        | Eigene Schriften im Spiel (offline verfügbar)              | erledigt      |
| Neustart ohne Rückfrage                                                       | Versehentlich alles verloren                            | Zweiter Tipp zur Bestätigung                               | erledigt      |
| Besucherliste als Textwand vor dem Start | Viele lesen sie nicht | Einstieg durch Spielen, siehe [einstieg.md](einstieg.md) | erledigt |
| Kaum Rückmeldung bei Treffern, Bauen und Verlust                              | Spiel fühlt sich flach an                               | Game Feel, siehe [game-feel.md](game-feel.md)              | erledigt      |
| Kein Ton | Grusel fehlt | [Sound-Richtung](../sound/sound-richtung.md) | erledigt |
| Farbe als einziges Unterscheidungsmerkmal an manchen Stellen | Für Farbenblinde schwer | [Barrierefreiheit](barrierefreiheit.md) | erledigt |

## 2. Grundsätze

1. **Jede Berührung bekommt eine Antwort.** Innerhalb von 100 ms sichtbar (Einsinken, Hervorhebung), bei wichtigen Aktionen zusätzlich Ton und Vibration.
2. **Finger zuerst, Maus genauso gut.** Alles, was per Hover geht, geht auch per langem Drücken und per Tastatur. Hover ist nie die einzige Möglichkeit.
3. **Tippflächen mindestens 44 × 44 px**, auch wenn das Element kleiner aussieht.
4. **Das Spielbild hat Vorrang.** Bedienelemente am Rand, halbtransparent, nichts deckt den Laufweg länger als nötig ab.
5. **Ein Akzent pro Bildschirm.** Nur die wichtigste nächste Aktion ist rot (`btn-primary`).
6. **Erklären, wenn es gebraucht wird.** Keine Texte vorab, sondern im Moment, in dem die Frage entsteht (z. B. „fehlen 15“ direkt auf der Karte).
7. **Fehler verhindern statt bestrafen.** Teure oder unumkehrbare Aktionen brauchen eine Vorschau oder einen zweiten Tipp.
8. **Pause ist immer erreichbar.** Und das Spiel pausiert selbst, wenn die App in den Hintergrund geht oder ein Dialog offen ist.
9. **Zahlen in der Sprache des Spielers.** `0,9` auf Deutsch, `0.9` auf Englisch (`Intl.NumberFormat`).
10. **Bewegung mit Zweck.** Animationen zeigen, woher etwas kommt und wohin es geht. Wer weniger Bewegung eingestellt hat, bekommt sie fast sofort.

## 3. Design-Tokens

Alle Werte stehen in `src/ui/tokens.css`. Neue Farben, Abstände oder Schriftgrößen kommen dort hinzu, nie direkt in einen Stil.

| Gruppe     | Beispiele                                                       | Regel                                                                  |
| ---------- | --------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Farben     | `--c-bg`, `--c-surface-1..3`, `--c-ink`, `--c-accent`           | Dunkler Grund, warme helle Schrift, ein Rot als Akzent                 |
| Schrecken  | `--c-dark`, `--c-loud`, `--c-creepy`, `--c-shock`, `--c-lure`   | Immer zusammen mit dem Symbol der Schreckensart                        |
| Schrift    | `--font-body` (Alegreya), `--font-display` (IM Fell English SC) | Display nur für Überschriften. Größen `--fs-xs` bis `--fs-xxl`         |
| Textgröße  | `--text-scale`                                                  | Alle Schriftgrößen hängen daran (für die Barrierefreiheit)             |
| Abstände   | `--sp-1` (4 px) bis `--sp-6` (32 px)                            | 4er-Raster                                                             |
| Bedienung  | `--tap-min` (44 px), `--gutter-*`                               | Gutter berücksichtigen Notch und abgerundete Ecken                     |
| Bewegung   | `--dur-fast/med/slow`, `--ease-out`, `--ease-back`              | Bei „weniger Bewegung“ automatisch fast 0                              |
| Ebenen     | `--z-hud`, `--z-sheet`, `--z-overlay`, `--z-tip`                | Keine eigenen z-index-Zahlen                                           |
| Rahmen     | `--c-brass`, `--c-brass-hi`, `--frame`, `--radius-*` (2–4 px)   | Messinglinie, schwarze Fuge, dunkle Innenkante; kaum gerundet wie Holz und Metall |

Schriften: Alegreya und IM Fell English SC stehen unter der SIL Open Font License und werden mit dem Spiel ausgeliefert (über `@fontsource`), damit sie auch offline und später auf Steam funktionieren.

## 4. Bausteine

In `src/ui/components.css`. Neue Bildschirme setzen sich daraus zusammen.

| Baustein   | Klasse                                                            | Wofür                                                    |
| ---------- | ----------------------------------------------------------------- | -------------------------------------------------------- |
| Knopf      | `.btn`, dazu `.btn-primary`, `.btn-ghost`, `.btn-danger`, `.btn-lg`, `.btn-block`, `.btn-icon` | Jede Aktion                                              |
| Chip       | `.chip`                                                           | kleine Werte und Marken                                  |
| Schild     | `.plaque`                                                         | Werte im HUD (Schauder, Spukenergie), mit Doppelrahmen   |
| Spiegel    | `#stat-house`, `src/ui/mirror.ts`                                 | Hausfrieden als Spiegel mit Rissen, keine Zahl           |
| Nacht      | `#stat-wave` (`.night`)                                           | Uhrzeit, Mond auf der Stundenbahn, Morgengrauen          |
| Besuch     | `.visit-line`                                                     | Anlass mit Figuren, in Ankündigung und Gästebuch         |
| Panel      | `.panel`, `.panel.center`                                         | Inhalt von Dialogen                                      |
| Overlay    | `.overlay.dim`                                                    | Abgedunkelter Hintergrund für Dialoge                    |
| Karte      | `.card` mit `--c` als Farbe, `aria-pressed`, `aria-disabled`      | Spukwesen, später Hausbuch-Karten                        |
| Segment    | `.seg` mit `.btn[aria-pressed]`                                   | Auswahl aus wenigen Werten (Sprache)                     |
| Umschalter | `.btn.toggle[role=switch][aria-checked]`                          | An/Aus-Einstellungen                                     |
| Zeile      | `.setting`                                                        | Einstellung mit Beschriftung links, Bedienung rechts     |
| Tooltip    | `data-tip="schlüssel"` oder `data-tip-text="…"`                   | Erklärung auf Abruf                                      |
| Kurzmeldung| `#toast`                                                          | Ereignis ohne Handlung (Welle überstanden)               |
| Taste      | `<kbd class="key">B</kbd>`                                        | Tastenkürzel, nur am PC sichtbar                         |

**Zustände, die jeder Baustein hat:** normal, Hover (nur bei Maus), gedrückt (einsinken), Fokus (gelber Rahmen), deaktiviert (halbtransparent, erklärt auf Antippen warum).

## 5. Bedienung

| Aktion                | Touch                                        | Maus                            | Tastatur          |
| --------------------- | -------------------------------------------- | ------------------------------- | ----------------- |
| Kamera verschieben    | ein Finger ziehen                            | linke Taste ziehen              |                   |
| Zoomen                | zwei Finger                                  | Mausrad                         |                   |
| Platz wählen          | antippen                                     | klicken                         |                   |
| Spuk aufstellen       | Karte antippen (Vorschau), nochmal tippen    | Darüberfahren (Vorschau), klicken | `1` bis `6`     |
| Erklärung anzeigen    | lange drücken                                | kurz darüber verweilen          | Fokus mit `Tab`   |
| Tür öffnen (Welle)    | Knopf                                        | Knopf                           | `Leertaste`       |
| Tempo umschalten      | Knopf                                        | Knopf                           | `F` oder `Leertaste` |
| Besucherliste         | Knopf                                        | Knopf                           | `B`               |
| Pause / Menü          | Knopf                                        | Knopf                           | `Esc` oder `P`    |
| Dialog schließen      | Knopf                                        | Knopf                           | `Esc`             |

## 6. Prüfliste für jeden neuen Bildschirm

- [ ] Nur Bausteine und Tokens verwendet, keine neuen Farben oder Größen im Stil
- [ ] Alle Tippflächen mindestens 44 px, auch im Querformat auf kleinen Handys (844 × 390)
- [ ] Mit Finger, Maus und Tastatur bedienbar; Fokus sichtbar
- [ ] Hover-Infos auch per langem Drücken erreichbar
- [ ] Höchstens ein `btn-primary`
- [ ] Alle Texte in `de.json` und `en.json`, Zahlen über `Intl.NumberFormat`
- [ ] Dialoge pausieren das Spiel und schließen mit `Esc`
- [ ] Nichts verdeckt dauerhaft den Laufweg
- [ ] Bildschirmfoto auf Handy quer und PC angesehen
