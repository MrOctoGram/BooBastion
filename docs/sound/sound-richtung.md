# Sound-Richtung

Ton macht in einem Gruselspiel die halbe Wirkung. Ziel: glaubwürdig unheimlich wie ein altes Haus bei Nacht, nie schrill, nie eklig. Der große Schreck soll zusammenzucken lassen, die vielen kleinen Treffer bleiben ein leiser Teppich.

## Klangbild

- **Atmosphäre:** Wind ums Haus, Regen an den Fenstern, ein tiefer, leicht schwebender Brummton, ab und zu knarrt Holz. Während einer Welle wird die Atmosphäre heller und drängender (Filter öffnet sich), in der Pause dumpf und leise.
- **Räume klingen aus ihrer Ecke** (links/rechts im Bild): Halle = Standuhr tickt und schlägt zu jeder vollen Stunde die Uhrzeit, Salon = Kaminfeuer, Küche = tropfender Wasserhahn, Bibliothek = Seiten blättern sich um, Galerie = Schritte, wo niemand ist, später eine verstimmte Spieluhr. Neue Raumtypen bekommen ihre Geräusche in `ROOM_LAYERS` (`src/audio/ambience.ts`).
- **Die Nacht verändert sich:** abends ruft ein Waldkauz, ab etwa der Hälfte der Nacht zieht Gewitter auf, der Regen wird stärker.
- **Spukwesen beim Auslösen:** jedes hat einen eigenen Klang, einmal pro Auslösung (nicht pro getroffenem Besucher): Dienstbotenglocken, Orgelakkord, ausgeblasene Kerzen, knarzender Porträtrahmen mit Flüstern, Kronleuchter (Kette, Kristall, Aufschlag), Ritterrüstung (Metallschritte), fliegendes Geschirr (Klappern, Zerspringen). Ohne eigenen Klang spielt der Klang der Schreckensart.
- **Besuchergruppen reagieren:** kurzes erschrockenes „Ah!“ bei heftigem Schreck, verzaubertes „Ooh“ beim Köder, gedämpftes Reden beim Hereinkommen. Stimmlage je Figur (Kinder hell, Handwerker tief). Dazu Sprechblasen mit kurzen Sätzen (`say.*` in den Sprachdateien) und die Gruppe rückt nach einem Schreck zusammen. Begrenzt: pro Gruppe höchstens alle 3,5 s eine Blase, pro Person höchstens alle 1,2 s eine Stimme.
- **Spuk nach Schreckensart:** Jede Art hat einen eigenen, sofort erkennbaren Klang. Wer blind spielt, soll hören, welche Art gerade trifft.
  - Dunkel: fauchendes Erlöschen, tief abfallend
  - Laut: scheppernde Glocken und Klingeln (unharmonische Teiltöne wie echtes Metall)
  - Unheimlich: Flüstern mit Zittern und gleitender Tonhöhe
  - Schock: trockener Knall mit Absacken in die Tiefe
- **Besucher:** erschrockenes Luftholen bei der Flucht. Großer Schreck (Kette aus 3+ Arten): Orchesterschlag mit Paukenschlag.
- **Haus:** Herzschlag mit dissonantem Nachhall, wenn ein Besucher das Herz erreicht. Ferne Turmglocke zum Wellenstart.
- **Bedienung:** kurze, weiche Klicks. Ablehnung (zu teuer) als tiefes Brummen. Öffnen und Schließen als leises Wischen.
- **Kein Splatter:** keine Angst- oder Schmerzensschreie, kein Würgen, kein Blut-Geräusch. Erlaubt ist nur ein kurzes Zusammenzucken („Ah!“, „Huch!“).

## Regeln

1. **Lautstärke folgt Bedeutung,** genau wie beim Game Feel. Abgebrühte Treffer (×½) sind stumm.
2. **Kein Klangbrei.** Jeder Klang hat eine Höchstzahl gleichzeitiger Stimmen und einen Mindestabstand (`SOUNDS` in `src/audio/audio.ts`). Am Ende sitzt ein sanfter Begrenzer.
3. **Variation.** Jeder Klang wird leicht in der Tonhöhe gestreut, damit 50 gleiche Treffer nicht maschinell klingen.
4. **Drei Regler** im Pausenmenü: Lautstärke, Effekte, Atmosphäre. Die Regler sind quadratisch, „50 %“ klingt also wirklich etwa halb so laut.
5. **Ton startet erst nach der ersten Berührung** (Vorgabe der Browser). Auf dem iPhone zählen nur `touchend`/`click` als Geste, deshalb hören wir auf mehrere Gesten und spielen darin einen stummen Puffer ab. Damit der **Stummschalter** den Ton nicht abschaltet, setzen wir ab iOS 17 `navigator.audioSession.type = 'playback'`, auf älteren Geräten läuft ein stilles HTML-Audio-Element mit (`src/audio/session.ts`).
   **Nur während des Spielens:** Geht die App in den Hintergrund, wird gesperrt oder geschlossen (`visibilitychange`, `pagehide`, `freeze`), wird der Ton sofort stumm geschaltet und angehalten, die Sitzung zurück auf `auto` gestellt und das stille Element pausiert und geleert. Kein Klang läuft nach, keine Mediensteuerung auf dem Sperrbildschirm. Beim Zurückkehren geht der Ton beim nächsten Tippen weiter.
6. **Musik** kommt später. Sie braucht einen eigenen Kanal, der in `AudioEngine` schon vorgesehen werden kann.

## Platzhalter: im Browser erzeugt

Alle jetzigen Klänge sind **keine Aufnahmen**, sondern werden im Browser aus Oszillatoren, Rauschen und Filtern erzeugt (`src/audio/synth.ts`). Vorteile: keine Lizenzfragen, null Download, jede Richtung lässt sich per Zahl ändern. Das reicht, um zu prüfen, ob das Gruseln funktioniert.

Hörproben aller Klänge als WAV liegen im Projektordner unter `boobastion/sound-proben/` (neue Klänge in `sound-proben/neu/`, Stimmen je Figur).

## Später: echte Aufnahmen (nur CC0)

Wenn ein erzeugter Klang nicht reicht, ersetzen wir sein Rezept durch eine Aufnahme. Erlaubt sind nur Quellen mit **CC0** (gemeinfrei, keine Namensnennung nötig, kommerziell erlaubt, auch für Steam):

| Quelle                                    | Was                                        | Hinweis                                       |
| ----------------------------------------- | ------------------------------------------ | --------------------------------------------- |
| Kenney (kenney.nl), Audio-Pakete          | Bedienung, Aufprall, Glocken, RPG-Geräusche | durchgehend CC0                               |
| Freesound (freesound.org)                 | Wind, Knarren, Türen, Atmen                | **nur** Filter „Creative Commons 0“ verwenden |
| OpenGameArt (opengameart.org)             | Ambiente, Musik                            | nur Einträge mit Lizenz CC0                   |
| Sonniss „GDC Game Audio Bundle“           | sehr hochwertige Effekte                   | eigene lizenzfreie Lizenz, **nicht CC0**: vorher fragen |

Jede Aufnahme kommt mit Quelle, Autor, Link und Lizenz in [`docs/lizenzen.md`](../lizenzen.md). Dateien als `.ogg` und `.m4a` (Safari), höchstens 100 KB pro Effekt, Atmosphäre gestreamt.

## Hörproben

Claude rendert alle Rezepte bei Bedarf mit `OfflineAudioContext` aus dem Entwicklungsserver in WAV-Dateien (Projektordner `boobastion/sound-proben/`). So lässt sich die Richtung beurteilen, ohne zu spielen.

## Wo es im Code steht

- `src/audio/synth.ts`: die Rezepte
- `src/audio/audio.ts`: Kanäle, Mischpult (`SOUNDS`), Zuordnung Ereignis → Klang (`soundFor`), Begrenzer, Stimmen, Dauer-Atmosphäre
- `src/audio/ambience.ts`: Raumgeräusche und Nachtverlauf (planbar ohne Browser), Stundenschläge
- `src/audio/session.ts`: iPhone-Entsperren, Stummschalter, Stummschalten beim Verlassen
- `src/game/reactions.ts`: wer wann was sagt, Stimmen, Zusammenrücken (Texte `say.*` in den Sprachdateien)
- `src/ui/speech.ts`: Sprechblasen über den Figuren
- `tests/audio.test.ts`: jede Schreckensart klingt anders, Begrenzer greift
