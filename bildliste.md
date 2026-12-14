# Bildliste – Alma Pure (Demo-Shop)

Interne Liste: Woher stammt jedes Bild, und unter welchen Bedingungen nutzen wir es?
Aufbau nach Handout „Bilder auf Websites“ (Tag 46), Abschnitt 7.1. Stand: 14.12.2026.

- Die Originale liegen in `bilder-original/` (nicht im Repository).
- Gespeicherte Bild- und Lizenzseiten (PDF) liegen in `bilder-original/nachweise/`.
- Die öffentliche Seite dazu ist `website/bildnachweis.html` (im Fuß jeder Seite verlinkt).

---

## 1. Startseitenbild

| Angabe | Eintrag |
|---|---|
| Datei | `website/bilder/startseite-pflegeflasche-eukalyptus.webp` |
| Seite | Startseite, großes Bild oben (lädt sofort) |
| Quelle | Pexels, Bildseite: https://www.pexels.com/photo/6724309/ |
| Urheber | RDNE Stock project (laut Bildseite) |
| Lizenz | Pexels-Lizenz: https://www.pexels.com/license/ |
| Bedingungen | Namensnennung nicht nötig (wir nennen sie trotzdem). Keine Empfehlung durch abgebildete Personen oder Marken andeuten; nicht unverändert verkaufen; nicht als Teil der Marke nutzen. Keine Personen, keine fremden Marken im Bild. |
| Änderungen | verkleinert von 4307 × 6460 auf 1200 × 1800 Pixel, als WebP gespeichert, Kameradaten entfernt; Ausschnitt wird per CSS je nach Bildschirm gewählt |
| Alternativtext | Zwei Pipettenflaschen und ein Tiegel mit rosafarbener Creme zwischen Eukalyptuszweigen |
| Abgerufen am | 24.11.2026 |
| Hinweis | Echtes Foto, keine Alma-Pure-Produkte. Darum nicht als Produktfoto verwenden, nur als Stimmungsbild. |

---

## 2. Produktbilder (eigene 3D-Renderings, KI-generiert)

Gemeinsame Angaben für alle Produktbilder:

| Angabe | Eintrag |
|---|---|
| Quelle | Eigene Erstellung: Claude (Anthropic) hat in Blender 3D-Szenen gebaut, Blender (Render-Programm Cycles) hat die Bilder berechnet. Keine echten Fotos. |
| Urheber | Alma Pure (Demo) – erstellt mit KI-Unterstützung |
| KI-Anbieter | Anthropic (Claude), über Claude Code |
| Tarif | Claude Team (Organisationskonto der Weiterbildung, DSP Academy) |
| Datum der Erzeugung | 25.11.2026 (Version 3) |
| Bedingungen KI | Nutzungsbedingungen von Anthropic zum Zeitpunkt der Erzeugung – für Konten von Organisationen die Commercial Terms (https://www.anthropic.com/legal/commercial-terms), für private Konten die Consumer Terms (https://www.anthropic.com/legal/consumer-terms). Für unser Team-Konto gelten die Commercial Terms; diese Fassung als PDF in `bilder-original/nachweise/` sichern. |
| Bedingungen Blender | Blender ist freie Software (GPL). Mit Blender erzeugte Bilder fallen nicht unter die GPL und gehören dem Ersteller: https://www.blender.org/about/license/ |
| Vorlage | Stil (heller Marmor, Eukalyptus) orientiert am Pexels-Foto 6724309 (siehe oben); das Foto selbst ist in den Renderings nicht enthalten, Flaschen, Etiketten und Szene sind neu gebaut. |
| Kennzeichnung | Sichtbares Etikett „KI-generiert“ direkt im Bild (Produktkarten und Produktseite) und auf der Seite Bildnachweis, weil die Bilder wie echte Produktfotos wirken. |
| Änderungen | von JPEG (1200 × 1200) in WebP umgewandelt, Format 1 : 1 |
| Abgerufen am | – (selbst erstellt) |

Einzelne Bilder:

| Datei (`website/bilder/produkte/`) | Seite | Alternativtext |
|---|---|---|
| `reinigungsoel.webp` | Produktseite, Produktübersicht, Bestseller auf der Startseite | Sanftes Reinigungsöl, 100 ml, in Glasflasche mit Holzpipette |
| `tagescreme-morgenlicht.webp` | Produktseite, Produktübersicht, Bestseller auf der Startseite | Tagescreme „Morgenlicht“, 50 ml, im Glastiegel mit Holzdeckel |
| `nachtcreme-ruhe.webp` | Produktseite, Produktübersicht | Nachtcreme „Ruhe“, 50 ml, im Glastiegel mit salbeigrünem Deckel |
| `serum-feuchtigkeitsquelle.webp` | Produktseite, Produktübersicht, Bestseller auf der Startseite | Serum „Feuchtigkeitsquelle“, 30 ml, in kleiner Glasflasche mit goldener Pipette |
| `augenpflege-klarblick.webp` | Produktseite, Produktübersicht | Augenpflege „Klarblick“, 15 ml, in cremefarbener Tube mit salbeigrüner Kappe |
| `koerperoel-sanft.webp` | Produktseite, Produktübersicht | Körperöl „Sanft“, 100 ml, in Glasflasche mit Pumpspender |
| `set-basis-routine.webp` | Produktseite, Produktübersicht, Bestseller auf der Startseite | Set „Basis-Routine“: Reinigungsöl, Tagescreme und Nachtcreme mit Set-Karte |

Auf der Produktseite erscheint dasselbe Bild auf dem Handy zusätzlich klein in der Leiste unten,
dort mit leerem Alternativtext (`alt=""`), weil es doppelt ist.

Nicht verwendet: `08-sortiment.jpg` (liegt nur in `bilder-original/produkte/`).

---

## 3. Logo

| Angabe | Eintrag |
|---|---|
| Datei | `website/bilder/alma-pure-symbol.svg` (Vorlage: `images/alma-pure-logo.svg` im Projektordner) |
| Seite | Kopfbereich jeder Seite und Symbol im Browser-Tab |
| Quelle / Urheber | eigenes Logo von Alma Pure (Demo) |
| Lizenz | eigenes Werk |
| Änderungen | keine |
| Alternativtext | leer (`alt=""`), weil daneben der Name „Alma Pure“ als Text steht |
