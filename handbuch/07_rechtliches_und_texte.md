# 7. Rechtliches und Texte

[← Warenkorb, Kasse und Kontakt](06_warenkorb.md) · [Übersicht](README.md) · [Weiter: Bilder im Shop →](08_bilder.md)

> Dieses Kapitel beschreibt, was im Übungsprojekt umgesetzt ist. Es ist keine Rechtsberatung.

## Demo-Shop sichtbar kennzeichnen

Niemand soll glauben, hier echt einkaufen zu können. Deshalb steht der Hinweis an drei Stellen:

1. **Oben auf jeder Seite** (grüner Balken): „Demo-Shop: Alma Pure ist ein fiktives Übungsprojekt.
   Es gibt keine echten Bestellungen oder Zahlungen.“
2. **In der Fußzeile jeder Seite:** alle Produkte, Preise, Namen und Bewertungen sind erfunden.
3. **Im Warenkorb und bei der Demo-Bestellung:** es wird nichts bestellt, bezahlt oder verschickt.

Auch die Kundenstimmen sind als „erfundene Testdaten“ gekennzeichnet
(„Beispiel-Kundin A., 47“ statt echter Namen).

## Pflichtseiten als Platzhalter

| Seite | Inhalt |
|---|---|
| `impressum.html` | Seit 11.12.2026 alle Angaben nach § 5 DDG als Platzhalter in eckigen Klammern, Kontaktformular als zweiter Kontaktweg, Verbraucherschlichtung, kein OS-Link, plus Hinweis: In einem echten Shop müsste das Impressum vollständig sein. |
| `datenschutz.html` | Seit 11.12.2026 eine Datenschutzerklärung nach Art. 13 DSGVO: je Verarbeitung Zweck, Rechtsgrundlage, Empfänger, Drittland und Speicherdauer, dazu Widerspruchsrecht, Beschwerderecht und Stand-Datum. Wie sie entstanden ist: [Kapitel 24](24_rechtstexte.md). |
| `bildnachweis.html` | Herkunft, Urheber und Lizenz aller Bilder (siehe [Kapitel 8](08_bilder.md)) |

Alle drei sind im Bereich „Rechtliches“ in der Fußzeile **jeder** Seite verlinkt.
Auf der eigenen Seite trägt der Link `aria-current="page"` („Sie sind hier“).

## Keine Wirk- oder Heilversprechen

Kosmetik darf pflegen, aber nicht heilen. Darum gilt für alle Texte:

| In Ordnung | Nicht verwenden |
|---|---|
| „spendet Feuchtigkeit“, „pflegt“ | „reduziert Falten“, „heilt“ |
| „macht die Haut geschmeidig“ | „verjüngt die Haut“ |
| „ohne Mikroplastik, Parabene und synthetische Duftstoffe“ | „schadstofffrei“ (zu allgemein, nur vorsichtig) |

„Clean“ und „schadstofffrei“ sind keine geschützten Begriffe. Konkrete Angaben sind ehrlicher und
rechtlich sicherer.

Die Inhaltsstoffe sind **vereinfachte Testdaten** und keine echten INCI-Angaben. Das steht unter jeder
Inhaltsstoffliste.

## Preise richtig angeben

- Preis **inkl. MwSt.**, Hinweis „zzgl. Versand“ mit Link zum Versandkasten
- **Grundpreis** pro 100 ml neben dem Preis (siehe [Kapitel 4](04_produktdaten_und_karten.md))
- Versandkosten und Grenze für kostenlosen Versand sichtbar (Produktseite und Warenkorb)

## Ton der Texte

- ruhig, respektvoll, erwachsen, Ansprache mit „du“ (klein geschrieben, überall gleich,
  auch in Datenschutz und Impressum; bis 08.12.2026 mit „Sie“)
- keine Jugendsprache, keine Angstmache vor dem Älterwerden
- Markenversprechen: „Pflege, die Haut ab 40 versteht. Klare Inhaltsstoffe.“

## Fehlerseite „Seite nicht gefunden“ (`404.html`)

Seit 08.12.2026 hat der Shop eine eigene Fehlerseite im Alma-Pure-Design. Ruft jemand eine Adresse
auf, die es nicht gibt (z. B. wegen eines Tippfehlers), zeigt **GitHub Pages diese Datei automatisch**.
Der Name `404.html` ist dafür fest vorgegeben, wir müssen nichts einstellen. (404 ist die Nummer, mit
der ein Server „nicht gefunden“ meldet.)

**Was auf der Seite steht:** ein ruhiger Satz („Diese Seite gibt es leider nicht.“), zwei Buttons
„Zur Startseite“ und „Alle Produkte ansehen“ (auf dem Handy untereinander) und ein Link zum
Kontaktformular. Kopf, Menü, Demo-Hinweis und Fußzeile sind dieselben wie auf allen anderen Seiten.

**Zwei bewusste Unterschiede zu den anderen Seiten:**

| Was | Warum |
|---|---|
| **Kein `js/tracking.js`** | Die Adresse einer Fehlerseite ist ein vertippter Pfad, in dem alles Mögliche stehen kann, im schlimmsten Fall etwas Persönliches. Die Seite wird deshalb nie gezählt. |
| `<meta name="robots" content="noindex">` | Suchmaschinen sollen die Fehlerseite nicht in ihre Ergebnisse aufnehmen. |

**Lokal testen:** Die Vorschau auf Port 8010 zeigt die Fehlerseite bei falschen Adressen nicht
automatisch. Darum direkt `http://localhost:8010/404.html` öffnen. Online genügt eine erfundene
Adresse, z. B. `https://arianeku.github.io/alma-pure-shop/gibt-es-nicht.html`.

## Häufige Fragen (`fragen.html`)

Seit 09.12.2026 gibt es eine Seite mit zehn Fragen und Antworten in drei Gruppen:
**Produkte**, **Bestellung und Versand**, **Über diesen Demo-Shop**.
Sie ist in der Fußzeile jeder Seite verlinkt („Häufige Fragen“, vor „Kontakt“) und auf der
Kontaktseite („Vielleicht findest du die Antwort schon bei den häufigen Fragen.“).

**Aufklappen ohne Skript:** Jede Frage steht in einem `<details>`-Kasten, die Frage selbst in
`<summary>`. Diese Bausteine bringt der Browser mit: Ein Klick, Tippen oder die Eingabetaste öffnet
die Antwort, ein zweiter schließt sie. Vorleseprogramme sagen an, ob eine Frage offen oder zu ist.
Darum braucht die Seite kein eigenes JavaScript. Das Aussehen (weiße Karte, Plus und Minus rechts)
steht in `css/style.css`, Abschnitt 26.

**Woher die Antworten stammen:** Die Antworten übernehmen nur Angaben, die schon im Shop stehen,
damit sich nichts widerspricht:

| Angabe | Quelle |
|---|---|
| 4,90 € Versand, ab 79,00 € versandkostenfrei | `js/warenkorb.js` (`VERSANDKOSTEN_CENT`, `VERSANDKOSTENFREI_AB_CENT`) |
| Lieferzeit 2–4 Werktage, 14 Tage Widerrufsrecht | Kasten „Versand und Rückgabe“ in `js/produktseite.js` |
| vegan; ohne Mikroplastik, Parabene, synthetische Duftstoffe | `philosophie.html` |
| Bestellen als Gast möglich | `js/kasse.js` (siehe [Kapitel 17](17_bestellen_als_gast.md)) |

> **Achtung:** Diese Angaben stehen auch in den Antworten der häufigen Fragen. Werden
> Versandkosten, Versandgrenze, Lieferzeit oder Rückgabe geändert, die passende Antwort in der
> Verwaltung (Karte „Inhalte: Häufige Fragen“) mit anpassen. Seit 14.12.2026 ist das die einzige
> Stelle für Fragen-Seite und Chat ([Kapitel 25](25_cms.md)).

## Daten und Geheimnisse

- **Nur erfundene Daten** – keine echten Namen, Adressen, E-Mails oder Bestellungen.
- **Keine Geheimnisse im Code:** API-Schlüssel, Passwörter und Zugangsdaten gehören nie in den Code
  oder auf GitHub, sondern in eine `.env`-Datei. Diese steht in `.gitignore` und wird nie gesichert.
  (Der Shop braucht bisher keine Schlüssel.)

[← Warenkorb, Kasse und Kontakt](06_warenkorb.md) · [Übersicht](README.md) · [Weiter: Bilder im Shop →](08_bilder.md)
