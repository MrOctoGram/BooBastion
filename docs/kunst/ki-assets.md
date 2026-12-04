# KI-Assets: Stil, Prompts, Herkunft

## Stilrichtung (Stand 2026-12-03)

Düstere Gothic-Illustration nach Toms Referenzbildern: entsättigt (Anthrazit, Grau), Rot als einzige Akzentfarbe, Tusche- und Kupferstich-Linien, Grunge-Texturen. Glaubwürdig gruselig, aber **kein Blut, kein Splatter**.

Im Spiel kommt die Stimmung zur Hälfte aus dem Code: Die Farbkorrektur entsättigt alles außer Rot, dazu Vignette, Korn, Flecken, Nebel und echtes Licht (Kerzen warm, Geister kalt, Taschenlampen als Lichtkegel).

## Regeln für neue Assets

- Figuren und Requisiten einzeln, ganze Figur von Kopf bis Schuhen, auf weißem Hintergrund (Geister auf schwarzem).
- Blickrichtung möglichst nach rechts; gespiegelt wird im Code.
- Lieber hellere Kleidung oder Rotakzente: Schwarze Kleidung verschwindet vor dunklen Wänden (der Code hilft mit einem Randlicht, aber nur begrenzt).
- Prompt immer mit dem gemeinsamen Stilteil, keine Namen anderer Spiele oder Künstler.
- Gute Seeds unten eintragen.

Gemeinsamer Stilteil:

> black ink drawing on white paper, bold etched lines, crosshatch shading, crimson red accents, gothic horror comic illustration, no blood

## Verwendete Bilder (Pollinations, Modell „sana“)

| Asset        | Prompt-Name in `erzeugen.py` | Seed | Nachbearbeitung                                                |
| ------------ | ---------------------------- | ---- | -------------------------------------------------------------- |
| Raum         | `raum4`                      | 42   | Rand und Wasserzeichen abgeschnitten, auf 1600 px hochskaliert |
| Maklerin     | `maklerin4`                  | 44   | links 17 % abgeschnitten, freigestellt                         |
| Geisterjäger | `jaeger4`                    | 42   | unten 7 % abgeschnitten, freigestellt                          |
| Geist        | `geist3`                     | 34   | freigestellt, aufgehellt, Saum 30 %                            |
| Kandelaber   | `kandelaber4`                | 41   | freigestellt, Signatur unten abgeschnitten                     |
| Porträt      | `portraet2`                  | 21   | ovale Maske mit Rahmen                                         |

## Figuren der Graubox (`public/assets/figuren/`)

| Asset | Prompt-Name in `erzeugen.py` | Seed | Nachbearbeitung |
| --- | --- | --- | --- |
| Maklerin (neu, längere Beine) | `makl7` | 24 | `freistellen.py --hell` |
| Kinder auf Mutprobe | `kids7` | 23 | `freistellen.py --hell` |
| Kaufinteressenten (Paar) | `paar` | 93 | `freistellen.py --hell`, Sockel unten abgeschnitten |
| Handwerker, Influencerin, Geist | aus `prototyp/iso-haus/assets/` | | unverändert übernommen |

Tipp aus der Maklerin: „seen slightly from above“ und „exaggerated proportions“ machen die Beine kurz. Besser „eye level view“ und „adult fashion proportions, long legs“. Bei Frauenfiguren immer eine Rocklänge angeben, sonst werden die Bilder schnell zu freizügig für ein Spiel ab 10.

## Grenzen der kostenlosen Online-Erzeugung

- Nur ein schwächeres Modell, rund 970 px, gelegentlich ausgelastet.
- Figuren werden oft halbrealistisch statt gezeichnet; Stil schwankt von Bild zu Bild.
- Hände, Füße und abgeschnittene Beine kommen häufig vor; pro Asset 4 bis 8 Versuche einplanen.

## Nächster Schritt: lokal auf Toms PC (RTX 2080 Ti, 11 GB)

Kostenlos und deutlich besser: ComfyUI oder Forge mit SDXL (läuft flüssig mit 11 GB), dazu ein eigener Stil-LoRA aus 20 bis 30 ausgewählten Bildern, damit alle Assets gleich aussehen. Flux geht auf der Karte nur in verkleinerten Fassungen und langsam.

## Lesbarkeit: Hintergrund düster, Figuren klar

- Kein Nebel über der Spielfläche.
- Raum wird im Spiel abgedunkelt; Figuren bekommen Eigenhelligkeit, einen dunklen Saum und ein schmales kaltes Randlicht (`index.html`, Abschnitt „Randlicht“ / „dunkler Saum“).
- Farbkorrektur arbeitet in Bildschirmhelligkeit (Gamma), sonst entsteht ein grauer Schleier.

## Animation (Spine-Stil)

Stufe 1 (jetzt): Bild auf feinem Gitter, Knochen für Hüfte, Hals und Beine verformen es weich (`RIG` in `index.html`). Je Figur stehen Hüfthöhe, Halshöhe und Beinmitte in `rigs`.

Stufe 2 (mit lokal erzeugten SDXL-Assets): Figuren aus Einzelteilen. Vorgabe dafür steht im Entwicklungsplan unter Grafikstil → „Asset-Vorgabe für Figuren aus Einzelteilen“: Grundpose Dreiviertel nach rechts, Teile Kopf/Haare/Hals/Oberkörper/Becken/Arme/Beine/Zubehör, 10–15 % Überlappung an Gelenken, Gesichter als Wechselteile (neutral, erschrocken, panisch, verzückt), ca. 1024 px hoch.

## Comic-Richtung (Stand 2026-12-03, 20:20)

Tom will es deutlich comichafter, Darkest Dungeon trifft es gut. Stilteil für Prompts:

> thick black ink outlines, flat cel shading with hard black shadow shapes, exaggerated cartoon proportions, muted desaturated colors with crimson red accents, gothic graphic novel comic style, hand drawn, no blood

Im Code verstärkt die Farbkorrektur den Look: Helligkeit in wenige Stufen (flächige Schatten) und Tuschekonturen aus Kanten.

## Ansicht

Vergleich Querschnitt vs. isometrisch: `ansicht-vergleich.jpg`. Empfehlung: Querschnitt (Seitenansicht).

## Entscheidung 2026-12-03 abends: isometrisch, modernes Setting

- Ansicht isometrisch (orthografische Kamera). Haus und Möbel als 3D-Modelle (Toon-Schattierung, Konturen), Figuren als 2D-Bilder auf Skelett-Gitter.
- Figuren brauchen zwei Ansichten (schräg vorn, schräg hinten, je leicht von oben ~30°), gespiegelt = vier Richtungen.
- Setting heute: alte Geister in modernen Häusern, moderne Besucher.
- Iso-Probe nutzt: `makl5` Seed 53, `infl5` Seed 51, `hand5` Seed 51 (Prompts in `erzeugen_jobs_stand.py`), Geist wie oben.
