# Speicherstand

Alles, was Boo Bastion sich auf einem Gerät merkt, liegt in **einem** versionierten Speicherstand. Code: [`src/save/save.ts`](../../src/save/save.ts), Tests: [`tests/save.test.ts`](../../tests/save.test.ts).

## Was gespeichert wird

| Abschnitt  | Inhalt                                                          |
| ---------- | --------------------------------------------------------------- |
| `locale`   | gewählte Sprache                                                |
| `settings` | alle Einstellungen aus dem Pausenmenü (Ton, Bewegung, Text …)   |
| `tutorial` | ob der geführte Anfang erledigt ist, welche Tipps schon kamen   |
| `progress` | je Mission: gespielt, gewonnen, beste Sterne, bester Hausfrieden |
| `playtest` | Zähler und letzte Code-Zeilen für den Testbericht               |

Nicht gespeichert wird eine laufende Runde. Runden sind kurz; wer die Seite schließt, beginnt die Mission neu.

## Speicherorte im Browser

- `boobastion.save`: der Hauptstand (JSON)
- `boobastion.save.bak`: der Stand vor dem letzten Schreiben
- `boobastion.save.kaputt`: ein unlesbarer Hauptstand, aufgehoben für Fehlerberichte

## Regeln

1. **Jede Änderung am Aufbau bekommt eine Migration.** `SAVE_VERSION` hochzählen und hinten an `MIGRATIONS` eine Funktion anhängen, die Version N in N+1 überführt. Bestehende Migrationen nie ändern. Ein Test prüft, dass es für jede Version eine gibt.
2. **Alles wird beim Laden geprüft.** `sanitize()` lässt nur bekannte Felder mit gültigen Werten durch. Kaputtes fällt auf den Standard zurück, der Rest bleibt erhalten.
3. **Vor jedem Schreiben wird gesichert.** Ist der Hauptstand unlesbar, lädt das Spiel die Sicherung.
4. **Neuere Stände werden nie überschrieben.** Öffnet jemand eine ältere Spielversion (z. B. einen alten Link), liest das Spiel den Stand, speichert aber nichts. So geht beim Zurückwechseln nichts verloren.
5. **Gebündelt schreiben.** Änderungen werden nach 300 ms gesammelt gespeichert, beim Verlassen der Seite (`pagehide`, Tab im Hintergrund) sofort.
6. **Ohne Speicher spielbar.** Im privaten Modus oder bei vollem Speicher läuft das Spiel normal, merkt sich aber nichts über die Sitzung hinaus.
7. **Keine persönlichen Daten.** Kein Name, keine Kennung, nichts, was Rückschlüsse auf die Person zulässt.

## Übernahme aus Version 0.3

Bis 0.3 lagen Sprache, Einstellungen, Tutorial und Testbericht in einzelnen Schlüsseln (`boobastion.locale`, `boobastion.settings.v1`, `boobastion.tutorial.v1`, `boobastion.playtest.v1`). Migration 0 sammelt sie beim ersten Start ein und speichert sofort im neuen Format. Die alten Schlüssel bleiben liegen, falls jemand noch einmal eine alte Version öffnet.

## Sichern und Laden

Im Pausenmenü unter „Spielstand“ gibt es **Sichern** (kopiert den Stand als Text-Code) und **Laden** (Code einfügen, übernehmen, Seite lädt neu). Damit können Tester ihren Fortschritt auf ein anderes Gerät mitnehmen oder bei Fehlern mitschicken. Der Code ist Base64 aus JSON, also nicht verschlüsselt.

Das Spiel bittet den Browser außerdem um dauerhaften Speicher (`navigator.storage.persist()`), damit z. B. Safari den Stand nicht nach einigen Tagen ohne Besuch löscht.

## Später: Steam

Für eine Desktop-Version kann `SaveStore` statt `localStorage` jeden Speicher mit `getItem`/`setItem` bekommen, etwa eine Datei oder Steam Cloud. Aufbau, Migrationen und Prüfung bleiben gleich.
