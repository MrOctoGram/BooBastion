# Feedbackbogen für den Testkreis

Kurz, damit möglichst viele antworten. Tester brauchen kein Konto und keine App, nur einen Browser.

## So läuft ein Test

1. Tom schickt den Link: <https://mroctogram.github.io/BooBastion/> (Handy quer oder PC).
2. **Nichts erklären.** Ob das Spiel ohne Erklärung verständlich ist, ist genau die wichtigste Frage. Wenn jemand fragt, merken, was gefragt wurde, und erst danach antworten.
3. Feedback geht jederzeit über den **Sprechblasen-Knopf** oben rechts (das Spiel hält an) und am Ende der Nacht über **Feedback geben**. Es öffnet sich ein kleines Formular: Sterne (1 bis 5) für Spaß, Verständlichkeit, Grusel und Aussehen, dazu Freitext. Am Ende stehen dort die festen Fragen 1 bis 5.
4. **Per WhatsApp senden** öffnet WhatsApp mit dem fertigen Text; der Tester wählt den Chat mit Tom und schickt ab. Alternativen: **Per Mail** (Empfänger selbst eintragen) oder **Text kopieren**. Das Spiel hängt Spielstand bzw. Testbericht mit Code-Zeile selbst an. Absichtlich stehen keine Kontaktdaten im Code, weil Repo und Seite öffentlich sind.
5. Tom gibt die Berichte an Claude weiter (einfach einfügen), Claude wertet sie aus.

## Die fünf festen Fragen

Immer dieselben, damit sich Versionen vergleichen lassen (siehe Gesamtkonzept, Abschnitt 10):

1. Was war das Ziel des Spiels?
2. Welche Besucher hatten wovor Angst?
3. Was hat genervt oder war unklar?
4. Was war der beste Moment?
5. Würdest du noch eine Runde spielen? (1 = nein, 5 = sofort)

## Was Tom beobachten kann (wenn er daneben sitzt)

- Wo zögert die Person zum ersten Mal? Wie lange?
- Findet sie die leuchtenden Plätze ohne Hilfe?
- Schaut sie in die Besucherliste? Von selbst?
- Lacht, erschrickt oder flucht sie? Bei was?
- Spielt sie freiwillig eine zweite Runde?

Notizen reichen in Stichworten.

## Was die Code-Zeile bedeutet

Beispiel:

```
v0.2.0+abc1234 | herrenhaus-1 | lost | W5/8 | HP0/20 | t6:12 | bau1:40 | erst23s | x2:35% | kette3/41 | verk1 | spuk:bells2+portrait1 | durch:W4:handyman1 W5:handyman2+agent1 | fps58/41 q0 lade1.8s | touch 844x390@3
```

| Teil              | Bedeutung                                                         | Worauf achten                                         |
| ----------------- | ----------------------------------------------------------------- | ----------------------------------------------------- |
| `v…`              | Spielversion                                                      | Berichte nur innerhalb einer Version vergleichen      |
| `lost` / `won`    | Ergebnis                                                          |                                                       |
| `W5/8`            | bis zu welcher Welle gespielt                                     | Viele verlieren in derselben Welle: Spitze zu steil   |
| `HP0/20`          | Hausfrieden am Ende                                               |                                                       |
| `t6:12`           | echte Spieldauer                                                  | Ziel für Nacht 1: 5 bis 10 Minuten                    |
| `bau1:40`         | Zeit in Bauphasen                                                 | Sehr hoch: Entscheidungen zu schwer oder unklar       |
| `erst23s`         | Sekunden bis zum ersten aufgestellten Spuk (`-` = nie)            | Über 30 s: Einstieg unklar                            |
| `x2:35%`          | Anteil der Wellenzeit mit Tempo ×2                                | Sehr hoch: Wellen fühlen sich zu lang an              |
| `kette3/41`       | längste Schauerkette / Treffer mit Kette                          | Niedrig: Ketten werden nicht verstanden               |
| `verk1`           | wie oft abgebaut wurde                                            | Häufig: Spieler korrigieren Fehlentscheidungen        |
| `spuk:…`          | aufgestellte Spukwesen nach Art                                   | Immer nur eine Art: Mischen wird nicht belohnt        |
| `durch:…`         | wer in welcher Welle durchgebrochen ist                           | Immer derselbe Typ: Gegenmittel unklar oder zu schwach |
| `fps58/41 q0 lade1.8s` | Bildrate in den Wellen / schlechteste Sekunde, Qualitätsstufe (0 = voll), Ladezeit | fps unter 45 oder q über 0: Gerät kommt nicht mit, siehe `docs/technik/leistungsbudget.md` |
| `touch 844x390@3` | Gerät: Touch oder Maus, Bildschirmgröße, Pixeldichte              | Probleme nur auf kleinen Handys?                      |

Das Spiel merkt sich auf jedem Gerät die letzten 30 Code-Zeilen und zählt die Runden. „Runde 2 auf diesem Gerät“ im Bericht heißt also: Die Person hat freiwillig nochmal gespielt. Das ist das Gate für Phase 3.

## Datenschutz

Nichts wird automatisch verschickt. Der Bericht enthält weder Namen noch Standort, nur Spielzahlen und die Bildschirmgröße. Er verlässt das Gerät nur, wenn der Tester ihn selbst teilt.
