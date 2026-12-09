# 21. Anrede: von „Sie“ zu „du“

[← Sicherheitsregeln](20_sicherheitsregeln_claude_code.md) · [Übersicht](README.md) · [Chat-Assistent →](22_chatbot.md)

## Die Idee

Bis 08.12.2026 hat Alma Pure die Kundschaft gesiezt. Dann kam der Vorschlag, alles auf „du“
umzustellen. Bevor etwas geändert wurde, gab es eine kleine **Recherche**: Wie machen es ähnliche
Pflegemarken, die auch Haut ab 40 ansprechen?

## Was die Recherche ergeben hat (09.12.2026)

Geprüft wurden die Startseiten vergleichbarer Marken:

| Anrede | Marken |
|---|---|
| **du** | Dr. Hauschka, lavera, Santaverde, Annemarie Börlind, Babor, UND GRETEL, Primavera, Kneipp, Eucerin |
| **gemischt** | Weleda (Shop mit „du“, Texte zu Arzneimitteln mit „Sie“) |
| **Sie** | Louis Widmer (wirkt eher wie Apotheke und Fachberatung) |

Viele davon haben eigene Bereiche für reife Haut („ab 40“, „ab 50“, „ab 60“) und duzen trotzdem.

Eine Studie zur Anrede in Online-Shops für Menschen ab 50 wurde **nicht** gefunden. Eine Schweizer
Umfrage (YouGov) zeigt, dass Ältere in formellen Situationen eher das Sie mögen, etwa bei Bank oder
Versicherung. Wichtiger als die Anrede sind dieser Zielgruppe laut Händlerbund und Shopify: klare
Sprache, klare Informationen zu Versand und Bezahlung, leicht erreichbarer Kontakt.

**Entscheidung:** „du“, weil die Branche es fast überall so macht. Der Ton bleibt ruhig und erwachsen.

## Die vier Regeln für die neue Anrede

1. **klein geschrieben:** du, dich, dir, dein (am Satzanfang natürlich groß)
2. **überall gleich:** auch Datenschutz, Impressum, Verwaltung und Fehlermeldungen der Datenbank
3. **Befehlsformen ausgeschrieben:** „prüfe“, „wähle“, „gib … ein“, nicht „prüf“
4. **auch der Shop wird geduzt:** Fragt die Kundin den Shop, heißt es „Wie erreiche ich euch?“
   und „Vielen Dank für eure Hilfe“

Die Regeln stehen in `CLAUDE.md` (Abschnitt „Texte auf der Website“), damit Claude neue Texte
gleich richtig schreibt.

## Warum nicht einfach „Suchen und Ersetzen“?

Rund 340 Stellen mussten geändert werden. Ein automatisches Ersetzen hätte Fehler gemacht:

- **„Sie“ ist nicht immer die Kundin.** „Sie wirken wie Fotos“ meint die Bilder, „Sie zählen nicht
  mit“ meint Besuche. Solche Stellen bleiben.
- **Der Satzbau ändert sich mit:** „Bitte geben Sie Ihre Straße ein.“ wird zu „Bitte gib deine
  Straße ein.“, nicht zu „Bitte geben du deine Straße ein.“

Deshalb wurde jeder Satz einzeln umformuliert. Für viele Sätze auf einmal half ein kleines
Hilfsskript: Es bekommt eine Liste „alter Satz => neuer Satz“ und ändert eine Datei **nur**, wenn
jeder alte Satz genau so gefunden wird. Sonst ändert es gar nichts.

## Die Umstellung in neun Schritten

| Schritt | Was | Dateien |
|---|---|---|
| 1 | Regeln anpassen | `CLAUDE.md`, Handbuch Kapitel 1 und 7, `implementierungsplan.md` |
| 2 | Einkaufsweg | Startseite, Produkte, Produktseite, Warenkorb, 404, Bildnachweis und ihre Skripte |
| 3 | Konto, Kasse, Kontakt | Anmelden, Registrieren, Mein Konto, Kasse, Kontakt und ihre Skripte |
| 4 | Fragen und Philosophie | `fragen.html`, `philosophie.html` |
| 5 | Einwilligungsbanner | `js/einwilligung.js`, Version 3, Nachweis in `implementierungsplan.md` |
| 6 | Datenschutz | `datenschutz.html` (Impressum brauchte nichts) |
| 7 | Datenbank | `supabase/schema.sql`, `supabase/seed.sql`, in Supabase ausgeführt und geprüft |
| 8 | Verwaltung | `verwaltung.html`, `js/verwaltung.js` |
| 9 | Endkontrolle | Restsuche, Zitate im Handbuch, dieses Kapitel |

Nach jedem Schritt wurde in der Vorschau (`localhost:8010`) geprüft, ob die Seiten die neuen Texte
zeigen und keine Fehler melden. Veröffentlicht am 09.12.2026 (Merge von develop nach main, auf der
Live-Seite geprüft).

## Zwei Stellen, die besonders wichtig waren

**Der Einwilligungsbanner (Schritt 5).** Eine Einwilligung gilt nur für den Text, den die Person
gesehen hat. Deshalb wurde `EINWILLIGUNG_VERSION` von 2 auf 3 erhöht. Alle, die vorher entschieden
haben, sehen den Banner einmal neu. Bis zur neuen Antwort wird nichts gezählt. Der neue Text steht
wörtlich in `implementierungsplan.md`, Abschnitt 12 („Version 3“), gültig ab 09.12.2026
(Tag der Veröffentlichung).

**Die Datenbank (Schritt 7).** Manche Fehlermeldungen an der Kasse kommen direkt aus der Funktion
`bestellung_anlegen`. Sie wurden in `schema.sql` geändert und im SQL Editor neu ausgeführt. Der
Set-Text brauchte eine eigene kleine `update`-Abfrage, weil `seed.sql` bestehende Zeilen absichtlich
nie überschreibt („on conflict … do nothing“). Eine Prüfabfrage hat danach bestätigt: kein „Sie“
mehr in den Funktionen, neue Meldung vorhanden, Set-Text neu.

## Was bewusst nicht geändert wurde

- **Kommentare im Code**, die niemand auf der Seite sieht, und Sätze, in denen „sie“ die Mehrzahl ist
- **Alte Nachweise** in `implementierungsplan.md` (Banner Version 1 und 2) und `ab-test.md`: Sie
  beschreiben, was damals galt
- **Das Handbuch selbst** bleibt beim „Sie“: Es spricht die Leserin an, nicht die Kundschaft im Shop.
  Nur Zitate von Shop-Texten wurden angepasst.

## Die Registrierungs-E-Mail

Geprüft am 09.12.2026 in Supabase (Authentication → Emails → „Confirm sign up“): Dort steht der
**englische Standardtext** von Supabase („Confirm your email address“), ohne deutsche Anrede. Es gab
also nichts umzustellen.

Ändern ließe sich der Text erst mit einem eigenen E-Mail-Dienst („custom SMTP“). Für den Demo-Shop
lohnt sich das nicht. In einem echten Shop würde man ihn einrichten und die E-Mail auf Deutsch
(mit „du“) schreiben. Die Zugangsdaten des E-Mail-Dienstes kämen dann nur in die Einstellungen von
Supabase, nie in den Code oder auf GitHub.

## Fragen zum Üben

1. Warum hat die Recherche bei den Websites angefangen und nicht beim Ändern der Texte?
2. Warum muss der Banner nach einer reinen Änderung der Anrede neu fragen?
3. Warum war „Suchen und Ersetzen“ hier keine gute Idee? Zwei Beispiele dazu.
4. Warum reichte ein neuer Lauf von `seed.sql` nicht, um den Set-Text in der Datenbank zu ändern?
5. Welche Argumente hätten für das „Sie“ gesprochen?

## Quellen der Recherche

- YouGov Schweiz: Sie oder Du in professionellen Situationen
  (https://yougov.com/de-ch/artikel/49990-sie-oder-doch-eher-du-in-professionellen-situationen-stort-die-schweizer-bevolkerung-das-du)
- Händlerbund: Generation 50 plus im Online-Shop
  (https://ohn.haendlerbund.de/themen/unternehmen-maerkte/1082-inhalte-vor-optik-generation-50-plus-legt-wert-auf-informationen-und-service-im-online-shop)
- Shopify: Best-Ager-Marketing (https://www.shopify.com/de/blog/best-ager-marketing)
- Startseiten der genannten Marken, abgerufen am 09.12.2026

[← Sicherheitsregeln](20_sicherheitsregeln_claude_code.md) · [Übersicht](README.md) · [Chat-Assistent →](22_chatbot.md)
