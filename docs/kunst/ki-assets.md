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
Seit 2026-12-10 lokal erzeugt (DreamShaper XL Turbo, siehe unten). Die Seeds dieser ersten Runde wurden nicht gespeichert; ab jetzt schreibt `generate.py` sie neben jedes Bild.

| Datei | Auftrag in `werkzeuge/ki-assets/lokal/` | Variante | Nachbearbeitung |
| --- | --- | --- | --- |
| `maklerin.webp` | `runde5_figuren.json`, `fig_maklerin` | 2 | freigestellt, auf 760 px Höhe |
| `handwerker.webp` | `runde5_figuren.json`, `fig_handwerker` | 3 | freigestellt, auf 760 px Höhe |
| `influencerin.webp` | `runde5_figuren.json`, `fig_influencerin` | 1 | freigestellt, auf 760 px Höhe |
| `paar.webp` | `fig_mann` + `fig_frau` | 2 + 2 | einzeln erzeugt, nebeneinandergesetzt (Frau 94 % Höhe) |
| `kids.webp` | `fig_junge` + `fig_maedchen` | 1 + 2 | einzeln erzeugt, nebeneinandergesetzt |
| `geist.webp` | `runde2.json`, `graefin_geist` | 1 | freigestellt, auf 760 px Höhe |

Alle sechs Bilder zusammen 321 KB (gzip), innerhalb des Leistungsbudgets (400 KB, je Datei 120 KB).

Tipp aus der Maklerin: „seen slightly from above“ und „exaggerated proportions“ machen die Beine kurz. Besser „eye level view“ und „adult fashion proportions, long legs“. Bei Frauenfiguren immer eine Rocklänge angeben, sonst werden die Bilder schnell zu freizügig für ein Spiel ab 10.

## Grenzen der kostenlosen Online-Erzeugung

- Nur ein schwächeres Modell, rund 970 px, gelegentlich ausgelastet.
- Figuren werden oft halbrealistisch statt gezeichnet; Stil schwankt von Bild zu Bild.
- Hände, Füße und abgeschnittene Beine kommen häufig vor; pro Asset 4 bis 8 Versuche einplanen.

## Lokal auf Toms PC (seit 2026-12-10)

Toms PC hat eine **RTX 2080 mit 8 GB** (nicht 2080 Ti / 11 GB). Eingerichtet und erprobt:

- **ComfyUI** (offizielle portable Fassung) unter `C:\BooBastionAI\ComfyUI_windows_portable`, per HTTP-API angesteuert.
- **Modell:** DreamShaper XL Turbo v2.1 (SDXL), 8 Schritte, CFG 2, Sampler `dpmpp_sde` / `karras`. Rund 35 s pro Bild inklusive Freistellen.
- **Freistellen:** rembg mit BiRefNet (`birefnet-general`) auf der CPU, damit die Grafikkarte frei bleibt.
- **Skript und Auftragslisten:** `werkzeuge/ki-assets/lokal/` (`generate.py`, `runde*.json`, zwei Startdateien). Jedes Bild bekommt eine `.json` daneben mit Seed und Prompt.

Läuft ein Spiel nebenbei, ist der Grafikspeicher voll: dann erst nach dem Spielen erzeugen.

### Was die Prompts gelernt haben

- **Stil zuerst und gewichtet** (`(… :1.3)`), sonst kippt das Modell bei langen Motivbeschreibungen ins Fotorealistische.
- **Gegenstände** bekommen einen eigenen Stiltext ohne „gothic horror / victorian mood“, sonst erscheinen Personen im Sessel oder ganze Zimmer. „game prop“ erzeugt Spielkonsolen.
- **Besucher** bekommen einen eigenen modernen Stiltext („contemporary 2020s everyday people“). Mit „victorian“ im Stil werden alle zu Gothic-Figuren.
- **Geist der Gräfin:** kalte Palette (Weiß, Grau, Eisblau), „red“ im Negativ-Prompt. Durchsichtigkeit und Leuchten im Spiel machen, nicht im Bild.
- **Figuren fürs Animieren:** eine Person pro Bild, `(full body from head to toe, feet fully visible, empty margin around the figure:1.3)`, neutrale Haltung mit Armen leicht vom Körper. Kinder brauchen `(… 8 years old, small child proportions:1.4)`.
- Kein rotes Wachs an Kerzen und Kronleuchtern: sieht nach Blut aus.
- Räume als Ganzes kommen nicht isometrisch heraus: Möbel einzeln erzeugen und im Spiel zusammensetzen.

Ein eigener Stil-LoRA aus 20 bis 30 ausgewählten Bildern bleibt der nächste Schritt für noch einheitlichere Assets.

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
