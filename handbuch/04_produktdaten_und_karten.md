# 4. Produktdaten und Produktkarten

[← Startseite und Gestaltung](03_startseite_und_gestaltung.md) · [Übersicht](README.md) · [Weiter: Die Produktseite →](05_produktseite.md)

## Alle Produkte an einer Stelle: `js/produkte.js`

Die Produkte stehen als **Liste** (in JavaScript: Array, eckige Klammern `[ ]`). Jedes Produkt ist ein
**Objekt** (geschweifte Klammern `{ }`) mit festen Feldern:

```js
{
  id: 1,                                      // eindeutige Nummer
  bild: "bilder/produkte/reinigungsoel.webp", // Pfad zum Bild
  alt: "Sanftes Reinigungsöl, 100 ml, in Glasflasche mit Holzpipette",  // Alt-Text
  name: "Sanftes Reinigungsöl",
  kategorie: "Gesicht",
  groesse: "100 ml",
  preisCent: 2990,                            // Preis in CENT (2990 = 29,90 €), wie in der Datenbank
  hauttyp: "alle Hauttypen",
  duftfrei: true,
  vegan: true,
  kurztext: "…", beschreibung: "…", anwendung: "…",
  inhaltsstoffe: [ { name: "Jojobaöl", wofuer: "macht die Haut geschmeidig" }, … ]
}
```

Das Set (Nr. 7) hat zusätzlich `altPreisCent: 12370` (Summe der Einzelpreise) und
`enthaelt: [1, 2, 3]` (welche Produkte drin sind).

**Gerechnet wird in Cent, angezeigt in Euro** (seit 14.12.2026): Alle Preise sind ganze
Cent-Zahlen, vom Laden aus der Datenbank (`preis_cent`) bis zur Summe im Warenkorb. Ganze Zahlen
rechnet der Computer immer exakt, Kommazahlen manchmal winzig daneben
(0,1 + 0,2 = 0,30000000000000004). Erst `formatPreis` teilt durch 100, und nur für die Anzeige.

**Warum so?** HTML-Seiten müssen die Produkte nicht abschreiben. Sie holen sich die Daten aus dieser
Liste. Ein neues Produkt = ein neuer Eintrag in der Liste, und es erscheint überall.

## Hilfsfunktionen in `produkte.js`

| Funktion | Was sie macht | Beispiel |
|---|---|---|
| `formatPreis(cent)` | macht aus Cent einen deutschen Preis | `2990` → „29,90 €“ |
| `grundpreisText(p)` | Preis pro 100 ml | „29,90 € / 100 ml“ |
| `findeProdukt(id)` | sucht ein Produkt über seine Nummer | `findeProdukt(5)` → Augenpflege |
| `erzeugeKarte(p, sofortLaden)` | baut den HTML-Text einer Produktkarte | Bild, Name, Preis, Buttons |
| `zeigeKarten(id, liste, anzahlSofort)` | füllt einen Bereich der Seite mit Karten | Bestseller, Übersicht |

## Der Grundpreis

In Deutschland muss bei Ware nach Menge (ml) neben dem Preis der **Grundpreis** stehen
(Preis pro 100 ml). Die Funktion rechnet ihn aus:

```js
const milliliter = parseFloat(p.groesse);   // "50 ml" -> 50
return formatPreis(Math.round(p.preisCent * 100 / milliliter)) + " / 100 ml";   // auf ganze Cent gerundet
```

Beim Set gibt es keinen Grundpreis (verschiedene Produkte), dort steht der durchgestrichene alte Preis.

## Bestseller auf der Startseite (`js/app.js`, Abschnitt 2)

```js
const bestsellerIds = [1, 2, 4, 7];
zeigeKarten("bestseller-grid", bestsellerIds.map(findeProdukt));
```

Aus den Nummern 1, 2, 4 und 7 werden mit `findeProdukt` die passenden Produkte geholt, dann füllt
`zeigeKarten` den Bereich `bestseller-grid` mit vier Karten.

## Produktübersicht mit Filter (`produkte.html`)

1. Das Skript sammelt alle Kategorien aus der Produktliste (jede nur einmal) und stellt „Alle“ davor.
2. Für jede Kategorie entsteht ein Button.
3. Ein Klick zeigt nur die Produkte dieser Kategorie und schreibt die Anzahl darunter („3 Produkte“).
4. Der gedrückte Button bekommt `aria-pressed="true"` – so wissen auch Vorleseprogramme, welcher Filter aktiv ist.

## „In den Warenkorb“ direkt auf den Karten (`js/app.js`, Abschnitt 3)

Statt jedem Button einzeln einen Klick-Lauscher zu geben, gibt es **einen** für die ganze Seite.
Er prüft, ob ein Button mit der Klasse `karte-warenkorb` geklickt wurde.
Fachbegriff: **Event Delegation**. Vorteil: Es funktioniert auch für Karten, die erst später
(z. B. nach dem Filtern) erzeugt werden.

Unter der Karte erscheint dann „Zum Warenkorb hinzugefügt.“ oder bei 10 Stück
„Höchstmenge von 10 Stück erreicht.“

## Bilder auf den Karten: sofort oder verzögert laden

`zeigeKarten` hat einen dritten, freiwilligen Wert `anzahlSofort`:

- **Produktübersicht:** `zeigeKarten("produkt-grid", treffer, 3)` – die ersten 3 Karten sind beim
  Öffnen sichtbar, ihre Bilder laden sofort; die übrigen erst beim Scrollen.
- **Startseite:** ohne dritten Wert – alle Bestseller-Bilder laden verzögert, weil sie weiter unten stehen.

Mehr dazu in [Kapitel 8](08_bilder.md).

[← Startseite und Gestaltung](03_startseite_und_gestaltung.md) · [Übersicht](README.md) · [Weiter: Die Produktseite →](05_produktseite.md)
