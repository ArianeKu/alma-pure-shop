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
| `impressum.html` | Platzhalter in eckigen Klammern, z. B. „[Name des Unternehmens und Rechtsform]“, plus Hinweis: In einem echten Shop müsste das Impressum vollständig sein. |
| `datenschutz.html` | beschreibt ehrlich, was der Demo-Shop tut: keine Formulare, Warenkorb nur im Browser, keine fremden Dienste, Hosting über GitHub Pages. Dazu Platzhalter für die verantwortliche Stelle und der Hinweis auf eine vollständige Erklärung im echten Shop. |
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

- ruhig, respektvoll, erwachsen, Ansprache mit „Sie“
- keine Jugendsprache, keine Angstmache vor dem Älterwerden
- Markenversprechen: „Pflege, die Haut ab 40 versteht. Klare Inhaltsstoffe.“

## Daten und Geheimnisse

- **Nur erfundene Daten** – keine echten Namen, Adressen, E-Mails oder Bestellungen.
- **Keine Geheimnisse im Code:** API-Schlüssel, Passwörter und Zugangsdaten gehören nie in den Code
  oder auf GitHub, sondern in eine `.env`-Datei. Diese steht in `.gitignore` und wird nie gesichert.
  (Der Shop braucht bisher keine Schlüssel.)

[← Warenkorb, Kasse und Kontakt](06_warenkorb.md) · [Übersicht](README.md) · [Weiter: Bilder im Shop →](08_bilder.md)
