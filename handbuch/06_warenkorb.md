# 6. Warenkorb, Kasse und Kontakt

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
const VERSANDKOSTEN_CENT = 490;              // 4,90 € pro Bestellung
const VERSANDKOSTENFREI_AB_CENT = 7900;      // ab 79,00 € Warenwert kostenlos
const HOECHSTMENGE = 10;                     // höchstens 10 Stück pro Produkt
```

Großbuchstaben bedeuten: Das sind feste Einstellungen. Will man die Versandgrenze ändern,
ändert man nur diese eine Zeile (und die passende Antwort der häufigen Fragen in der Verwaltung,
Karte „Inhalte: Häufige Fragen“; siehe [Kapitel 25](25_cms.md)).

**Rechnen in Cent** (seit 14.12.2026): `berechneSumme` und `berechneVersand` rechnen nur mit
ganzen Cent-Zahlen. Computer rechnen mit Kommazahlen manchmal winzig ungenau
(78,99999999 statt 79), mit ganzen Zahlen nie. Darum ist der Vergleich mit der Versandgrenze
exakt, ohne Runden: 7899 Cent kosten Versand, 7900 Cent nicht. Erst `formatPreis` macht
daraus „79,00 €“.

## Die Warenkorb-Seite (`warenkorb.html`)

- **Leer:** „Dein Warenkorb ist leer“ mit Button zu den Produkten.
- **Mit Produkten:** je Produkt eine Zeile mit Name, Preis, Mengen-Buttons **−** und **+**, Summe, „Entfernen“.
  - Bei Menge 1 ist **−** gesperrt, bei 10 ist **+** gesperrt (`disabled`).
- **Rechnung:** Zwischensumme + Versand = Gesamtsumme, dazu „Noch … bis zur kostenlosen Lieferung“.
- **Zur Kasse:** Der Button führt zur Kassenseite `kasse.html` (siehe unten).

Für die Tastatur ist mitgedacht: Nach einem Klick wird der Bereich neu aufgebaut. Damit der Fokus
nicht „verloren geht“, springt er zurück auf den passenden Mengen-Button.

## Die Kasse (`kasse.html`)

Ohne Name und Adresse kann man keine Bestellung ausliefern. Deshalb fragt die Kasse die Kundenangaben ab.

**Aufbau:** links das Formular, rechts die Bestellübersicht (Artikel, Versand, Gesamtsumme).
Auf dem Handy steht die Übersicht oben, das Formular darunter.

| Bereich | Felder |
|---|---|
| Ihre Kontaktdaten | Vorname, Nachname, E-Mail-Adresse |
| Lieferadresse | Straße und Hausnummer, Postleitzahl, Ort, Land (nur Deutschland) |
| Zahlungsart | Rechnung oder Vorkasse (nur zur Anschauung) |

**Warum nur diese Felder?** Datensparsamkeit (DSGVO): Man fragt nur ab, was für die Lieferung
nötig ist. Für Hautpflege ist gesetzlich keine Altersprüfung vorgeschrieben.

**Nachtrag 08.12.2026:** Anfangs gab es noch ein freiwilliges Feld „Geburtsdatum“. Es wurde nie
gespeichert und für nichts gebraucht. Konsequent nach dem Grundsatz „nur abfragen, was nötig ist“
wurde es deshalb ganz entfernt (offene Frage 1 in `datenmodell.md`).

**Was passiert beim Abschicken?**

1. `preventDefault()` verhindert, dass der Browser die Seite neu lädt oder etwas verschickt.
2. Jedes Feld wird nach seiner **Regel** geprüft (z. B. PLZ = genau 5 Ziffern, E-Mail mit @ und Punkt).
3. Fehlt etwas, erscheint eine **freundliche Meldung direkt am Feld**, das Feld wird rot umrandet,
   und der Fokus springt in das erste fehlerhafte Feld. Sobald man es verbessert, verschwindet die Meldung.
4. Ist alles richtig, erscheint die **Bestätigung** mit Bestellnummer, Lieferadresse und Zahlungsart.
   Der Warenkorb wird geleert.

Es wird **nichts verschickt und nichts gespeichert**. GitHub Pages kann gar keine Formulare annehmen,
weil dort kein Server läuft. Beim Neuladen sind die Angaben weg.

**Hilfen in `js/formular.js`** (das Kontaktformular kann sie später mitbenutzen):

| Funktion | Was sie macht |
|---|---|
| `schuetzeText(text)` | macht Eingaben „harmlos“: Aus `<script>` wird reiner Text, kein Code |
| `istEmail(text)` | einfache Prüfung: etwas @ etwas . etwas |
| `wertVon(feld)` | liest den Inhalt eines Feldes (bei Zahlungsart: den angekreuzten Knopf) |
| `zeigeFehler` / `entferneFehler` | Fehlermeldung am Feld zeigen oder wegnehmen |
| `pruefeFeld(regel)` / `pruefeAlle(regeln)` | ein Feld / alle Felder nach ihren Regeln prüfen |
| `pruefeBeimTippen(formular, regeln)` | Felder mit Fehler beim Verbessern sofort neu prüfen |
| `zeigeZusammenfassung(meldung, anzahl)` | Hinweis am Button: „2 Felder sind noch nicht richtig ausgefüllt“ |
| `richteFormularEin(formular, regeln, meldung, beiErfolg)` | alles zusammen: beim Abschicken prüfen, Fehler zeigen, bei Erfolg `beiErfolg` aufrufen |

**Barrierefreiheit:** Jedes Feld hat eine sichtbare Beschriftung (`<label>`). Hinweise und
Fehlermeldungen sind über `aria-describedby` mit dem Feld verbunden. Vorleseprogramme lesen sie also mit vor.
Die Zusammenfassung unten am Button hat `role="alert"` und wird sofort vorgelesen.

**Zum Ausprobieren:** Der Button „Beispieldaten einfügen“ füllt erfundene Angaben ein
(Erika Musterfrau, `example.com`: eine Adresse, die es nur für Beispiele gibt).

**Rechtlicher Hinweis für echte Shops:** Der Bestell-Button müsste „Zahlungspflichtig bestellen“
heißen (§ 312j BGB). Für die Datenverarbeitung bei einer Bestellung braucht man kein
Einwilligungs-Häkchen, ein Hinweis auf die Datenschutzerklärung genügt.

## Das Kontaktformular (`kontakt.html`)

Erreichbar über den Link **„Kontakt“** in der Fußzeile jeder Seite. Es funktioniert genau wie die Kasse
und benutzt dieselben Hilfen aus `js/formular.js`. Jede Seite schreibt nur noch ihre **Regeln** und ihre
**Bestätigung** selbst, der Rest ist eine Zeile:

```js
richteFormularEin(formular, regeln, meldung, zeigeBestaetigung);
```

| Feld | Regel |
|---|---|
| Vorname, Nachname | darf nicht leer sein |
| E-Mail-Adresse | nicht leer, mit @ und Punkt |
| Thema (Auswahlliste) | eines auswählen |
| Bestellnummer (**freiwillig**) | leer ist in Ordnung; sonst wie `DEMO-1234` |
| Nachricht | mindestens 10, höchstens 2000 Zeichen |

Nach dem Absenden zeigt die Seite die Nachricht noch einmal an (mit allen Zeilenumbrüchen)
und sagt deutlich: nicht verschickt, nicht gespeichert, keine Antwort.

**Für später (echte Kundendatenbank):** Kontaktanfragen dürfen nur zum Beantworten genutzt werden
(Zweckbindung, DSGVO). Eine Kundendatenbank entsteht aus Bestellungen oder Kundenkonten, nicht aus
dem Kontaktformular. Dafür bräuchte der Shop einen Server oder Datenbank-Dienst. Dessen Zugangsschlüssel
gehören in eine `.env`-Datei, die in `.gitignore` steht, nie in den Code.

## Der Zähler in der Kopfzeile

Auf jeder Seite ruft `warenkorb.js` beim Laden `aktualisiereZaehler()` auf. Es gibt zwei Anzeigen:

- im Menü: „Warenkorb (2)“
- auf dem Handy neben dem Menü-Button: Taschen-Symbol mit Zahl. Vorleseprogramme hören „Warenkorb, 2 Artikel“.

[← Die Produktseite](05_produktseite.md) · [Übersicht](README.md) · [Weiter: Rechtliches und Texte →](07_rechtliches_und_texte.md)
