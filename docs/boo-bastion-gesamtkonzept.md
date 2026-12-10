# Boo Bastion – Gesamtkonzept und Entwicklungsplan

Stand: 4. Dezember 2026 · Verantwortlich: Tom (Entscheidungen), Claude (Umsetzung)

Dieses Dokument ist der rote Faden für das Projekt. Es beschreibt nur den **aktuellen Stand**. Wann was entschieden wurde, steht im Entscheidungslog (Abschnitt 9). Überholte Ideen stehen kurz im Anhang. Wer an Boo Bastion arbeitet, liest zuerst dieses Dokument.

---

## 1. Vision in drei Sätzen

Du bist **Gräfin Wispelstein**, die seit 1890 in ihrem Herrenhaus spukt, mitten in einer heutigen Stadt. Nachts dringen Maklerinnen, Influencer, Handwerker, Gutachter und Mutproben-Kids ein und wollen bis zu deinem Spiegel. Mit deinem Gesinde aus Spukwesen verjagst du sie durch Möbel, Gemäuer und moderne Technik, bevor sie ihn zerschlagen.

**Genre:** Tower Defense mit Wellen, Laufwegen und einem Deck pro Mission.
**Plattformen:** Browser auf Handy und PC, langfristig Steam.
**Ton:** düster und glaubwürdig gruselig, comichaft gezeichnet, **kein Blut, kein Splatter**. Niemand wird verletzt: Besucher haben **Mut** statt Lebenspunkte und rennen schreiend davon, wenn er auf null fällt.
**Zielgruppe:** familienfreundlich mit echtem Grusel-Ambiente, ab etwa 10 Jahren.
**Projektart:** Hobbyprojekt mit dem Ziel, es später auf Steam zu veröffentlichen.

### Vier Säulen

Jede neue Idee muss mindestens eine Säule stärken, sonst kommt sie auf die Ideenliste für später.

1. **Den richtigen Schrecken für die richtige Gruppe.** Jeder Besuchertyp hat Ängste, Gleichgültigkeiten und Vorlieben. Wer die Besucherliste liest und passend plant, gewinnt.
2. **Abwechslung wird belohnt.** Ketten aus verschiedenen Schreckensarten geben Bonus. Derselbe Schrecken nutzt sich bei derselben Person sichtbar ab.
3. **Ein Deck pro Nacht.** Jede Mission beginnt mit einer festen Auswahl an Spukwesen und einem kleinen Stapel Spukkarten.
4. **Das Haus wächst mit.** Zwischen den Missionen baust du dein Herrenhaus aus, sammelst Geister und Herzen und schaltest neue Spielweisen frei.

---

## 2. Setting: Nebelfurt heute

Nebelfurt ist eine heutige Stadt. Der Immobilienkonzern **„Glanz & Beton“** kauft Viertel für Viertel auf, um zu sanieren, zu verkaufen oder abzureißen. Doch in jedem Haus schlafen Geister aus der Zeit, in der es gebaut wurde. Dein **Herrenhaus Wispelstein** erwacht als Erstes und weckt nach und nach die Häuser der anderen Viertel.

**Die Gräfin als Hauptfigur:** Die Spielerin oder der Spieler ist die Gräfin. Die Spukwesen sind ihr Gesinde, das sie befehligt. Ihr Spiegel ist ihr Anker im Haus: Zerspringt er, verliert sie den Halt und die Nacht ist verloren. In jedem befreiten Viertel gewinnt sie den Geist des Hauses als Verbündeten (Dienstmädchen, Hausmeister, Brunnenkind) und hilft ihm, sein eigenes Herz-Objekt zu verteidigen. Das App-Icon zeigt sie in ihrem gesprungenen Spiegel.

**Geister aus der Bauzeit:** Die Geister eines Hauses stammen aus seiner Bauzeit. Im Herrenhaus spukt die Gräfin von 1890 (deine Figur), im Altbau das Dienstmädchen von 1910, im Plattenbau der Hausmeister von 1975. Das Smart Home ist neu, steht aber auf altem Grund: Dort spukt das Kind vom zugeschütteten Dorfbrunnen. Jedes Viertel schaltet so einen neuen Geist mit eigenen Fähigkeiten frei.

**Ambiente:** Die Stimmung darf bewusst an klassische Spukhaus-Spiele erinnern. Namen, Figuren, Orte, Begriffe und Optik sind aber vollständig eigen. Wir übernehmen nur die allgemeine Idee, dass Menschen unterschiedliche Ängste haben.

### Viertel und Haustypen

Jedes Viertel hat einen eigenen Haustyp. Er bestimmt Grundriss, Besucher, Spukstücke und eine eigene Regel.

| Viertel und Haus | Status | Typische Besucher | Passender Spuk | Besondere Regel | Herz |
|---|---|---|---|---|---|
| **Stadtrand: altes Herrenhaus** (Heimat) | **Release 1** | Maklerin mit Kaufinteressenten, Erbschaftsverwalter, Geisterjäger mit Kamera, Hochzeitsgesellschaft, Denkmalpflegerin | Ahnenporträts mit folgenden Augen, Ritterrüstung, Hausorgel, Kronleuchter, Kamin, Dienstbotenklingeln | **Geheimgänge:** Geister wechseln blitzschnell zwischen verbundenen Räumen. Zweiter Weg durch den Dienstbotentrakt. Das Klingelbrett zeigt, wo Besucher sind | Spiegel der Gräfin |
| **Neubaugebiet: Smart Home** | **Release 1** | Junge Familie, Smart-Home-Techniker, Nachbar mit Türkamera, Lieferdienst, Babysitterin | Sprachassistent, smarte Lampen, Saugroboter, Rollläden, Kühlschrank-Display, Babyfon, Fernseher | **Vernetzung:** Wer den Smart-Hub übernimmt, löst mehrere Geräte gleichzeitig aus (Kettenspuk). Der Techniker kann den Hub zurücksetzen. Fällt der Strom aus, ist alles dunkel, aber auch alle Geräte still | Alter Brunnen im Garten |
| **Studentenwohnheim** | Favorit für Haus 3 | noch offen | noch offen | noch offen | noch offen |
| **Altstadt: Altbau-Mietshaus** (4 Etagen) | später | Neue Mieter, WG-Studis, Hausverwaltung, Mutproben-Kids, Paketbote | Knarzende Dielen, klopfende Heizungsrohre, Treppenhauslicht mit Zeitschaltuhr, Gegensprechanlage, Briefkästen | **Etagen:** Treppenhaus als Nadelöhr. Lärm wirkt auch eine Etage tiefer. Schlafende Mieter wachen auf und werden selbst zu Besuchern | Standuhr der Hausmeisterwohnung |
| **Hafen: Loft im alten Speicher** | später | Influencer, Start-up-Team, Partygäste, Handwerker, Fotograf | Lastenaufzug, Ketten und Seilwinde, Neonschilder, Musikanlage, Wasser im Keller, Nebelhorn | **Offener Grundriss:** Erscheinungen treffen viele auf einmal, Dunkelheit ist schwer zu halten. Kellerfenster als zweiter Eingang, das Hafenwasser steigt mit jeder Welle | Alte Schiffsglocke |
| **Siedlung: Plattenbau** (11 Etagen) | später | Hausmeister, Sanierungsgutachterin, Jugendclique, Lieferdienst, Nachbarschaftswache | Aufzug, Müllschlucker, Flurlicht mit Bewegungsmelder, Satellitenschüsseln, Heizkörper | **Aufzug und dünne Wände:** Du steuerst den Aufzug. Laut wirkt auch in die Nachbarwohnung. Gleiche Grundrisse, also lassen sich Spukstücke auf andere Etagen übertragen | Heizkessel im Keller |

**Weitere Ideen für später:** Kleingartenkolonie, Hochhaus-Hotel, alte Schule, Kirche mit Glockenturm, leerstehendes Krankenhaus.

### Moderne Spuk-Aspekte

Diese Ideen machen das heutige Setting greifbar und lassen sich in allen Häusern einsetzen:

- **Handy:** Akku plötzlich auf 1 %, die Taschenlampen-App flackert, ein Anruf von der eigenen Nummer. Manche Geister sieht man nur auf dem Kameradisplay.
- **WLAN weg:** Teenager und Influencer verlieren Mut, wenn das Netz ausfällt.
- **Livestream:** Fliehen streamende Influencer, gibt es Ruhm, aber die nächste Welle bringt mehr Schaulustige.
- **Sprachassistent:** flüstert Namen, spielt ein altes Kinderlied, antwortet auf Fragen, die niemand gestellt hat.
- **Saugroboter:** fahrende Falle, die stolpern lässt oder Besucher in einen anderen Raum lockt.
- **Fernseher:** Rauschen, ein Film startet von selbst, im schwarzen Bildschirm spiegelt sich eine Gestalt.
- **Türkamera:** Es klingelt, niemand ist da, aber die Kamera zeigt jemanden hinter dir.
- **Thermostat:** Der Raum wird eiskalt, der Atem wird sichtbar.
- **Bewegungsmelder:** Das Licht geht aus, wenn jemand mitten im Flur steht.
- **Lieferdienst:** Bestellungen, die niemand aufgegeben hat. Boten laufen anderen in den Weg.
- **Smartwatch:** Steigt der Puls über 150, rennt der Besucher von selbst.

---

## 3. Eine Mission

Eine Mission dauert etwa 8 bis 15 Minuten: Vorbereitung und 8 bis 15 Wellen in einer Nacht.

1. **Besucherliste lesen.** Wer kommt, mit bekannten Ängsten. Neue Typen zeigen nur ein Gerücht, der Rest ist „???“ und wird im Spiel entdeckt.
2. **Deck wählen.** Herz, fünf Spukwesen, Kartenstapel (Abschnitt 5).
3. **Dämmerung.** Mit dem Startvorrat an Schauder Spukstücke auf freie Plätze stellen und Fallen auf den Laufweg legen. Ohne Zeitdruck.
4. **Nacht.** Die Nacht läuft Stunde für Stunde bis zum Morgengrauen (im Code „Wellen“). In jeder Stunde klopfen ein oder mehrere **Besuche**: glaubwürdige Gruppen mit Anlass (siehe Abschnitt 4). Besucher kommen durch Haustür, Kellerfenster oder Balkon und laufen zum Herz. Jeder Schrecken senkt ihren Mut. Wer flieht, lässt Schauder fallen.
5. **Zwischen den Wellen.** Eine Spukkarte ziehen, ausbauen, Riegel versetzen, nächste Welle ansehen.
6. **Morgengrauen.** Auswertung mit bis zu drei Sternen und Belohnungen.

### Wichtigste Werte

| Wert | Bedeutung | Startwert im Prototyp |
|---|---|---|
| Mut | Wie mutig ein Besucher noch ist. Bei 0 flieht er. **Kein Balken:** Die Figur zeigt ihre Angst selbst (Abschnitt 4, „Sichtbare Angst“), genaue Zahl nur per Halten oder Zeigen | 20 bis 400 je nach Typ |
| Schauder | Währung für Spukwesen und Ausbau, aus fliehenden Besuchern | 150 |
| Spukenergie | Füllt sich durch Schauerketten, bezahlt Spukkarten | 0, höchstens 100 |
| Hausfrieden | Leben des Hauses. Im Spiel als **Spiegel der Gräfin** (Herrenhaus): Jeder Besucher, der ihn erreicht, schlägt 1 bis 5 Risse hinein, bei 0 zerspringt er. Keine Zahl im HUD | 20 |

### Hausregeln

- **Türen bestimmen den Weg:** Jede Innentür lässt sich vor dem Klopfen und zwischen den Stunden per Tippen öffnen oder schließen. Die Besucher nehmen immer den kürzesten Weg durch offene Türen zum Spiegel; der Teppich zeigt ihn sofort an, eine Meldung nennt die neue Länge. Ein Weg zum Spiegel muss immer offen bleiben: Sonst rüttelt die Tür, leuchtet rot und eine Meldung erklärt warum. Nachts bleiben die Türen, wie sie sind. So lenkt man Besucher durch die eigenen Spukräume (Logik: `src/game/navigation.ts`).
- **Grundriss wie ein echtes Haus:** Herrenhaus mit Eingangshalle (Haustür, Treppe ins Obergeschoss), Flur, Salon, Bibliothek, Speisesaal neben der Küche und Ahnengalerie mit dem Spiegel. Mehrere Wege führen zum Ziel. Obergeschoss und Keller kommen später als eigene Ebenen.
- **Etagen:** Treppen, Falltüren und Rutschen können Besucher zurückwerfen.
- **Panik in Gruppen:** Wer flieht, kann Mitglieder seiner Gruppe mitreißen.
- **Ruhige Bedienung:** Bauen geht auch in der Pause. Spukstücke zielen bevorzugt auf Besucher, die vor ihrer Art Angst haben. Die Zielwahl lässt sich pro Spukstück umstellen.

---

## 4. Ängste und Spuk

### Sechs Schreckensarten

Jede Art hat Farbe **und** eigene Symbolform (Barrierefreiheit).

| Art | Symbol und Farbe | Gefühl | Typische Rolle |
|---|---|---|---|
| Dunkel | Mond, violett | Licht geht aus, Schatten bewegen sich | Flächenwirkung, verlangsamt, stärkt andere |
| Laut | Schallwellen, gelb | Knarzen, Flüstern, Uhrenschlag | Günstig, große Reichweite, wenig Einzelschaden |
| Ekel | Tropfen, grün | Schleim, Spinnen, Schimmel | Wirkung über Zeit, Pfützen |
| Unheimlich | Auge, blau | Porträts mit Augen, Puppen, Spiegel | Weitschuss auf einzelne Ziele |
| Schock | Blitz, rot | Kronleuchter fällt, Schrank springt auf | Hoher Einzelschaden, lange Nachladezeit |
| Erscheinung | Geist, türkis | Durchscheinende Hausgeister | Bewegliche Einheiten mit Fähigkeit |

### Drei Arten von Spuk

- **Spukstücke:** belebte Möbel, Geräte und Hausteile auf festen Plätzen. Die Türme des Spiels, je mit zwei Ausbauzweigen.
- **Hausgeister:** Erscheinungen, die in einem Raum oder Stockwerk patrouillieren und eine aktive Fähigkeit haben.
- **Spukkarten:** einmalige Ereignisse aus dem Kartenstapel, etwa ein Stromausfall. Sie kosten Spukenergie.

Spukstücke und Hausgeister zusammen heißen **Spukwesen** (deine Einheiten). Die Gegner heißen **Besucher**.

### Wie Besucher reagieren

Jeder Besuchertyp reagiert auf jede Schreckensart auf eine von vier Arten:

- **×2 Angst:** doppelte Wirkung, große farbige Zahl.
- **×1 normal.**
- **×½ abgebrüht:** halbe Wirkung, kleine graue Zahl.
- **♥ Vorliebe (Köder):** immun gegen diese Art, bleibt aber beim ersten Kontakt mit jedem passenden Spukwesen 3 Sekunden fasziniert stehen. Klug platziert hält das den Besucher dort fest, wo andere Arten ihn treffen.

**Schauerkette:** Wird ein Besucher innerhalb von 3 Sekunden von zwei verschiedenen Arten getroffen, entsteht eine Kette. Jede weitere neue Art erhöht den Bonus (×1,5, ×2, ×3), gibt extra Schauder und füllt die Spukenergie. Das ist der einzige Kombi-Bonus im Spiel.

**Gewöhnung:** Trifft dieselbe Art denselben Besucher mehrmals, wirkt sie jedes Mal 15 % schwächer, höchstens −45 %. Ein Symbol über dem Kopf zeigt das an. Nach 6 Sekunden ohne Treffer dieser Art ist die Gewöhnung weg.

**Entdecken:** Ängste neuer Typen trägt das Spiel ins Bestiarium ein, sobald man sie beobachtet hat.

### Sichtbare Angst statt Lebensbalken

Über den Besuchern steht kein Balken. Die Figur zeigt selbst, wie viel Angst sie hat. Logik in `src/game/fear.ts`, Darstellung in `src/render/manorView.ts`.

| Stufe | Ab verlorenem Mut | Körpersprache | Blase neben dem Kopf |
|---|---|---|---|
| Gelassen | 0 % | normaler Gang | keine |
| Nervös | 20 % | sieht sich alle 1,5 bis 3 s über die Schulter um, hastigere Schritte, leicht geduckt | gelbes **?** |
| Zittert | 60 % | bebt, duckt sich, wird blass, sieht sich öfter um | blaue **Schweißtropfen** |
| Flieht | 100 % | Schreck-Sprung, rennt zurück | rotes **!** |

- **Herzschlag:** Die Blase pocht im Puls des Besuchers (ba-dum). Er steigt mit der Angst von 70 auf 170, auf der Flucht 190.
- **Genaue Werte nur auf Nachfrage:** Figur auf dem Handy gedrückt halten oder mit der Maus darauf zeigen: Name, Zustand, Mut x von y, Puls.
- **Barrierefreiheit:** Jede Stufe hat eigene Form (?, Tropfen, !) und Farbe. Bei reduzierter Bewegung kein Zittern und kein Pochen.
- Das Schild mit den Ängsten (×2) und Vorlieben (♥) bleibt über dem Kopf.
- **Später:** Gesichter als Wechselteile (neutral, erschrocken, panisch, verzückt, Abschnitt 8) und eigene Posen ersetzen das Spiegeln und Beben.

### Räume und passender Spuk

Jeder Raum hat einen festen **Raumtyp** mit eigener Einrichtung, Tapete, Bodenart und Lichtfarbe. Daten: `src/game/data/rooms.json`, Logik `src/game/rooms.ts`, Grafik `src/render/roomView.ts`.

**Jede Nacht sieht anders aus.** Pro Nacht wird zufällig gewählt, welche Möbel wo stehen, welche Tapete klebt und wie verfallen ein Raum ist. Verfall zeigt sich als Wasserflecken, abgelöste Tapete, schiefe Bilder, Spinnweben, verwelkte Pflanzen, zerbrochenes Geschirr und flackerndes Licht. Möbel haben keine Spielwirkung und stehen nie auf einem möglichen Laufweg (egal welche Türen offen sind), vor einer Tür oder auf einem Bauplatz. Mit `?haus=123` erscheint immer dieselbe Einrichtung (für Vergleiche und Fehlerberichte).

| Raumtyp | Boden | Licht | Typische Möbel | Passender Spuk |
|---|---|---|---|---|
| Eingangshalle | Schachbrett | warmes Bernstein | Standuhr, Garderobe, Konsole, Bank, Palme | Dienstbotenklingeln, Ahnenporträt, Kronleuchter, Ritterrüstung |
| Salon | Parkett | rötlich | Kamin, Sofa, Sessel, Lampentisch | Hausorgel, Erlöschende Kerzen, Kronleuchter |
| Bibliothek | Dielen | Lesegold | Bücherregale, Sessel, Schreibtisch, Globus, Bücherstapel | Erlöschende Kerzen, Ahnenporträt |
| Küche | Fliesen | blassgelb | Herd, Tellerbord, Tisch, Stühle, Fässer | Dienstbotenklingeln, Erlöschende Kerzen, **Fliegendes Geschirr** |
| Ahnengalerie | Parkett | kaltes Blau | Büsten, Vasen, viele Bilder | Ahnenporträt, Ritterrüstung |

**Regel:** Ein Spukwesen im passenden Raum wirkt **×1,25**, in einem fremden Raum **×0,65**. Man darf überall bauen, aber die Bauleiste nennt den Raum, zeigt passende Spukwesen zuerst und markiert sie mit Haus-Symbol („passt, +25 %“), fremde gestrichelt („fremd, −35 %“). Im Haus ist das Symbol eines fremd stehenden Spukwesens blasser.

**Balance (Simulation, `tests/balance.test.ts`):** Mit nur drei Spukwesen hält der Spiegel 17 von 20, wenn man auf die Räume achtet, und 2 von 20, wenn nicht. Ohne Raumregel waren es 11. Wer alles ausbaut, gewinnt die erste Nacht wie bisher.

**Geplant:**
- Weitere Raumtypen für die nächsten Häuser: Kinderzimmer (Spielzeug, das sich bewegt), Bad (Dame im Spiegel), Keller (Heizkessel, Ketten), Wohnküche und Flur im Smart Home.
- **Selbst gestalten:** Freigeschaltete Tapeten, Böden und Möbel zwischen den Missionen selbst wählen (Meta-Progression, Abschnitt 6). Die zufällige Einrichtung bleibt der Standard.
- Spukwesen „bewohnen“ ein Möbelstück im Raum (die Standuhr schlägt, das Geschirr im Tellerbord fliegt), statt als eigenes Objekt dazuzukommen.

### Besuche und Anlässe

Besucher kommen nicht als Kolonne gleicher Figuren, sondern als glaubwürdige Gruppen mit einem Anlass. So entsteht eine kleine Geschichte pro Nacht, und die Gruppen bringen eigene Regeln mit. Daten: `src/game/data/occasions.json`, Nacht 1 in `herrenhaus-1.mission.json`.

| Anlass | Wer kommt | Gruppenregel |
|---|---|---|
| Mutprobe | 3 bis 7 Kinder aus der Nachbarschaft | Panik steckt stark an (−35 % Mut für alle in der Nähe) |
| Hausbesichtigung | Maklerin führt ein oder zwei Paare herum (nur früh am Abend) | Flieht die Maklerin, laufen die Kaufinteressenten ratlos und 45 % langsamer |
| Reparaturauftrag | ein Handwerker allein | keine |
| Notdienst | ein bis zwei Handwerker, mitten in der Nacht (Rohrbruch) | Panik steckt schwach an |
| Bautrupp | mehrere Handwerker vor der Renovierung | Panik steckt schwach an |
| Geisterjagd-Livestream | eine bis drei Influencerinnen | Panik steckt mittel an |

Regeln für alle Gruppen: Sie kommen dicht hintereinander durch die Tür, gehen im Schritt des Langsamsten und nebeneinander versetzt. Panik wirkt nur auf Mitglieder im Umkreis von 4 Feldern und kann weitere mitreißen. Die Uhrzeit jeder Stunde passt zum Anlass (keine Besichtigung um Mitternacht).

### Besuchertypen (erster Satz)

Die Tabelle stammt aus der ersten Konzeptrunde und wird für das moderne Setting erweitert (siehe unten).

| Besucher | Dunkel | Laut | Ekel | Unheimlich | Schock | Erscheinung | Besonderheit |
|---|---|---|---|---|---|---|---|
| Kinder auf Mutprobe | ×2 | ×1 | ×1 | ×2 | ♥ | ×1 | Sehr schnell, wenig Mut. Bei Schocks bleiben sie lachend stehen |
| Pfadfindergruppe | ×2 | ×2 | ×½ | ×1 | ×1 | ×1 | Kommen zu fünft. Flieht eine Person, sinkt der Mut aller |
| Influencerin | ×1 | ×½ | ×2 | ×1 | ×1 | ♥ | Bleibt stehen und filmt Erscheinungen |
| Maklerin mit Kaufinteressenten | ×1 | ×½ | ×2 | ×2 | ×1 | ×½ | Flieht sie, laufen die Interessenten ratlos und langsamer weiter |
| Handwerker | ×½ | ×½ | ×1 | ×1 | ×2 | ×1 | Taschenlampe hebt Dunkelheit auf, repariert Fallen |
| Professor Skeptisch | ×½ | ×½ | ×½ | ×1 | ×1 | ×2 | Die ersten drei Schrecken prallen ab, außer Erscheinungen |
| Oma Gertrud mit Dackel | ×1 | ×1 | ×1 | ♥ | ×2 | ×1 | Der Dackel bellt versteckte Fallen auf |
| Spukprüfer vom Bauamt (Boss) | ×1 | ×1 | ×1 | ×1 | ×1 | ×½ | Versiegelt angekündigt ein Spukstück für 10 s, ein Schock bricht das ab |

**Schon im Spiel:** Kaufinteressenten (junges Paar, Angst vor Dunkelheit und Schocks), begleiten die Maklerin.

**Neu für das heutige Setting:** Paketbote, Hausverwaltung, Smart-Home-Techniker, Jugendclique, Hochzeitsgesellschaft, junge Familie, Babysitterin, Erbschaftsverwalter, Geisterjäger mit Kamera. Ihre Werte entstehen im Graubox-Prototyp.

---

## 5. Das Deck: das Hausbuch

Das Deck heißt im Spiel **Hausbuch**, die Chronik des Hauses.

| Teil | Größe | Funktion |
|---|---|---|
| Herz | 1 | Dein Held: passive Stärke, Lieblingsart und aktive Fähigkeit mit Abklingzeit |
| Spukwesen | 5 Plätze (später 6) | Immer verfügbar, kosten Schauder |
| Spukkarten | 10 Karten, höchstens 2 gleiche | Bis zu 3 auf der Hand, nach jeder Welle 1 ziehen, kosten Spukenergie |

**Regeln, die Entscheidungen erzwingen:**

- Karten der Lieblingsart des Herzens kosten 20 % weniger.
- Jede Besucherliste enthält mindestens einen Typ mit Vorliebe.
- Wer nur eine Art spielt, bekommt kaum Schauerketten und damit kaum Spukenergie.
- Bis zu sechs gespeicherte Hausbücher mit eigenem Namen.

**Beispiel-Spukkarten:** Stromausfall (alle Räume 8 s dunkel), Türenknallen (ein Stockwerk 2 s starr), Rattenparade, Das Porträt zwinkert (−30 % Mut), Treppe wird Rutsche, Der Flur wird länger, Extrariegel, Kalter Hauch (alle 5 s 40 % langsamer). Für das Smart Home kommen Geräte-Karten dazu, etwa „Alle Lampen flackern“ oder „Der Sprachassistent singt“.

Ob Karten gezogen oder fest gewählt werden, testen wir im Prototyp (offene Frage 8).

---

## 6. Meta-Progression

Zwischen den Missionen bist du in deinem **Herrenhaus Wispelstein**, deiner Heimat. Jedes befreite Viertel schickt einen Geist dorthin, und du baust das Herrenhaus Raum für Raum aus.

**Zwei Währungen:** Gerümpel (aus jeder Mission, für Räume und Spezialisierungen) und Legenden bzw. Sterne (bis zu 3 pro Mission und Spukstufe, öffnen Viertel, Herausforderungen und Spukstufen).

1. **Herrenhaus ausbauen:** Jeder Raum schaltet vor allem neue Möglichkeiten frei, etwa eine Familie von Spukwesen, das Bestiarium oder den 6. Platz im Hausbuch. Wertebonis sind klein und gedeckelt.
2. **Herzen sammeln:** Jedes gerettete Haus schenkt sein Herz. Herzen sind Helden mit eigener Spielweise (Spiegel der Gräfin, Alter Brunnen usw.). Die Geister der befreiten Häuser ziehen als Verbündete der Gräfin ins Herrenhaus.
3. **Meisterschaften:** Jedes Spukwesen hat drei kleine Aufgaben. Sie schalten zwei alternative Spezialisierungen und eine Kosmetik frei.
4. **Neue Spukwesen anwerben:** Nicht im Shop, sondern für Taten, etwa „Gewinne eine Nacht nur mit Laut“.
5. **Bestiarium:** Eine Seite pro Besuchertyp mit Ängsten, Vorlieben und Notizen.

**Wiederspielen:** Spukstufen (bis zu fünf zusätzliche Regeln pro Mission), Sterne mit Sonderbedingungen, Herausforderungen mit geänderten Regeln, Endlose Nacht mit Bestenliste, auf dem Handy eine tägliche Spuknacht für alle mit gleichem Deck.

**Keine Bezahlschranken für Stärke.** Falls es je Monetarisierung gibt, dann nur Kosmetik.

---

## 7. Kampagne und Umfang

Die Kampagne spielt auf einer Stadtkarte von Nebelfurt. Jedes Viertel hat 6 bis 8 Missionen in seinem Haustyp und führt einen neuen Geist, neue Besucher, eine eigene Regel und ein neues Herz ein.

**Release 1: Herrenhaus und Smart Home**, etwa 14 Missionen plus Endlose Nacht und Tagesspuk. Das Herrenhaus erklärt die Grundlagen, das Smart Home bringt Vernetzung und Kettenspuk. Alt gegen neu ist der stärkste Kontrast für den Start. Favorit für das dritte Haus ist das Studentenwohnheim. Altbau, Loft und Plattenbau folgen als Updates oder in der Steam-Version.

**Missionsarten:** Verteidigung (Standard), Besichtigungstermin (nur wer die Maklerin verjagt, beendet die Welle), Räumung (Besucher sind schon im Haus), Bossnacht (Spukprüfer mit Gefolge), Endlose Nacht.

---

## 8. Grafik, Animation und Assets

### Stil

- **Sehr nah an Darkest Dungeon**, aber mit eigenen Figuren: comichaft, dicke Tuschekonturen, flächige harte Schatten, überzeichnete Proportionen, entsättigte Farben mit Rot als Akzent.
- **Grundregel: Hintergrund düster, Figuren klar.** Kein Nebel über der Spielfläche. Figuren bekommen Eigenhelligkeit, einen dunklen Saum und ein schmales kaltes Randlicht.
- **Ansicht isometrisch** mit orthografischer Kamera und aufgeschnittenen Wänden. Haus und Möbel sind 3D-Modelle mit Toon-Schattierung und Konturen, Figuren sind 2D-Bilder.
- **Farbkorrektur im Code:** wenige Helligkeitsstufen, Tuschekonturen aus Kanten, alles außer Rot entsättigt, Vignette, Korn. Sie arbeitet in Gamma-Helligkeit, sonst entsteht ein grauer Schleier.

### Animation

- **Stufe 1 (jetzt):** Jede Figur ist ein Bild auf einem feinen Gitter. Knochen für Hüfte, Hals und Beine verformen es weich (Atmen, Gehen, Kopf, Erschrecken). Eigenes System in Three.js statt kostenpflichtiger Software.
- **Stufe 2 (mit lokal erzeugten Assets):** Figuren aus Einzelteilen (Kopf, Haare, Hals, Oberkörper, Becken, Arme, Beine, Zubehör), 10–15 % Überlappung an Gelenken, Gesichter als Wechselteile (neutral, erschrocken, panisch, verzückt), etwa 1024 px hoch.
- **Zwei Ansichten pro Figur:** schräg vorn und schräg hinten, je etwa 30° von oben. Gespiegelt ergibt das vier Laufrichtungen.

### Bedienoberfläche

Die Oberfläche gehört zur Fiktion, statt wie ein Werkzeug über dem Spiel zu liegen: Messingrahmen, dunkles Holz, Zierlinien, Überschriften in Fraktur-ähnlicher Kapitälchenschrift.

- **Spiegel der Gräfin** oben links statt Lebenspunkten. Risse statt Zahl; derselbe Spiegel hängt im Haus am Ende des Laufwegs und bekommt dieselben Risse.
- **Die Nacht** oben in der Mitte: Uhrzeit, Mond auf einer Bahn mit einer Raute pro Stunde, Morgengrauen als Ziel.
- **Tür öffnen** statt „Welle starten“, darüber die Ankündigung „Um 21:00 klopft es“ mit Figuren und Anlass.
- **Gästebuch** statt Besucherliste: Ablauf der Nacht mit Anlässen und die Angst-Tabelle.
- Jedes Haus bekommt sein eigenes Herz-Objekt (Smart Home z. B. der Smart-Hub). Das Herrenhaus beginnt mit dem Spiegel.

### First-Person-Modus (Muss-Feature fürs fertige Spiel)

Man kann jederzeit in einen Besucher schlüpfen und das Haus mit seinen Augen sehen, wie bei klassischen Freizeitpark-Spielen. Ziel: den eigenen Grusel miterleben, Schrecken aus nächster Nähe sehen, Lust auf „noch eine Nacht“.

- **Bedienung (geplant):** Besucher antippen, Knopf „Durch seine Augen“. Bauen ist in dieser Ansicht gesperrt, Spielzeit läuft weiter. Flieht der Besucher, rennt die Kamera mit ihm hinaus und kehrt dann zur Iso-Ansicht zurück.
- **Grafikbedarf:** Räume müssen aus Augenhöhe glaubwürdig aussehen (Decken, Rückseiten von Möbeln, Türrahmen), Spukstücke brauchen Nahansichten und Animationen von vorn. Figuren als 2D-Bilder funktionieren weiter, weil sie sich zur Kamera drehen.
- **Ton:** Raumklang aus Sicht des Besuchers (Schritte, Herzschlag, Flüstern von links/rechts).
- **Technik schon vorbereitet:** Alle Teile arbeiten über die Schnittstelle `ViewCamera` (`src/engine/viewCamera.ts`). Die Iso-Kamera ist eine Umsetzung, `VisitorCamera` eine zweite mit perspektivischer Kamera auf Augenhöhe, die dem Besucher weich folgt. Beim Entwickeln lässt sie sich mit `?blick=besucher` ausprobieren. Die Figur, in der die Kamera steckt, wird ausgeblendet.
- **Umfang:** nach dem zweiten Haus, vor der Steam-Version.

### Asset-Pipeline

| Phase | Werkzeug | Kosten | Qualität |
|---|---|---|---|
| Jetzt (unterwegs) | Pollinations (Modell sana) + rembg-Freistellung + Komposition in Three.js | kostenlos | ausreichend für Proben, Stil schwankt, ~970 px, Wasserzeichen |
| Seit 2026-12-10 (zuhause) | SDXL lokal: ComfyUI mit DreamShaper XL Turbo auf Toms RTX 2080 (8 GB), rembg/BiRefNet zum Freistellen, Skript in `werkzeuge/ki-assets/lokal/`. Später ein eigener Stil-LoRA aus 20–30 ausgewählten Bildern | kostenlos | deutlich besser und einheitlich |

**Regeln für Assets:** Figuren einzeln, ganz, auf weißem Hintergrund (Geister auf schwarzem), Blick nach rechts, eher helle Kleidung oder Rotakzente. Jeder Prompt nutzt den gemeinsamen Stilteil und nennt keine anderen Spiele oder Künstler. Gute Seeds werden dokumentiert. Werkzeuge und Prompts: `werkzeuge/ki-assets/` und `docs/kunst/ki-assets.md`.

**Recht:** Steam verlangt die Angabe von KI-erzeugten Inhalten, die Spieler sehen. Das planen wir von Anfang an ein und dokumentieren die Herkunft jedes Assets.

**Grafikbedarf je Viertel:** ein Set aus Wänden, Böden und Möbeln, ein Geist aus der Bauzeit, vier bis fünf neue Besucherfiguren, die Spukstücke des Hauses.

---

## 9. Technik

- **TypeScript + Three.js, gebaut mit Vite.** Läuft direkt im Browser mit WebGL 2 oder WebGPU, kleine Downloads, 3D ist eingebaut. Alles ist Code und Textdateien, das passt dazu, dass Claude fast alles baut.
- **Spiellogik getrennt von der Grafik.** Wellen, Mut, Ängste und Karten sind reines TypeScript, automatisch getestet und ohne Bildschirm simulierbar (etwa eine Mission 1.000 Mal fürs Balancing).
- **Daten statt Code.** Spukwesen, Besucher und Wellen stehen in Datendateien (JSON). Balancing ändert nur Zahlen.
- **Mehrsprachig von Anfang an.** Alle Texte in Sprachdateien, zu Beginn Deutsch und Englisch.
- **Bedienung auf dem Handy:** UI ab 360 Punkten Breite, auf dem PC skaliert. Der Iso-Prototyp läuft im Hoch- und Querformat.
- **Analytics:** ein einfaches Ereignis pro Welle (verloren, Hausfrieden, gewähltes Deck) für das Balancing.
- **Veröffentlichung:** zuerst als Web-App, Beta über itch.io, später Steam mit Electron, App-Stores mit Capacitor.
- **Leistungsziel:** 60 Bilder pro Sekunde auf einem drei Jahre alten Mittelklasse-Handy, Ladezeit unter 5 Sekunden.

### Repository

`MrOctoGram/BooBastion`

- `docs/` – dieses Dokument und Kunst-Notizen
- `prototyp/iso-haus/` – aktuelle Stilprobe (isometrisch, modern)
- `prototyp/stilprobe-gothic/` – ältere Seitenansicht (Archiv)
- `werkzeuge/ki-assets/` – Skripte zum Erzeugen und Freistellen von Bildern

---

## 10. Entwicklungsplan

### Arbeitsweise

Claude baut fast alles: Code, einfache Grafik, Balancing-Tabellen. Tom entscheidet, testet laufend mit einem kleinen Bekanntenkreis und gibt nach jeder Version Rückmeldung. Es gibt keinen Papier-Prototyp. Die Zeitangaben gehen von zwei bis drei Arbeitssitzungen pro Woche aus.

**Sieben Regeln:**

1. Design-Säulen als Filter für jede neue Idee.
2. Alles Wichtige steht im Repository: dieses Dokument, Entscheidungslog und Arbeitsregeln (CLAUDE.md).
3. Kleine Schritte: jede Funktion als eigener Pull Request mit Web-Vorschau.
4. Automatische Tests für die Spiellogik.
5. Zahlen in Tabellen, nicht im Code.
6. Jede Phase endet mit einem Gate, also messbaren Prüfungen.
7. Umfang aktiv kürzen: Was nicht fertig wird, rutscht in ein Update.

### Phasen

| Phase | Dauer (Richtwert) | Ergebnis | Gate: weiter, wenn … | Stand |
|---|---|---|---|---|
| 0 Start | wenige Tage | Name, Repo, Technik, Stil, Setting | alles entschieden | **erledigt** |
| 1 Fundament | etwa 1 Woche | TypeScript, Vite, Three.js, Logik getrennt von Grafik, Tests, Web-Vorschau, Sprachdateien, Leistungstest mit 100 Besuchern | 60 fps auf Mittelklasse-Handy, Ladezeit unter 5 s | als Nächstes |
| 2 Graubox | 2–4 Wochen | Herrenhaus in einfachen Formen, 4 Schreckensarten, 4 Besucher, 6 Spukwesen, Wellen, Mut, Schauerketten | Testkreis versteht ohne Erklärung, wer wovor Angst hat | |
| 3 Deck-Prototyp | 3–4 Wochen | Hausbuch mit Spukkarten und Spukenergie, Herz, 3 Missionen, Ergebnisbildschirm | „Spaß“ im Schnitt mindestens 4 von 5, freiwillige zweite Runde | |
| 4 Vertical Slice | 4–8 Wochen | eine Mission im finalen Stil mit Ton, UI, Tutorial, erstes Gerüst des Herrenhauses als Heimat | Stil kommt an, Tutorial klappt ohne Hilfe, Inhaltsliste steht | |
| 5 Produktion | 2–4 Monate | Herrenhaus und Smart Home, etwa 14 Missionen, alle Systeme | alles spielbar von Anfang bis Ende | |
| 6 Beta | etwa 1 Monat | größerer Testkreis, Fehlerbehebung, Barrierefreiheit | keine schweren Fehler, über 80 % schaffen Mission 1 | |
| 7 Release | laufend | Browser-Release, später Steam | Plan für Updates steht | |

**Gesamtdauer bis zum Browser-Release:** etwa 6 bis 10 Monate. Nach den Phasen 0 bis 3 (etwa 1,5 bis 2,5 Monate) wissen wir, ob die Idee trägt.

### Playtests

Getestet wird laufend mit Toms Bekanntenkreis über die Web-Vorschau. Nach jeder Runde gibt es fünf feste Fragen: Was war das Ziel? Welche Besucher hatten Angst wovor? Was hat genervt? Was war der beste Moment? Würdest du noch eine Runde spielen (1 bis 5)?

### Größte Risiken

| Risiko | Gegenmittel |
|---|---|
| Planen nach Ängsten macht keinen Spaß | Graubox und Deck-Prototyp prüfen genau das, bevor Grafik entsteht |
| Umfang wächst | Release 1 nur zwei Häuser, Streichliste, Gates |
| KI-Grafik sieht uneinheitlich aus | lokaler Stil-LoRA, feste Stilregeln, Nachbearbeitung im Code |
| Isometrie mit mehreren Etagen wird auf dem Handy unübersichtlich | Etagen einzeln einblenden, früh auf echten Handys testen |
| Leistung auf schwachen Handys | Leistungstest schon im Fundament |

---

## 11. Entscheidungslog

| Datum | Entscheidung |
|---|---|
| 03.12.2026 | Theme: Spukhaus. Der Spieler ist das Haus und verjagt Eindringlinge |
| 03.12.2026 | Revision 1 des Konzepts: Vorliebe wird Köder, Spukenergie für Karten, Begriff „Spukwesen“, Meisterschaften statt Einheiten-Erfahrung, Spukstufen, kleiner Umfang für Release 1 |
| 03.12.2026 | Claude baut fast alles. Kein Papier-Prototyp. Tests laufend im Bekanntenkreis |
| 03.12.2026 | Technik: TypeScript + Three.js |
| 03.12.2026 | Ambiente darf an klassische Spukhaus-Spiele erinnern, Inhalte bleiben eigen |
| 03.12.2026 | Name: **Boo Bastion** (Namensprüfung ohne Konflikt), Repository `MrOctoGram/BooBastion` |
| 03.12.2026 | Grafik aus KI-Assets bei möglichst null Kosten: jetzt Pollinations, später SDXL lokal |
| 03.12.2026 | Ton: düster und glaubwürdig gruselig, kein Blut |
| 03.12.2026 | Stil sehr nah an Darkest Dungeon: comichaft, Figuren klar, kein Nebel, flüssige Animation |
| 03.12.2026 | Ansicht **isometrisch**, Setting **heute** (alte Geister in heutigen Häusern) |
| 03.12.2026 | Stadt mit Vierteln und Haustypen, Geister aus der Bauzeit |
| 03.12.2026 | Release 1: **Herrenhaus + Smart Home**. Studentenwohnheim ist Favorit für Haus 3 |
| 03.12.2026 | Zielgruppe ab etwa 10 Jahren, erst Hobbyprojekt, langfristig Steam |
| 03.12.2026 | Repository bleibt **öffentlich**, weil der kostenlose GitHub-Pages-Link für den Testkreis das braucht |
| 03.12.2026 | Polish-Grundlagen früh anlegen: UX-System, Game Feel, Sound, Einstieg, Barrierefreiheit, Leistungsbudget, Speicherstand. Leitlinien unter `docs/` |
| 03.12.2026 | Mehrsprachig, zu Beginn Deutsch und Englisch |
| 04.12.2026 | Lebenspunkte werden zum **Spiegel der Gräfin**, der Risse bekommt und zerspringt (Tom wählte ihn statt Herz oder Kerzen) |
| 04.12.2026 | Wellen werden zu **Besuchen mit Anlass** über eine Nacht mit Uhrzeit; Gruppen mit Panik-Ansteckung und Anführerin |
| 04.12.2026 | **First-Person-Modus** aus Sicht eines Besuchers ist Muss-Feature fürs fertige Spiel; Kamera-Schnittstelle schon angelegt |
| 04.12.2026 | **Räume mit festem Typ** und zufälliger Einrichtung pro Nacht. Selbst gestalten erst später über Freischaltungen. Speisesaal wird Küche |
| 04.12.2026 | **Spuk passt zum Raum:** ×1,25 im passenden, ×0,65 im fremden Raum (überall baubar). Neues Spukwesen Fliegendes Geschirr für die Küche |
| 04.12.2026 | **Kein Mutbalken mehr:** sichtbare Angst über Körpersprache, Blase und Herzschlag; genaue Werte per Halten oder Zeigen |
| 04.12.2026 | **Die Gräfin ist die Hauptfigur:** Man spielt Gräfin Wispelstein, die ihr Haus verteidigt; ihr Spiegel ist ihr Anker. Neues App-Icon: die Gräfin im gesprungenen Spiegel (Tom wählte es statt Villa oder Gräfin vor der Villa) |
| 04.12.2026 | **Türen gestalten den Weg:** Spielerin öffnet und schließt jede Innentür (nur zwischen den Stunden), ein Weg zum Spiegel bleibt immer offen. **Neuer Grundriss** mit 7 Räumen wie ein echtes Herrenhaus (Halle mit Treppe, Flur, Speisesaal neben Küche) |

---

## 12. Offene Fragen

Keine davon blockiert das Fundament. Zu jeder steht ein Vorschlag.

**Vor der Graubox (Phase 2)**

| # | Frage | Vorschlag |
|---|---|---|
| 1 | Spukkarten ziehen oder alles fest wählen? | Ziehen, im Prototyp beide Varianten testen |
| 2 | Darf man in der Pause bauen? | Ja, das macht das Spiel auf dem Handy zugänglicher |
| 3 | Dürfen Riegel während einer Welle umgelegt werden? | Nur zwischen den Wellen |
| 4 | Wie lang soll eine Mission sein? | 8 bis 12 Minuten |
| 5 | Handy im Hoch- oder Querformat? | Beides unterstützen, Hochformat als Hauptziel prüfen |
| 6 | Wie werden mehrere Etagen isometrisch gezeigt? | Aktive Etage voll, darüberliegende ausgeblendet |

**Vor der Produktion (Phase 4 und 5)**

| # | Frage | Vorschlag |
|---|---|---|
| 7 | Studentenwohnheim als drittes Haus bestätigen und ausarbeiten | nach dem Deck-Prototyp |
| 8 | Name als Marke anmelden? | erst vor dem Release entscheiden |
| 9 | Soll es Geld kosten? | Browser kostenlos, Steam-Version kostenpflichtig mit mehr Inhalt, keine Käufe für Stärke |
| 10 | Wo veröffentlichen? | itch.io für die Beta, später Steam |
| 11 | Wie viel Geschichte? | kurze Texte zwischen Missionen, keine Zwischenszenen |

---

## Anhang: Überholte Ideen

Nur zur Nachvollziehbarkeit. Nichts davon gilt mehr.

- **Arbeitstitel „Hausrecht“** und frühere Namensideen („Not In My House!“, „Nebelfurt“, „Scare Them Out“, „Fearcraft“, „Deck of Dread“, „Spectral Siege“).
- **Seitenansicht als Hausquerschnitt** im Hochformat, wie ein Puppenhaus. Ersetzt durch die isometrische Ansicht.
- **Kleinstadt mit alten Häusern** (Altstadt, Hafen, Villenhügel, Neubaugebiet mit Herzen wie Standuhr, Leuchtturm, Hotel, Puppenmanufaktur). Ersetzt durch heutige Viertel mit Haustypen.
- **Altbau als zweites Haus in Release 1.** Ersetzt durch das Smart Home.
- **„Villa ausbauen“** als Meta. Jetzt ist das Herrenhaus die Heimat.
- **Erste Stilproben** (Comic flach, stilisiert-schaurig, Scherenschnitt), die 2,5D-Probe mit Esszimmer und die Gothic-Seitenansicht mit Nebel. Liegen noch unter `/mnt/project-files/spukhaus/stilproben/` und `prototyp/stilprobe-gothic/`.
- **Tech-Alternativen** Babylon.js, Godot 4, Phaser 4 und Unity wurden geprüft und verworfen.
