# 6. Der Warenkorb

[← Die Produktseite](05_produktseite.md) · [Übersicht](README.md) · [Weiter: Rechtliches und Texte →](07_rechtliches_und_texte.md)

## Die Idee

Der Warenkorb ist eine kleine Liste. Jeder Eintrag merkt sich nur **Produktnummer und Menge**:

```js
[ { id: 2, menge: 1 }, { id: 5, menge: 3 } ]
```

Name und Preis stehen nicht im Warenkorb. Sie werden bei Bedarf aus `produkte.js` geholt.
So gibt es jede Information nur an einer Stelle – ändert sich ein Preis, stimmt auch der Warenkorb.

## Wo wird gespeichert? `localStorage`

`localStorage` ist ein kleiner Speicher **im Browser** der Besucherin. Er bleibt erhalten, wenn man
die Seite neu lädt oder auf eine andere Seite wechselt.

- Es geht **nichts an einen Server**. Jeder Browser hat seinen eigenen Warenkorb.
- Der Speicher kennt nur Text. Deshalb wird die Liste beim Speichern mit `JSON.stringify` in Text
  verwandelt und beim Laden mit `JSON.parse` zurück in eine Liste.
- Beide Schritte stehen in `try { … } catch { … }`: Ist der Speicher gesperrt (z. B. privater Modus),
  läuft die Seite trotzdem weiter.

## Die Funktionen in `js/warenkorb.js`

| Funktion | Was sie macht |
|---|---|
| `ladeWarenkorb()` | holt die Liste aus dem Speicher (leer, wenn nichts da ist) |
| `speichereWarenkorb(liste)` | legt die Liste im Speicher ab |
| `fuegeHinzu(id)` | +1 Stück; neues Produkt kommt mit Menge 1 dazu; meldet `false` bei 10 Stück |
| `setzeMenge(id, menge)` | setzt die Menge, immer zwischen 1 und 10 |
| `entferneProdukt(id)` | nimmt ein Produkt ganz heraus |
| `anzahlImWarenkorb()` | zählt alle Stücke zusammen |
| `aktualisiereZaehler()` | schreibt die Zahl in „Warenkorb (…)“ in der Kopfzeile |
| `berechneSumme()` | Warenwert = Preis × Menge, für alle Einträge zusammen |
| `berechneVersand(warenwert)` | 4,90 € oder 0 € (ab 79 € oder bei leerem Warenkorb) |
| `leereWarenkorb()` | leert alles (nach der Demo-Bestellung) |

## Die festen Werte stehen ganz oben

```js
const VERSANDKOSTEN = 4.90;          // Euro pro Bestellung
const VERSANDKOSTENFREI_AB = 79;     // ab diesem Warenwert kostenlos
const HOECHSTMENGE = 10;             // höchstens 10 Stück pro Produkt
```

Großbuchstaben bedeuten: Das sind feste Einstellungen. Will man die Versandgrenze ändern,
ändert man nur diese eine Zeile.

**Rechnen in Cent:** Computer rechnen mit Kommazahlen manchmal winzig ungenau
(78,99999999 statt 79). Deshalb vergleicht `berechneVersand` gerundete Cent-Beträge.

## Die Warenkorb-Seite (`warenkorb.html`)

- **Leer:** „Ihr Warenkorb ist leer“ mit Button zu den Produkten.
- **Mit Produkten:** je Produkt eine Zeile mit Name, Preis, Mengen-Buttons **−** und **+**, Summe, „Entfernen“.
  - Bei Menge 1 ist **−** gesperrt, bei 10 ist **+** gesperrt (`disabled`).
- **Rechnung:** Zwischensumme + Versand = Gesamtsumme, dazu „Noch … bis zur kostenlosen Lieferung“.
- **Demo-Bestellung:** Der Button zeigt eine Bestätigung mit erfundener Nummer (z. B. „DEMO-4821“)
  und leert den Warenkorb. Es wird **nichts** gesendet, bezahlt oder verschickt.

Für die Tastatur ist mitgedacht: Nach einem Klick wird der Bereich neu aufgebaut. Damit der Fokus
nicht „verloren geht“, springt er zurück auf den passenden Mengen-Button. Nach der Bestellung springt er
auf die Überschrift der Bestätigung, damit Vorleseprogramme sie sofort vorlesen.

## Der Zähler in der Kopfzeile

Auf jeder Seite ruft `warenkorb.js` beim Laden `aktualisiereZaehler()` auf. Es gibt zwei Anzeigen:

- im Menü: „Warenkorb (2)“
- auf dem Handy neben dem Menü-Button: Taschen-Symbol mit Zahl. Vorleseprogramme hören „Warenkorb, 2 Artikel“.

[← Die Produktseite](05_produktseite.md) · [Übersicht](README.md) · [Weiter: Rechtliches und Texte →](07_rechtliches_und_texte.md)
