# 3. Startseite und Gestaltung

[← Aufbau und Dateien](02_aufbau_und_dateien.md) · [Übersicht](README.md) · [Weiter: Produktdaten und Karten →](04_produktdaten_und_karten.md)

## Aufbau der Startseite (`index.html`)

1. **Demo-Hinweis** ganz oben (grüner Balken): „Demo-Shop … keine echten Bestellungen“
2. **Kopfzeile:** Logo, Menü, Warenkorb mit Zähler
3. **Hero-Bereich:** große Überschrift „Ankommen bei sich selbst.“, kurzer Text, Button, großes Bild
4. **Drei Vorteile:** klare Inhaltsstoffe, vegan, recycelbare Verpackung
5. **Bestseller:** 4 Produktkarten (werden per JavaScript erzeugt, siehe [Kapitel 4](04_produktdaten_und_karten.md))
6. **Philosophie-Teaser** mit „Worauf wir bewusst verzichten“
7. **Kundenstimmen** (erfunden, mit Hinweis „erfundene Testdaten“)
8. **Fußzeile:** Links, Rechtliches, Demo-Hinweis

Die Seite ist in `<section>`-Bereiche gegliedert. Jeder Bereich hat eine Überschrift, auf die er mit
`aria-labelledby` verweist. So können Vorleseprogramme die Bereiche ansagen.

## Farben

Die Farben stehen einmal ganz oben in `css/style.css` als **Variablen**. Überall sonst wird nur
der Name benutzt, z. B. `var(--salbei)`. Soll sich eine Farbe ändern, ändert man nur eine Zeile.

```css
:root {
  --creme: #faf6f0;          /* Hintergrund */
  --salbei: #6b7f5e;         /* Akzentfarbe */
  --salbei-dunkel: #55664a;  /* dunkler: für Buttons, guter Kontrast mit Weiß */
  --salbei-hell: #e9efe3;    /* helle Flächen */
  --text: #3a3a3a;           /* dunkelgrauer Text */
  --weiss: #ffffff;
}
```

## Schriften

- **Überschriften:** Georgia (Serifenschrift, wirkt ruhig und hochwertig)
- **Fließtext:** Arial (gut lesbar)

Georgia und Arial sind auf Windows, Mac und iPhone schon installiert. Fehlen sie (z. B. auf Android),
nimmt der Browser die **freien Ersatzschriften Gelasio und Arimo** aus dem Ordner `website/fonts/`.
Quellen und Lizenzen stehen in `fonts/QUELLEN.txt`.

**Warum nicht Google Fonts?** Lädt eine Seite Schriften von Google-Servern, bekommt Google die
IP-Adresse der Besucher. Das LG München I hat das ohne Einwilligung als Rechtsverstoß gewertet
(Urteil vom 20.01.2022). Deshalb liegt alles im eigenen Projekt.

**Schriftgröße:** Fließtext 17 px, nirgends unter 16 px (Regel aus der CLAUDE.md).

## Feinschliff vom 08.12.2026

- **Fußzeile mit Blättern:** Vor den Links in der Fußzeile stehen jetzt kleine Blätter in Creme statt
  einfacher Kreise. Es ist dasselbe Blatt wie in den Listen auf der Seite. Es ist reine Dekoration
  und wird mit CSS (`::before`) gezeichnet, darum lesen Vorleseprogramme es nicht vor.
- **Ruhigere Produktkarten:** Die Karten sind klarer abgestuft, ohne dass etwas größer wird. Der
  Produktname (20 px) bleibt die größte Schrift. Die Kategorie steht in normaler Schreibweise statt in
  Großbuchstaben. Der Preis ist 16 px und fett. Größe und Grundpreis sind in hellerem Grau `#666666`:
  Auf Creme ergibt das einen Kontrast von etwa 5,3 : 1, nötig sind mindestens 4,5 : 1.

## Handy-Ansicht (Responsive)

„Responsive“ heißt: Die Seite passt sich der Bildschirmbreite an. Das geht mit **Media Queries**
im CSS – Regeln, die nur unter einer Bedingung gelten:

```css
@media (max-width: 800px) {
  /* gilt nur, wenn der Bildschirm höchstens 800 Pixel breit ist */
}
```

Bis 800 Pixel Breite gilt die Handy-Ansicht: Spalten rutschen untereinander, das Menü wird eingeklappt,
das große Startseitenbild steht über dem Text.

## Der Menü-Button fürs Handy (`js/app.js`, Abschnitt 1)

Auf dem Handy ist die Navigation eingeklappt. Ein Klick auf **„Menü“** klappt sie auf, ein zweiter zu.

- Ob das Menü offen ist, steht im Attribut `aria-expanded` („true“ oder „false“).
  Vorleseprogramme sagen so „Menü, ausgeklappt“.
- Die Taste **Escape** schließt das Menü.
- **Sicherheitsnetz:** Das CSS klappt das Menü nur ein, wenn JavaScript läuft (Klasse `menue-bereit`).
  Ohne JavaScript bleibt die Navigation sichtbar – niemand steht vor einem leeren Menü.

## Kopfzeile bleibt oben

Demo-Hinweis und Kopfzeile stehen zusammen in `<div class="kopfbereich">`. Im CSS hat dieser Bereich
`position: sticky; top: 0;` – er bleibt beim Scrollen oben am Bildschirm stehen.

## Barrierefreiheit – was eingebaut ist

| Maßnahme | Wozu |
|---|---|
| Link „Zum Inhalt springen“ (`skip-link`) | Tastatur-Nutzer springen direkt zum Inhalt, ohne durchs Menü zu tabben |
| Sichtbarer Rahmen beim Tabben (`:focus-visible`) | man sieht, wo man mit der Tastatur gerade ist |
| Guter Kontrast (dunkles Salbei mit Weiß) | gut lesbar, auch bei schwächerem Sehen |
| Alt-Texte für Bilder | Vorleseprogramme beschreiben das Bild |
| `aria-label`, `aria-live`, `role="status"` | Rückmeldungen wie „Zum Warenkorb hinzugefügt“ werden vorgelesen |
| Schrift mindestens 16 px | gut lesbar |
| `prefers-reduced-motion` | die Handy-Leiste der Produktseite gleitet nicht herein, wenn im System „weniger Bewegung“ eingestellt ist |

[← Aufbau und Dateien](02_aufbau_und_dateien.md) · [Übersicht](README.md) · [Weiter: Produktdaten und Karten →](04_produktdaten_und_karten.md)
