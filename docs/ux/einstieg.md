# Einstieg ohne Textwand

Die ersten Minuten entscheiden, ob jemand weiterspielt. Boo Bastion erklärt sich deshalb durch Spielen: kein Erklärbildschirm vorab, sondern genau ein Hinweis zur richtigen Zeit.

## Grundsätze

1. **Tun vor Lesen.** Die erste Handlung (Platz antippen) ist nach wenigen Sekunden möglich. Kein Dialog vor dem Spiel.
2. **Ein Ziel zur Zeit.** Die Führung zeigt immer auf genau ein Ding: goldener Ring auf dem Platz, golden leuchtende Karte, golden leuchtender Knopf. Daneben eine kurze Sprechblase.
3. **Höchstens ein Satz, höchstens zwei.** Jeder Hinweis passt auf das kleinste Handy quer.
4. **Erklären, wenn es passiert.** Was „×2“ bedeutet, erfährt man beim ersten doppelten Schreck, nicht vorher.
5. **Nicht anhalten.** Hinweise im Moment unterbrechen das Spiel nicht und verschwinden nach 6 Sekunden (oder beim Antippen).
6. **Nie zweimal.** Jeder Hinweis erscheint pro Gerät nur einmal. Wer schon gespielt hat, wird nicht mehr geführt.
7. **Abschaltbar und wiederholbar.** Im Pausenmenü: Hinweise an/aus und „Einführung neu“.
8. **Die erste Wahl gelingt.** Die Führung schlägt einen Spuk vor, der bei den ersten Besuchern doppelt wirkt (Erlöschende Kerzen gegen Kinder). Der erste Erfolg lehrt die wichtigste Regel: Nutze, wovor Besucher Angst haben.

## Ablauf der ersten Nacht

| Moment                                | Was der Spieler sieht                                                              |
| ------------------------------------- | ---------------------------------------------------------------------------------- |
| Start                                 | Banner „Herrenhaus Wispelstein · Nacht 1“, danach goldener Ring auf einem Platz     |
| Platz angetippt                       | Bauleiste, die Kerzen-Karte leuchtet: „Kinder fürchten die Dunkelheit …“           |
| Kerzen aufgestellt                    | „Welle starten“ leuchtet. Man darf vorher noch mehr bauen                          |
| Erster Treffer                        | „Das Schild über dem Kopf zeigt, wovor jemand Angst hat.“                          |
| Erster doppelter Schreck              | „Große Zahl: doppelter Schreck!“                                                   |
| Erster abgebrühter Treffer            | „Kleine graue Zahl: abgebrüht.“                                                    |
| Erste Schauerkette                    | „Verschiedene Arten kurz hintereinander geben Bonus.“                              |
| Erste Gewöhnung                       | „Dieselbe Art hintereinander wirkt schwächer. Mische!“                             |
| Erste Vorliebe (Köder)                | „Herz: Das gefällt ihr! Sie bleibt fasziniert stehen.“                             |
| Erster Verlust am Herz                | Hausfrieden-Anzeige leuchtet: „Bei 0 Hausfrieden ist die Nacht verloren.“          |
| Erste Welle überstanden               | Besucher-Knopf leuchtet: „Hier siehst du jederzeit, wer kommt …“                   |
| Neuer Besuchertyp in der nächsten Welle | Karte mit Bild: „Neu: Maklerin“ und ihre Eigenart. Punkt am Besucher-Knopf      |

Die Besucherliste mit allen Ängsten bleibt jederzeit über den Besucher-Knopf erreichbar, ist aber kein Pflichtbildschirm mehr.

## Messen

Der Testbericht enthält `erst…s`, die Sekunden bis zum ersten aufgestellten Spuk. Ziel: unter 20 Sekunden beim ersten Spiel. Frage 1 und 2 des Feedbackbogens („Was war das Ziel?“, „Wer hatte wovor Angst?“) zeigen, ob die Hinweise ankommen.

## Wo es im Code steht

- `src/game/tutorial.ts`: Ablauf und Hinweise als reine Logik, getestet in `tests/tutorial.test.ts`
- `src/ui/coach.ts`: Sprechblase, Hervorhebung, Hinweiskarten
- `src/render/manorView.ts`: goldener Ring auf dem Platz (`setCoachSlot`)
- Texte: Schlüssel `tut.*` in den Sprachdateien
