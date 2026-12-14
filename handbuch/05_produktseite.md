# 5. Die Produktseite

[← Produktdaten und Karten](04_produktdaten_und_karten.md) · [Übersicht](README.md) · [Weiter: Der Warenkorb →](06_warenkorb.md)

## Eine Seite für alle Produkte

Es gibt **nicht** sieben Produktseiten, sondern nur eine: `produkt.html`. Welches Produkt sie zeigt,
steht in der Adresse hinter dem Fragezeichen:

```
produkt.html?id=4    → Serum „Feuchtigkeitsquelle“
produkt.html?id=7    → Set „Basis-Routine“
```

Das Skript am Ende von `produkt.html` liest die Nummer aus und holt das Produkt:

```js
const adressParameter = new URLSearchParams(window.location.search);
const produkt = findeProdukt(adressParameter.get("id"));
```

- **Produkt gefunden:** Das Skript setzt den Seitentitel (Browser-Tab), die „Brotkrumen“
  (Startseite / Produkte / *Produktname*) und baut den Inhalt auf.
- **Nicht gefunden** (z. B. `?id=99`): freundliche Meldung „Produkt nicht gefunden“ mit Link zur Übersicht.

**Vorteil:** Ein neues Produkt in `produkte.js` bekommt automatisch seine eigene Produktseite.

## Was auf der Produktseite steht

1. Großes Produktbild mit Etikett „KI-generiert“ (siehe [Kapitel 8](08_bilder.md))
2. Kategorie, Name, Kurztext
3. Preis, „inkl. MwSt., zzgl. Versand“, Inhalt mit Grundpreis (beim Set: „Du sparst …“)
4. Kennzeichen: Kategorie, Vegan, Duftfrei
5. Button „In den Warenkorb“ mit Rückmeldung darunter
6. Kasten **Versand und Rückgabe** (4,90 €, ab 79 € versandkostenfrei, 2–4 Werktage, 14 Tage
   Widerrufsrecht – Beispielangaben)
7. Beschreibung, Anwendung, Produktdetails
8. Inhaltsstoffe mit kurzer Erklärung („wofür?“) – beim Set stattdessen die Liste der enthaltenen Produkte

Die Versandwerte kommen aus `js/warenkorb.js` (`VERSANDKOSTEN_CENT`, `VERSANDKOSTENFREI_AB_CENT`).
So stehen Produktseite und Warenkorb nie im Widerspruch.

## Am großen Bildschirm: Das Bild bleibt stehen

Links das Bild, rechts der lange Text. Beim Scrollen bleibt das Bild links stehen, während der Text
weiterläuft. Das macht eine CSS-Regel:

```css
@media (min-width: 801px) and (min-height: 700px) {
  .produkt-bild { position: sticky; top: 9rem; }
}
```

- `sticky` = „klebt“ an einer Stelle, sobald es dort ankommt.
- `top: 9rem` = Abstand nach oben, damit das Bild unter der festen Kopfzeile bleibt.
- Nur ab 801 px Breite (auf dem Handy steht das Bild über dem Text) und ab 700 px Höhe
  (auf niedrigen Bildschirmen würde das Bild sonst abgeschnitten).

## Auf dem Handy: die kleine Leiste

Auf dem Handy scrollt das große Bild schnell aus dem Bildschirm – und mit ihm der Überblick.
Deshalb erscheint dann unter der Kopfzeile eine **kleine Leiste** mit Mini-Bild, Name, Preis und
Button „In den Warenkorb“.

So funktioniert es:

1. Das Skript hängt die Leiste an den Kopfbereich an. Sie hat das Attribut `hidden` (grundsätzlich versteckt).
2. Bei jedem Scrollen prüft die Funktion `pruefeMiniLeiste()`: Ist die Unterkante des großen Bildes
   schon hinter der Kopfzeile verschwunden? Dann bekommt die Leiste die Klasse `sichtbar`.
3. Nur die Handy-Regel im CSS (bis 800 px, Abschnitt 19) zeigt die Leiste überhaupt an.
   Am großen Bildschirm gibt es sie nicht.
4. Der Button in der Leiste nutzt **dieselbe** Funktion wie der große Button (`legeInWarenkorb()`)
   und zeigt kurz „Hinzugefügt“.

Das Mini-Bild hat `alt=""`, weil dasselbe Bild schon groß mit Alt-Text auf der Seite steht.

**Lehre aus einem Fehler:** Zuerst tauchte die Leiste bei manchen Besuchern auch am Rechner auf.
Ursache: Der Browser hatte noch eine **alte** `style.css` gespeichert, in der die Regel fehlte.
Lösung: Die Leiste ist im HTML grundsätzlich versteckt (`hidden`) und wird nur durch die neue Handy-Regel
sichtbar. Bei alten Dateien im Browser hilft außerdem **Strg + F5** (neu laden ohne Zwischenspeicher).

[← Produktdaten und Karten](04_produktdaten_und_karten.md) · [Übersicht](README.md) · [Weiter: Der Warenkorb →](06_warenkorb.md)
