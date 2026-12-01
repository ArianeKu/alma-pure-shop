# 8. Bilder im Shop (Tag 46)

[← Rechtliches und Texte](07_rechtliches_und_texte.md) · [Übersicht](README.md) · [Weiter: Sichern und veröffentlichen →](09_git_und_github_pages.md)

Grundlage: Handout „Bilder auf Websites“ und Tagesaufgabe „Bilder für deinen Shop“ (Tag 46, Stand 30.11.2026).

## Auftrag

> Bilder in die Website einbauen und optimieren. Jedes Bild hat einen passenden Alternativtext,
> und für jedes ist nachgewiesen, woher es stammt.

## Ausgangslage und Entscheidungen

Der Shop hatte schon Bilder:

- **Startseite:** ein Foto von **RDNE Stock project** auf **Pexels** (Foto 6724309)
- **Produkte:** sieben eigene **3D-Renderings**. Claude hat in Blender Szenen gebaut, Blender hat
  daraus die Bilder berechnet. Sie sehen aus wie Fotos, sind aber KI-generiert.

Entscheidungen:

| Frage | Entscheidung | Warum |
|---|---|---|
| Neue Fotos suchen? | Nein, vorhandene behalten | passen zu den Produkttexten, Herkunft ist bekannt |
| Ordnername? | `website/images` → `website/bilder` | so wie in der Aufgabe |
| KI-Kennzeichnung? | Etikett „KI-generiert“ direkt im Bild | Hinweis nur auf der Nachweis-Seite würde nicht reichen |
| Format? | WebP | 25–34 % kleiner als JPEG bei gleicher Qualität |

## Schritt 1: Rechte prüfen

Fragen nach dem Entscheidungsweg im Handout (Abschnitt 4):

- **Pexels-Foto:** Pexels-Lizenz erlaubt kostenlose Nutzung, auch kommerziell, ohne Namensnennung.
  Nicht erlaubt: eine Empfehlung durch abgebildete Personen oder Marken andeuten, als Teil der Marke nutzen.
  Im Bild: keine Personen, keine fremden Marken. **→ nutzbar.**
- **Renderings:** eigene Werke. Bedingungen des KI-Anbieters (Anthropic) festhalten.
  Blender-Bilder gehören dem Ersteller (Blender-Lizenz gilt nicht für die Bilder). **→ nutzbar, aber kennzeichnen.**

**Merke:** Eine Quellenangabe ersetzt keine Erlaubnis. Nie Bilder von Google-Suche, fremden Shops
oder Social Media nehmen. Nie Creative-Commons-Lizenzen mit „NC“ (nicht kommerziell).

## Schritt 2: Originale sichern

```
bilder-original/              ← nicht bei Git/GitHub (steht in .gitignore)
├── pexels-rdne-6724309.jpg   Pexels-Original, 4307 × 6460 Pixel, 908 KB, mit Kameradaten
├── hero.jpg                  alte Startseiten-Version
├── produkte/01-…08-*.jpg     alte Produktbilder
└── nachweise/                PDFs der Bild- und Lizenzseiten
```

Vorher lag das Pexels-Original im Ordner `website/` und wurde mit veröffentlicht – samt Kameradaten.
Jetzt nicht mehr.

Eintrag in `.gitignore`:

```
bilder-original/
```

## Schritt 3: Fertige Bilder erzeugen

Regeln aus dem Handout (Abschnitt 5):

- **Format:** Fotos als WebP, Logos als SVG
- **Pixelmaß:** etwa **doppelte Anzeigebreite** (scharf auch auf hochauflösenden Bildschirmen)
  → Produkte 1200 × 1200 (Format 1 : 1), Startseite 1200 × 1800
- **Dateigröße:** höchstens 300 KB
- **Dateiname:** kurz, beschreibend, klein, mit Bindestrich, ohne Umlaute
- **Kameradaten (EXIF)** entfernen, damit z. B. kein Standort verraten wird

Werkzeug: **Pillow**, eine bekannte Bild-Bibliothek für Python. Einmalig installieren
(nur für das eigene Benutzerkonto, keine Adminrechte nötig):

```powershell
python -m pip install --user pillow
```

Das Umwandlungs-Skript (lag nur vorübergehend außerhalb des Projekts, hier zum Nachmachen):

```python
import sys
from pathlib import Path
from PIL import Image, ImageOps

projekt = Path(sys.argv[1])
quelle = projekt / "bilder-original"
ziel = projekt / "website" / "bilder"

auftraege = [   # (Original, fertige Datei, Größe in Pixeln)
    ("pexels-rdne-6724309.jpg", "startseite-pflegeflasche-eukalyptus.webp", (1200, 1800)),
    ("produkte/01-reinigungsoel.jpg", "produkte/reinigungsoel.webp", (1200, 1200)),
    # … ebenso für die anderen 6 Produkte
]

for ein, aus, groesse in auftraege:
    bild = Image.open(quelle / ein)
    bild = ImageOps.exif_transpose(bild)                # Drehung aus den Kameradaten übernehmen
    bild = bild.convert("RGB")
    bild = ImageOps.fit(bild, groesse, Image.LANCZOS)   # zuschneiden und verkleinern
    datei = ziel / aus
    datei.parent.mkdir(parents=True, exist_ok=True)
    bild.save(datei, "WEBP", quality=80, method=6)      # ohne exif= → keine Kameradaten
    print(aus, round(datei.stat().st_size / 1024), "KB")
```

Aufruf im Projektordner (Skript als `bilder_umwandeln.py` gespeichert):

```powershell
python bilder_umwandeln.py .
```

**Ergebnis:**

| Datei (`website/bilder/`) | Größe |
|---|---|
| `startseite-pflegeflasche-eukalyptus.webp` | 35 KB (vorher JPEG 92 KB) |
| `produkte/reinigungsoel.webp` | 19 KB |
| `produkte/tagescreme-morgenlicht.webp` | 16 KB |
| `produkte/nachtcreme-ruhe.webp` | 15 KB |
| `produkte/serum-feuchtigkeitsquelle.webp` | 15 KB |
| `produkte/augenpflege-klarblick.webp` | 13 KB |
| `produkte/koerperoel-sanft.webp` | 18 KB |
| `produkte/set-basis-routine.webp` | 22 KB |
| `alma-pure-symbol.svg` (Logo, unverändert) | 8 KB |

Danach alle Pfade von `images/…jpg` auf `bilder/…webp` umgestellt: Logo und Tab-Symbol auf allen Seiten,
Startseitenbild in `index.html`, Produktbilder in `js/produkte.js`.

## Schritt 4: Alternativtexte

Regeln (Handout Abschnitt 6.1):

- **Bedeutung statt Aufzählung:** Was soll das Bild an dieser Stelle zeigen?
- **Knapp, Wichtigstes zuerst** – bei Produkten der Name
- **Ohne „Bild von“** – Vorleseprogramme sagen ohnehin „Bild“
- **Keine Suchwort-Listen** (wirkt wie Spam)
- **Schmuckbilder:** leerer Alt-Text `alt=""`, damit Vorleseprogramme sie überspringen

| Vorher | Nachher |
|---|---|
| „Glasflasche mit Holz-Pipette: Sanftes Reinigungsöl, 100 ml, auf hellem Marmor mit Eukalyptus“ | „Sanftes Reinigungsöl, 100 ml, in Glasflasche mit Holzpipette“ |
| „Aufsicht auf eine Pflegeflasche mit Holzdeckel und einen Cremetiegel …“ | „Zwei Pipettenflaschen und ein Tiegel mit rosafarbener Creme zwischen Eukalyptuszweigen“ |

Beim zweiten Beispiel war der alte Text sogar falsch: Auf dem Foto sind **zwei** Flaschen.
Darum: Alt-Text immer am echten Bild prüfen.

`alt=""` haben: das Logo (daneben steht „Alma Pure“ als Text) und das Mini-Bild in der Handy-Leiste
(dasselbe Bild steht groß darüber).

## Schritt 5: Breite, Höhe und verzögertes Laden

```html
<img src="bilder/startseite-pflegeflasche-eukalyptus.webp"
     alt="Zwei Pipettenflaschen und ein Tiegel mit rosafarbener Creme zwischen Eukalyptuszweigen"
     width="1200" height="1800">
```

- **`width` und `height`:** Der Browser reserviert den Platz, bevor das Bild da ist.
  So **springt die Seite nicht**, wenn das Bild nachlädt.
- **`loading="lazy"`:** Der Browser lädt das Bild erst, wenn man in seine Nähe scrollt. Spart Daten.
  **Aber nur** für Bilder unterhalb des ersten sichtbaren Bereichs!

| Bild | Laden | Warum |
|---|---|---|
| Startseitenbild | sofort | sofort sichtbar, soll ohne Verzögerung da sein |
| Bestseller-Karten (Startseite) | verzögert | stehen weiter unten |
| Produktübersicht: erste 3 Karten | sofort | beim Öffnen sichtbar |
| Produktübersicht: Karten 4–7 | verzögert | erst nach dem Scrollen sichtbar |
| großes Bild auf der Produktseite | sofort | oben, sofort sichtbar |

Umgesetzt in `js/produkte.js`:

```js
function erzeugeKarte(p, sofortLaden) {
  const ladeArt = sofortLaden ? "eager" : "lazy";   // eager = sofort, lazy = verzögert
  …
}

function zeigeKarten(containerId, liste, anzahlSofort) {
  const sofort = anzahlSofort || 0;                  // ohne Angabe: 0, also alle verzögert
  container.innerHTML = liste.map(function (p, nummer) {
    return erzeugeKarte(p, nummer < sofort);         // Karte 0, 1, 2 → sofort
  }).join("");
}
```

## Schritt 6: KI-Bilder kennzeichnen

Seit 02.08.2026 verlangt die **KI-Verordnung** (Art. 50 Abs. 4): Wer KI-Bilder zeigt, die täuschend
echt wirken, muss das offenlegen – **klar und spätestens beim ersten Sehen**. Ein Hinweis nur auf der
Seite „Bildnachweis“ würde nicht reichen.

Darum steht in jedem Produktbild unten links ein kleines Etikett:

```html
<div class="karte-bild">
  <img src="…" alt="…" width="1200" height="1200" loading="lazy">
  <span class="ki-etikett">KI-generiert</span>
</div>
```

```css
.ki-etikett {
  position: absolute;          /* liegt über dem Bild … */
  left: .6rem; bottom: .6rem;  /* … unten links */
  background: var(--salbei-dunkel);
  color: var(--weiss);         /* guter Kontrast */
  font-size: 1rem;             /* 16 px, Regel aus der CLAUDE.md */
  padding: .2rem .6rem;
  border-radius: 6px;
  pointer-events: none;        /* Klicks gehen durch */
}
```

Damit `position: absolute` sich am Bildrahmen ausrichtet, braucht der Rahmen `position: relative`.
Beim großen Produktbild ist das wichtig: Am Rechner ist es `sticky` (bleibt stehen). Deshalb steht
`position: relative` in der Grundregel **vor** der Sticky-Regel – so wird sie nicht überschrieben.

Kein Etikett haben: das Startseitenbild (echtes Foto) und das Mini-Bild in der Handy-Leiste (zu klein).

## Schritt 7: Nachweisen

Zwei Nachweise (Handout Abschnitt 7):

**1. Bildliste `bildliste.md`** (intern, im Projektordner, wird nicht veröffentlicht).
Für jedes Bild: Datei, Seite, Quelle, Urheber, Lizenz, Bedingungen, Änderungen, Alternativtext,
Abrufdatum. Bei KI-Bildern zusätzlich Anbieter, Tarif, Datum der Erzeugung, Bedingungen.

**2. Seite `bildnachweis.html`** (öffentlich, im Fuß jeder Seite verlinkt).
Für jedes Bild: was es zeigt, wer es gemacht hat, woher es stammt, Lizenz, Änderungen;
bei den Produktbildern deutlich „KI-generiert“ mit Erklärung.

Pflicht ist der öffentliche Nachweis nur bei Lizenzen mit Namensnennung (CC BY). Pexels verlangt ihn
nicht – er ist aber fair gegenüber dem Fotografen und zeigt, dass sauber gearbeitet wurde.

**Selbst erledigen:** Bildseite und Lizenzseite von Pexels sowie die Nutzungsbedingungen von Anthropic
mit **Strg + P → „Als PDF speichern“** in `bilder-original/nachweise/` ablegen. Lizenzen können sich
ändern; so lässt sich zeigen, was beim Download galt. In `bildliste.md` den Tarif des Claude-Kontos
eintragen.

## Schritt 8: Regeln in der CLAUDE.md

Alle Bilder-Regeln stehen jetzt in der `CLAUDE.md` (Abschnitt „Bilder“). Claude hält sich so bei
jedem neuen Bild automatisch daran.

## Schritt 9: Prüfen

| Prüfung | Ergebnis |
|---|---|
| Alle Bilder laden (Rechner und Handy) | ja, keine Fehler |
| Seite springt beim Laden? (Messwert „Layout-Verschiebung“) | 0 – springt nicht |
| Bilder nur vom eigenen Server? | ja |
| Alt-Texte passen? | ja, am Bild geprüft |
| Etikett sichtbar und lesbar? | ja |
| Handy: seitliches Scrollen? | nein |
| Online nach dem Veröffentlichen | alle Bilder da; altes Pexels-Original nicht mehr abrufbar (Fehler 404) |

[← Rechtliches und Texte](07_rechtliches_und_texte.md) · [Übersicht](README.md) · [Weiter: Sichern und veröffentlichen →](09_git_und_github_pages.md)
