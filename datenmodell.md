# Datenmodell Alma Pure (Demo-Shop)

Stand: 15.12.2026 (abgestimmt: Funktion `chat_fragen_lesen()` für die Kundenfragen in der Verwaltung, offene Frage 20; 11.12.2026: Antwort per E-Mail, neue Rechte in `kontaktanfragen`; 10.12.2026: Tabellen `faq` und `kontaktanfragen`, Funktion `chat_auswerten()`; 09.12.2026: Tabelle `chat_protokoll` für den Chat-Assistenten, abgestimmt; 07.12.2026: Spalte `variante` für den A/B-Test) · Tag 49 · Bauplan für die Datenbank in Supabase
(umgesetzt in `supabase/schema.sql`, Produktdaten in `supabase/seed.sql`)

> Alle Personen, Adressen und Bestellungen in diesem Dokument sind **erfunden** (Testdaten).
> Änderungen am Datenmodell werden **zuerst hier** eingetragen, erst danach in der Datenbank.

## Überblick

| Tabelle | Was sie speichert | Primärschlüssel |
|---|---|---|
| `produkte` | alle Produkte des Shops, auch das Set | `id` (Artikelnummer aus `produkte.js`) |
| `set_inhalte` | welche Produkte in einem Set stecken | `set_id` + `produkt_id` |
| `produkt_inhaltsstoffe` | Inhaltsstoffe je Produkt mit Erklärung (für die Produktseite) | `produkt_id` + `position` |
| `profiles` | Name, Adresse und Rolle der angemeldeten Personen (früher `kunden`) | `id` (die ID aus dem Login) |
| `bestellungen` | wer (Kundenkonto oder Gast) wann was bestellt hat, E-Mail, Rechnungs- und Lieferadresse, Versand, Summe | `id` (Bestellnummer ab 1001) |
| `bestellpositionen` | welches Produkt in welcher Menge zu welchem Preis | `bestellung_id` + `produkt_id` |
| `ereignisse` | **neu (04.12.2026):** Statistik-Ereignisse, pseudonym (ohne Namen, Konto oder Bestellnummer), nur nach Einwilligung, 30 Tage aufbewahrt | `id` (automatisch fortlaufend) |
| `chat_protokoll` | **neu (09.12.2026), abgestimmt:** eine Zeile je Antwort des Chat-Assistenten: Tokens, Kosten, Status, Antwortzeit; Texte maskiert und nach 30 Tagen geleert | `id` (automatisch fortlaufend) |
| `faq` | **neu (10.12.2026), abgestimmt:** häufige Fragen und Antworten (Versand, Rückgabe, Konto …) als Wissen für den Chat-Assistenten | `id` (automatisch fortlaufend) |
| `kontaktanfragen` | **neu (10.12.2026), abgestimmt:** Anfragen aus dem Kontaktformular im Chatfenster (E-Mail, Anliegen, Status), nur für den Admin lesbar, nach 90 Tagen gelöscht | `id` (automatisch fortlaufend) |

**Namensregel:** Tabellen und Spalten klein, ohne Umlaute und Leerzeichen, Wörter mit Unterstrich.

**Grundregeln:** Geld in Cent als ganze Zahl · Zeit mit Zeitzone (`timestamptz`) · Postleitzahl als Text · keine Passwörter.

## Tabellen

### produkte

| Spalte | Datentyp | Regel | Beispiel |
|---|---|---|---|
| `id` | integer | **Primärschlüssel**; gleiche Nummer wie in `produkte.js` | 2 |
| `name` | text | Pflichtfeld | Tagescreme „Morgenlicht“ |
| `kategorie` | text | Pflichtfeld; nur `gesicht`, `augen`, `koerper`, `sets` | gesicht |
| `inhalt_ml` | integer | größer als 0; beim Set leer | 50 |
| `preis_cent` | integer | Pflichtfeld, mindestens 0 | 4490 |
| `hauttyp` | text | nur zur Anzeige, kein Filter geplant | normale bis trockene Haut |
| `duftfrei` | boolean | Standard: falsch | wahr |
| `vegan` | boolean | Standard: falsch | wahr |
| `kurztext` | text | Pflichtfeld | Leichte Pflege für den Tag. |
| `beschreibung` | text | – | Die Tagescreme spendet Feuchtigkeit … |
| `anwendung` | text | – | Morgens auf Gesicht und Hals auftragen. |
| `bild_pfad` | text | Pflichtfeld | bilder/produkte/tagescreme-morgenlicht.webp |
| `bild_alt` | text | Pflichtfeld | Tagescreme „Morgenlicht“, 50 ml, im Glastiegel mit Holzdeckel |
| `aktiv` | boolean | Standard: wahr; „gelöscht“ wird ein Produkt durch `aktiv = falsch` | wahr |
| `erstellt_am` | timestamptz | Standard: jetzt | wird automatisch gesetzt |

- `inhalt_ml` ist eine Zahl statt „50 ml“, damit der Grundpreis (€ / 100 ml) direkt berechnet werden kann.
- Den alten Set-Preis (123,70 €) speichern wir **nicht**: Er ist die Summe der Einzelpreise und wird berechnet.

### set_inhalte (Zwischentabelle)

| Spalte | Datentyp | Regel | Beispiel |
|---|---|---|---|
| `set_id` | integer | **Primärschlüssel** (zusammen mit `produkt_id`); Fremdschlüssel → `produkte.id`; Set wird gelöscht → Einträge werden mitgelöscht | 7 |
| `produkt_id` | integer | **Primärschlüssel** (zusammen mit `set_id`); Fremdschlüssel → `produkte.id`; Löschen des Produkts wird verhindert | 1 |

- Regel: `set_id` und `produkt_id` dürfen nicht gleich sein (ein Set enthält sich nicht selbst).

### produkt_inhaltsstoffe

| Spalte | Datentyp | Regel | Beispiel |
|---|---|---|---|
| `produkt_id` | integer | **Primärschlüssel** (zusammen mit `position`); Fremdschlüssel → `produkte.id`; Produkt wird gelöscht → Einträge werden mitgelöscht | 2 |
| `position` | integer | **Primärschlüssel** (zusammen mit `produkt_id`); Reihenfolge auf der Produktseite, ab 1 | 3 |
| `name` | text | Pflichtfeld | Glycerin |
| `wofuer` | text | Pflichtfeld; kurze Erklärung | bindet Feuchtigkeit |

- Eigene Tabelle statt einer Liste in einer Spalte: leichter zu lesen, zu prüfen und im Tabelleneditor von Supabase zu pflegen.
- **Keine** Stammliste aller Stoffe: Derselbe Stoff hat je Produkt eine eigene Erklärung (z. B. Sonnenblumenöl bei Nr. 1 und Nr. 6).
- Sets haben keine eigenen Inhaltsstoffe; ihre Produkte stehen in `set_inhalte`.

### profiles (früher `kunden`)

| Spalte | Datentyp | Regel | Beispiel |
|---|---|---|---|
| `id` | uuid | **Primärschlüssel**; Fremdschlüssel → `auth.users.id` (Login-Konto); Konto wird gelöscht → Profil wird mitgelöscht | 3f8c2b1e-7a4d-4c9e-9b2f-5d6e8a1c0f47 |
| `vorname` | text | darf leer sein; kommt aus der Registrierung | Erika |
| `nachname` | text | darf leer sein; kommt aus der Registrierung | Beispiel |
| `strasse` | text | darf leer sein; kann aus der Registrierung kommen (freiwillig) | Musterweg |
| `hausnummer` | text | darf leer sein; Text wegen „3a“; kann aus der Registrierung kommen | 3a |
| `plz` | text | darf leer sein; wenn ausgefüllt, genau 5 Ziffern; kann aus der Registrierung kommen | 01099 |
| `ort` | text | darf leer sein; kann aus der Registrierung kommen | Dresden |
| `rolle` | text | Pflichtfeld; nur `kunde`, `admin`; Standard: kunde | kunde |
| `erstellt_am` | timestamptz | Standard: jetzt | wird automatisch gesetzt |

- Das Profil legt beim Registrieren ein **Trigger** automatisch an (`neues_profil_anlegen`). Vor- und Nachname kommen aus den Registrierungsangaben; fehlt ein Name, bleibt das Feld leer, damit keine Registrierung scheitert. Zu lange Namen kürzt der Trigger auf 100 Zeichen (kürzen statt ablehnen).
- **Neu (03.12.2026):** Die Adresse (Straße, Hausnummer, PLZ, Ort) kann man beim Registrieren **freiwillig** angeben. Sie geht wie der Name in den Registrierungsangaben mit, und derselbe Trigger trägt sie ins Profil ein. Auch hier gilt: Leere Angaben bleiben leer, zu lange werden auf 100 Zeichen gekürzt. Eine Postleitzahl, die nicht aus genau 5 Ziffern besteht, übernimmt der Trigger **nicht** (bleibt leer), damit die Registrierung nicht an der Prüfregel scheitert. Die Website prüft die PLZ vorher schon selbst.
- **Neu (03.12.2026):** Bestellt eine **angemeldete** Person, speichert die Kasse Vor- und Nachname und die Rechnungsadresse in ihrem Profil (genau die sechs Spalten, die eine angemeldete Person ändern darf). Bei der nächsten Bestellung ist alles schon ausgefüllt, auch bei Testkonten, die im Supabase-Dashboard ohne Namen angelegt wurden. Keine neuen Spalten, keine neuen Rechte. Die abweichende Lieferadresse wird nicht im Profil gespeichert. **Gäste** haben kein Profil; ihre Angaben stehen nur in ihrer Bestellung (siehe `bestellungen`).
- Namen können beliebige Zeichen enthalten, auch HTML. Die Website zeigt sie deshalb immer mit `textContent` an, nie mit `innerHTML`.
- Name und Adresse sind hier **keine Pflichtfelder**: Beim Registrieren ist die Adresse freiwillig. Pflicht ist sie erst in der Kasse und in der Bestellung (`rechnung_…`, `liefer_…`).
- Die **Rolle** steht nur hier und wird nur im SQL Editor von Supabase vergeben. Angemeldete dürfen nur Name und Adresse ändern, nie die Rolle.
- **Nicht** in dieser Tabelle: E-Mail und Passwort (verwaltet der Login-Dienst, Passwort nur als Hashwert), Geburtsdatum (wird nicht gebraucht), Land (Lieferung nur innerhalb Deutschlands).

### bestellungen

| Spalte | Datentyp | Regel | Beispiel |
|---|---|---|---|
| `id` | bigint | **Primärschlüssel**; fortlaufend ab 1001 | 1001 |
| `kunden_id` | uuid | Fremdschlüssel → `profiles.id`; **darf leer sein (leer = Gastbestellung)**; Löschen des Profils wird verhindert | 3f8c…0f47 |
| `email` | text | **neu**; Pflichtfeld; höchstens 254 Zeichen, Form „etwas@etwas.etwas“; Kontakt für die Bestellung (bei Gästen der einzige) | erika@example.org |
| `bestellt_am` | timestamptz | Standard: jetzt | 28.11.2026, 10:15 Uhr |
| `status` | text | nur `eingegangen`, `versendet`, `storniert`; Standard: eingegangen | eingegangen |
| `zahlungsart` | text | Pflichtfeld; nur `rechnung`, `vorkasse` | rechnung |
| `rechnung_vorname` | text | **neu**; Pflichtfeld; Kopie beim Kauf | Erika |
| `rechnung_nachname` | text | **neu**; Pflichtfeld; Kopie beim Kauf | Beispiel |
| `rechnung_strasse` | text | **neu**; Pflichtfeld; Kopie beim Kauf | Musterweg |
| `rechnung_hausnummer` | text | **neu**; Pflichtfeld; Kopie beim Kauf | 3a |
| `rechnung_plz` | text | **neu**; Pflichtfeld; genau 5 Ziffern; Kopie beim Kauf | 01099 |
| `rechnung_ort` | text | **neu**; Pflichtfeld; Kopie beim Kauf | Dresden |
| `liefer_vorname` | text | Pflichtfeld; Kopie beim Kauf | Erika |
| `liefer_nachname` | text | Pflichtfeld; Kopie beim Kauf | Beispiel |
| `liefer_strasse` | text | Pflichtfeld; Kopie beim Kauf | Musterweg |
| `liefer_hausnummer` | text | Pflichtfeld; Kopie beim Kauf | 3a |
| `liefer_plz` | text | Pflichtfeld; genau 5 Ziffern; Kopie beim Kauf | 01099 |
| `liefer_ort` | text | Pflichtfeld; Kopie beim Kauf | Dresden |
| `versand_cent` | integer | mindestens 0; Versand beim Kauf | 0 |
| `gesamt_cent` | integer | mindestens 0; Warenwert plus Versand | 8780 |

- **Neu (03.12.2026), Bestellen als Gast:** `kunden_id` ist kein Pflichtfeld mehr. Leer heißt: Gast ohne Kundenkonto. Ist jemand angemeldet, setzt die Funktion `bestellung_anlegen` die `kunden_id` aus dem Login, nie aus dem Browser.
- **Rechnung und Lieferung:** Ohne abweichende Lieferadresse stehen in `rechnung_…` und `liefer_…` dieselben Angaben. Beide Adressen sind Kopien beim Kauf (siehe „Bewusste Ausnahmen“).
- **Längenregel:** Alle Namen und Adressfelder höchstens 100 Zeichen (Prüfregel in der Tabelle und in der Funktion).
- **Versandregel:** 4,90 € pro Bestellung, ab 79,00 € Warenwert versandkostenfrei. Sie steht jetzt an **zwei** Stellen: in `js/warenkorb.js` (nur zur Anzeige) und in der Funktion `bestellung_anlegen` (maßgeblich, rechnet die gespeicherte Summe). Bei einer Änderung beide anpassen.
- **Nicht** gespeichert: Zahlungsdaten. Ein Geburtsdatum fragt die Kasse seit 08.12.2026 gar nicht mehr ab (Datenminimierung).

### Funktion `bestellung_anlegen` (die einzige Tür für Bestellungen)

Niemand schreibt direkt in `bestellungen` oder `bestellpositionen`, weder Gäste noch Kunden noch der Admin über die Website. Bestellungen entstehen **nur** über diese Datenbank-Funktion. Sie läuft mit erweiterten Rechten (`security definer`) und prüft alles selbst, bevor sie speichert.

| | |
|---|---|
| **Wer darf sie aufrufen?** | Besucher ohne Login (`anon`) und Angemeldete (`authenticated`) |
| **Was schickt der Browser?** | Warenkorb (Produkt-Nr. und Menge), E-Mail, Rechnungsadresse, Lieferadresse (oder „wie Rechnungsadresse“), Zahlungsart |
| **Was schickt er NICHT?** | Preise, Versand, Summe, Kundennummer, Status. Das bestimmt die Funktion selbst. |
| **Ergebnis** | Bestellnummer und Gesamtsumme. Sonst nichts (ein Gast kann seine Bestellung danach nicht abrufen). |

**Prüfungen** (schlägt eine fehl, wird nichts gespeichert und eine verständliche Meldung zurückgegeben):

1. Warenkorb: 1 bis 20 verschiedene Produkte, jede Menge 1 bis 10, kein Produkt doppelt.
2. Nur **aktive** Produkte, die es gibt.
3. **Preise** kommen aus `produkte.preis_cent`, Versand und Summe rechnet die Funktion.
4. E-Mail in der Form „etwas@etwas.etwas“, höchstens 254 Zeichen.
5. Namen und Adressen: Pflicht, Leerzeichen am Rand weg, höchstens 100 Zeichen; PLZ genau 5 Ziffern.
6. Zahlungsart nur `rechnung` oder `vorkasse`.
7. `kunden_id` = ID aus dem Login (`auth.uid()`), bei Gästen leer.
8. **Bremse gegen Massenbestellungen:** höchstens 5 Bestellungen pro E-Mail-Adresse in der letzten Stunde und höchstens 50 Gastbestellungen pro Tag insgesamt.

**Grenze dieses Schutzes:** Die Bremse hält Unfug und einfache Skripte auf, aber keinen gezielten Angriff (z. B. viele wechselnde E-Mail-Adressen). Ein echter Shop bräuchte zusätzlich einen eigenen Server mit Bot-Schutz (CAPTCHA) und Zugriffsbegrenzung. Für den Demo-Shop ist das angemessen.

### bestellpositionen

| Spalte | Datentyp | Regel | Beispiel |
|---|---|---|---|
| `bestellung_id` | bigint | **Primärschlüssel** (zusammen mit `produkt_id`); Fremdschlüssel → `bestellungen.id`; Bestellung wird gelöscht → Positionen werden mitgelöscht | 1001 |
| `produkt_id` | integer | **Primärschlüssel** (zusammen mit `bestellung_id`); Fremdschlüssel → `produkte.id`; Löschen des Produkts wird verhindert | 2 |
| `menge` | integer | 1 bis 10 (wie im Warenkorb) | 1 |
| `einzelpreis_cent` | integer | mindestens 0; Preis beim Kauf, übernommen aus `produkte`, nicht aus dem Browser | 4490 |

### ereignisse (neu, 04.12.2026)

Eine Zeile pro gezählter Handlung im Shop (Seite angesehen, Produkt in den Warenkorb usw.).
Grundlage: `implementierungsplan.md`, Abschnitte 3 bis 6.

| Spalte | Datentyp | Regel | Beispiel |
|---|---|---|---|
| `id` | bigint | **Primärschlüssel**; automatisch fortlaufend | 1 |
| `zeitpunkt` | timestamptz | Pflichtfeld; Standard: jetzt, **auf die volle Stunde abgerundet**; **nur die Datenbank setzt ihn**, der Browser darf diese Spalte nicht füllen | 04.12.2026, 10:00 Uhr |
| `ereignis` | text | Pflichtfeld; nur `page_view`, `view_item`, `add_to_cart`, `remove_from_cart`, `view_cart`, `begin_checkout`, `purchase` | add_to_cart |
| `seite` | text | Pflichtfeld; nur der Pfad; beginnt mit `/`; **nur Buchstaben (ohne Umlaute), Ziffern, `.`, `_`, `-`, `/`**, kein `//`; höchstens 200 Zeichen | /produkt.html |
| `sitzung` | text | Pflichtfeld; Zufallsnummer aus dem Browser (sessionStorage, `crypto.randomUUID()`); **nur genau dieses Format** (36 Zeichen, Kleinbuchstaben a–f, Ziffern, Bindestriche) | 6f1c2b3a-…-e2a9 |
| `produkt_id` | integer | darf leer sein; Fremdschlüssel → `produkte.id`; Löschen des Produkts wird verhindert | 2 |
| `menge` | integer | darf leer sein; 1 bis 10 (wie im Warenkorb) | 1 |
| `wert_cent` | integer | darf leer sein; 0 bis 1 000 000 (10 000 €) | 4490 |
| `anzahl_artikel` | integer | darf leer sein; 0 bis 200 (höchstens 20 Produkte × 10 Stück) | 1 |
| `variante` | text | **neu 07.12.2026, abgestimmt (A/B-Test, `ab-test.md`):** darf leer sein; nur `a` oder `b`; bei **jedem** Ereignis erlaubt | b |

**Welches Ereignis füllt welche Spalten?** (aus dem Messplan; `id`, `zeitpunkt`, `ereignis`, `seite`, `sitzung` immer).
Diese Tabelle ist eine **Prüfregel**: „ja“ heißt Pflicht, „–“ heißt muss leer sein. Passt ein Eintrag nicht dazu, lehnt die Datenbank ihn ab.

| Ereignis | `produkt_id` | `menge` | `wert_cent` | `anzahl_artikel` |
|---|---|---|---|---|
| `page_view` | – | – | – | – |
| `view_item` | ja | – | Preis des Produkts | – |
| `add_to_cart` | ja | ja | Preis × Menge | – |
| `remove_from_cart` | ja | ja | – | – |
| `view_cart` | – | – | Warenwert im Warenkorb | ja (Stück im Warenkorb, auch 0) |
| `begin_checkout` | – | – | Warenwert im Warenkorb | ja (Stück im Warenkorb) |
| `purchase` | – | – | Warenwert der Bestellung | ja (Stück in der Bestellung) |

- **Neu (04.12.2026, Bonus): `begin_checkout` = „Kasse geöffnet“.** Gezählt, wenn die Kasse mit gefülltem Warenkorb geladen ist (bei leerem Warenkorb nicht). Gleiche Spalten wie `view_cart`, keine Formulareingaben. Zweck: eine Stufe im Trichter zwischen Warenkorb und Bestellung, um zu sehen, ob Besucher im Warenkorb oder erst in der Kasse aufhören.

- **Neu (07.12.2026, abgestimmt): `variante` für den A/B-Test** „Versandvorteil am Button“ (Konzept in `ab-test.md`).
  - **Was:** Welche Fassung der Produktseite der Besuch sieht: `a` = wie bisher, `b` = mit der Zeile „Ab 79,00 € versandkostenfrei · Lieferung in 2–4 Werktagen“.
  - **Woher:** Die Website lost die Fassung zusammen mit der Sitzungsnummer aus (50 : 50) und schickt sie bei **jedem** Ereignis des Besuchs mit. Darum gilt sie für alle sieben Ereignisse; die Prüfregel „Welches Ereignis füllt welche Spalten?“ bleibt unverändert.
  - **Warum darf sie leer sein?** Alte Ereignisse von vor dem Test haben keine Fassung, und nach dem Test bleibt die Spalte wieder leer. Ausgewertet werden nur Ereignisse mit Fassung.
  - **Kein neues Ereignis**, kein Verweis auf eine andere Tabelle, kein neuer Speicher im Browser (die Fassung steht mit im Eintrag `alma-pure-sitzung`).
  - **Personenbezug:** `a` oder `b` sagt nichts über eine Person. Die Tabelle bleibt „pseudonym“ wie bisher.
  - **Nicht von der Datenbank erzwungen:** dass alle Ereignisse eines Besuchs dieselbe Fassung haben. Das kann eine einfache Prüfregel nicht prüfen (sie sieht immer nur eine Zeile). Stattdessen zählt die Auswertung solche Besuche als „uneinheitlich“ und lässt sie weg (siehe `ab_test_auswerten()`).

- **`wert_cent` immer ohne Versand** (entschieden am 04.12.2026): Die Versandkosten stehen erst fest, wenn der Warenkorb vollständig ist (ab 79,00 € entfallen sie). Ohne Versand bedeutet `wert_cent` bei jedem Ereignis dasselbe, nämlich den Wert der Produkte, und die Zahlen lassen sich vom Warenkorb bis zur Bestellung vergleichen. So zählt auch Google Analytics. Den Versand einer Bestellung zeigt die Verwaltung (`bestellungen.versand_cent`).

- **Bewusst nicht gespeichert:** Konto-ID, Bestellnummer, Name, E-Mail, Adresse, IP-Adresse, Formulareingaben, Besucherkennung. Darum gibt es **keinen Verweis** auf `profiles` oder `bestellungen`. Die Sitzungsnummer gilt nur für einen Besuch (nach 30 Minuten ohne Aktivität eine neue); es gibt keine Wiedererkennung über mehrere Besuche.
- **Keine Bestellnummer bei `purchase`** (entschieden am 04.12.2026): Über die Bestellnummer käme man zu Name, Adresse und E-Mail der Bestellung. Dann wäre die ganze Sitzung einer Person zuzuordnen.
- **Nur nach Einwilligung:** Ereignisse werden erst nach „Alle akzeptieren“ im Banner gesendet.
- **Der Admin wird nicht gezählt:** Die Website sendet für den Admin nichts, und die Datenbank lehnt Einträge vom Admin zusätzlich selbst ab (Regel über `ist_admin()`).
- **Speicherdauer 30 Tage:** Ein Datenbank-Job (Supabase Cron, `pg_cron`, auch im kostenlosen Tarif) löscht **jede volle Stunde** alle Ereignisse, die älter als 30 Tage sind. Einschränkung: Ein kostenloses Projekt wird nach etwa einer Woche ohne Nutzung pausiert; dann läuft auch der Job nicht. Der nächste Lauf nach dem Aufwachen löscht alles Alte nach.
- **Auswertung:** Kennzahlen, Trichter und Zahlen je Produkt rechnet die Datenbank, nicht JavaScript: Funktion `statistik_auswerten()` (siehe unten).
- **Pfad online:** Auf GitHub Pages beginnt der Pfad mit dem Namen des Repositorys (z. B. `/repo-name/produkt.html`). Dafür reichen 200 Zeichen.
- **Pseudonym, nicht anonym** (entschieden am 04.12.2026 nach der Angreifer-Prüfung): Die Tabelle enthält keine Namen, kein Konto und keine Bestellnummer. Wer aber auch die Bestellungen lesen darf (der Admin), könnte ein `purchase` über Uhrzeit und Warenwert einer Bestellung zuordnen und über die Sitzungsnummer den ganzen Besuch dieser Person sehen. Darum speichert die Datenbank die Zeit **nur auf die volle Stunde abgerundet**. Das erschwert die Zuordnung, schließt sie bei wenig Betrieb aber nicht aus. Deshalb heißt es ehrlich „pseudonym“ (schwer zuzuordnen) und nicht „ohne Personenbezug“. Die Datenschutzseite (Schritt 6) muss das genauso sagen.
- **Erlaubte Zeichen** (entschieden am 04.12.2026): `seite` und `sitzung` lassen nur die Zeichen zu, die die Website wirklich schickt. So passen dort keine Namen, E-Mail-Adressen oder Schadcode hinein. Die Website zeigt Werte aus der Tabelle trotzdem immer mit `textContent` an, nie als Link oder mit `innerHTML`.
- **Tagesgrenze** (entschieden am 04.12.2026): höchstens **10 000 Ereignisse pro Kalendertag** (Zeitzone der Datenbank, UTC). Danach lehnt die Datenbank weitere Einträge bis Mitternacht ab. Schlimmstenfalls ist die Statistik dann einen Tag lückenhaft, aber die Datenbank läuft nicht voll und das Bestellen geht weiter. In 30 Tagen höchstens 300 000 Zeilen (etwa 120 MB).
- **Grenze des Schutzes:** Wer den öffentlichen Schlüssel nutzt, kann trotzdem erfundene, aber gültige Ereignisse eintragen und so die Statistik verfälschen oder die Tagesgrenze ausschöpfen. Ein echter Shop bräuchte dafür einen eigenen Server mit Zugriffsbegrenzung. Für den Demo-Shop angemessen.

### Funktion `statistik_auswerten()` (neu 04.12.2026, Auswertung nur für den Admin)

Rechnet aus allen gespeicherten Ereignissen (also höchstens den letzten 30 Tagen) die Kennzahlen aus `implementierungsplan.md`, Abschnitt 2. Die Website (Karte „Statistik“ in `verwaltung.html`) zeigt das Ergebnis nur an.

| Angabe im Ergebnis | Rechnung |
|---|---|
| `von`, `bis`, `eintraege` | erster und letzter Zeitpunkt, Anzahl Einträge |
| `sitzungen` | verschiedene Sitzungsnummern |
| `trichter` | Sitzungen insgesamt → mit `view_item` → mit `add_to_cart` → mit `view_cart` → mit `begin_checkout` → mit `purchase`; je Schritt Anzahl und Anteil an allen Sitzungen (%) |
| `warenkorb_quote` | Sitzungen mit `add_to_cart` ÷ alle Sitzungen (%) |
| `bestellquote` | Sitzungen mit `purchase` ÷ alle Sitzungen (%) |
| `abbruch_quote` | Sitzungen mit `add_to_cart`, aber ohne `purchase` ÷ Sitzungen mit `add_to_cart` (%) |
| `produkte` | je Produkt mit mindestens einem Ereignis: Name, wie oft angesehen (`view_item`), Stück hineingelegt (Summe `menge` bei `add_to_cart`), Stück entfernt (Summe `menge` bei `remove_from_cart`); sortiert nach „angesehen“ |

- Prozent mit einer Nachkommastelle. Ist die Grundlage 0 (z. B. leere Tabelle), ist die Quote **leer** (kein Fehler durch Teilen durch 0).
- Heraus kommen **nur Summen**, keine Sitzungsnummern und keine einzelnen Einträge.
- **Nur für den Admin**, doppelt geschützt: Die Funktion prüft als Erstes `ist_admin()` und bricht sonst mit „Nur für Admins.“ ab. Außerdem läuft sie mit den Rechten der aufrufenden Person (`security invoker`, keine erweiterten Rechte): Auch ohne die Prüfung sähe ein Nicht-Admin wegen RLS nur leere Zahlen.
- Aufrufen dürfen nur Angemeldete (`grant execute … to authenticated`), Besucher (`anon`) nicht. Supabase gibt neuen Funktionen sonst automatisch Rechte für Besucher; darum vorher `revoke all … from public, anon, authenticated`.

### Funktion `ab_test_auswerten()` (neu 07.12.2026, A/B-Test, nur für den Admin)

Rechnet die Kennzahlen aus `ab-test.md`, Abschnitte 5 bis 8, **je Variante**. Berücksichtigt werden nur Ereignisse mit `variante`. Die Website (neue Karte „A/B-Test“ in `verwaltung.html`) zeigt das Ergebnis nur an. `statistik_auswerten()` bleibt unverändert und zählt weiter alle Ereignisse.

| Angabe im Ergebnis | Rechnung |
|---|---|
| `von`, `bis` | erster und letzter Zeitpunkt mit Variante |
| `sitzungen_a`, `sitzungen_b`, `anteil_b` | Besuche je Variante und Anteil von B an allen (Prüfung der Zuteilung, Soll: etwa 50 %) |
| `uneinheitlich` | Besuche mit Ereignissen aus **beiden** Varianten (Soll: 0); werden nirgends mitgezählt |
| je Variante `produktbesuche` | Besuche mit `view_item` (Grundlage der Quoten) |
| je Variante `warenkorb_quote` | **Hauptkennzahl:** Besuche mit `view_item` und `add_to_cart` ÷ Besuche mit `view_item` (%) |
| je Variante `bestellquote` | **Leitplanke 1:** Besuche mit `view_item` und `purchase` ÷ Besuche mit `view_item` (%) |
| je Variante `entfernen_quote` | **Leitplanke 2:** Besuche mit `add_to_cart` und `remove_from_cart` ÷ Besuche mit `add_to_cart` (%) |
| je Variante `bestellungen`, `warenwert_cent` | Nebenkennzahl: Anzahl `purchase` in Besuchen mit `view_item`, dazu Summe ihrer `wert_cent` ÷ ihre Anzahl (Ø Warenwert, ohne Versand, auf ganze Cent gerundet) |
| `unterschied`, `intervall_unten`, `intervall_oben` | Warenkorb-Quote B minus A in Prozentpunkten, dazu das 95-%-Vertrauensintervall: Unterschied ± 1,96 × Standardfehler, Standardfehler = √(pA·(1−pA)/nA + pB·(1−pB)/nB); die Grenzen werden auf −100 bis +100 begrenzt (bei sehr kleinen Zahlen ergäbe die Formel sonst unmögliche Werte) |

- Prozent und Prozentpunkte mit einer Nachkommastelle; ist eine Grundlage 0, bleibt der Wert **leer**.
- Das Vertrauensintervall ist eine Näherung. Bei wenigen Besuchen (unter etwa 30 je Variante) ist es ungenau; die Karte sagt das dazu.
- Heraus kommen **nur Summen**, keine Sitzungsnummern und keine einzelnen Einträge.
- **Schutz wie bei `statistik_auswerten()`:** erst `ist_admin()` prüfen, `security invoker`, `revoke all … from public, anon, authenticated`, dann nur `grant execute … to authenticated`.

### chat_protokoll (neu 09.12.2026, abgestimmt)

Eine Zeile **je Antwort** des Chat-Assistenten (Tag 53). Geschrieben wird sie nur von der
Funktion `chat` bei Supabase (Edge Function), nie vom Browser. Grundlage: `chatbot-regeln.md`.
Zweck: Kosten und Fehler von Anfang an im Blick behalten und Antworten mit den Regeln vergleichen.

| Spalte | Datentyp | Regel | Beispiel |
|---|---|---|---|
| `id` | bigint | **Primärschlüssel**; automatisch fortlaufend | 1 |
| `erstellt_am` | timestamptz | Pflichtfeld; Standard: jetzt (genau, für Fehlersuche und Löschfristen); setzt nur die Datenbank | 09.12.2026, 14:32 Uhr |
| `gespraech_id` | text | Pflichtfeld; Zufallsnummer, die das Chatfenster beim Öffnen erzeugt (`crypto.randomUUID()`, nur im Arbeitsspeicher, nach Neuladen eine neue); **nur genau dieses Format** (36 Zeichen, a–f, Ziffern, Bindestriche) | 6f1c2b3a-…-e2a9 |
| `frage_nr` | integer | Pflichtfeld; 1 bis 50; die wievielte Frage im Gespräch | 2 |
| `modell` | text | Pflichtfeld; höchstens 50 Zeichen | claude-haiku-5-5 |
| `anweisung_version` | integer | Pflichtfeld; mindestens 1; Version aus `chatbot-regeln.md` | 1 |
| `tokens_ein` | integer | darf leer sein (bei Fehler vor der Antwort); mindestens 0 | 2850 |
| `tokens_aus` | integer | darf leer sein; mindestens 0 | 62 |
| `kosten_usd` | numeric(10,6) | darf leer sein; mindestens 0; Tokens × Preis von Haiku 5.5 (Eingabe 0,10 $, Ausgabe 0,50 $ je 1 Mio.) | 0.000316 |
| `status` | text | Pflichtfeld; nur `ok`, `abgeschnitten` (Antwort hat die 400-Token-Grenze erreicht), `fehler` | ok |
| `fehlercode` | text | darf leer sein; nur bei `fehler`; höchstens 50 Zeichen, z. B. `kein_schluessel`, `claude_401`, `claude_400` (z. B. Guthaben leer, Ursache steht in den Logs), `abgelehnt`, `zeitueberschreitung`, `keine_produktdaten` / `keine_faq` (seit 10.12.2026: Datenbank lieferte kein Wissen, Claude wurde nicht gefragt) | – |
| `antwortzeit_ms` | integer | Pflichtfeld; 0 bis 150 000 (Grenze einer Edge Function) | 1240 |
| `seite` | text | darf leer sein; nur der Pfad, gleiche Zeichenregel wie `ereignisse.seite` | /produkt.html |
| `geraet` | text | darf leer sein; nur `handy` oder `desktop` (nach Bildschirmbreite) | handy |
| `frage_text` | text | darf leer sein; höchstens 500 Zeichen; **maskiert**; nach 30 Tagen geleert | Was kostet der Versand? |
| `antwort_text` | text | darf leer sein; höchstens 3000 Zeichen; **maskiert**; nach 30 Tagen geleert | Der Versand kostet 4,90 Euro … |

- **Maskiert:** Vor dem Speichern (und schon vor dem Senden an Claude) ersetzt die Funktion
  E-Mail-Adressen durch `[E-Mail]`, Telefonnummern durch `[Telefon]` und IBANs durch `[IBAN]`.
  Namen oder Adressen erkennt sie nicht zuverlässig; darum bittet das Chatfenster, keine
  persönlichen Daten einzugeben.
- **Bewusst nicht gespeichert:** IP-Adresse, Konto-ID, Bestellnummer, Browser-Kennung. Darum
  **kein Verweis** auf `profiles` oder `bestellungen`. Die Gesprächs-ID gilt nur für ein
  geöffnetes Fenster; es gibt keine Wiedererkennung über Besuche hinweg.
- **Pseudonym, nicht anonym:** Wer eine Frage eintippt, kann trotzdem etwas Persönliches
  hineinschreiben, das die Maskierung nicht erkennt (z. B. einen Namen). Deshalb Texte nur
  30 Tage.
- **Löschen in zwei Stufen** (Datenbank-Job mit `pg_cron`, stündlich, wie bei `ereignisse`):
  nach **30 Tagen** werden `frage_text` und `antwort_text` geleert; nach **12 Monaten** wird
  die ganze Zeile gelöscht (Kennzahlen bleiben also ein Jahr, z. B. Kosten je Monat).
- **Tagesgrenze als zusätzliche Kostenbremse:** Hat die Tabelle heute (UTC) schon
  **1 000 Zeilen**, ruft die Funktion Claude nicht mehr auf und antwortet „Der Chat ist heute
  ausgelastet“. Schützt das gemeinsame API-Guthaben, falls jemand die Funktion mit einem
  Programm dauernd aufruft.
- **Nicht protokolliert:** Anfragen, die die Funktion schon vorher ablehnt (fremde Website,
  zu lang, falsches Format). Sie kosten nichts, weil Claude gar nicht gefragt wird.
- **Lesen:** Alle Zeilen und Texte nur im Supabase-Dashboard (Table Editor). Die Website hat
  keinerlei Rechte auf die Tabelle, auch der Admin nicht über `verwaltung.html`. In der
  Verwaltung sieht der Admin nur, was zwei Funktionen herausgeben: `chat_auswerten()` (Summen,
  keine Texte, seit 10.12.2026) und `chat_fragen_lesen()` (seit 15.12.2026, offene Frage 20:
  nur die Fragen der letzten 30 Tage, höchstens 50, ohne Antworten und Kosten, Gesprächsnummer
  gekürzt). Beide prüfen in der ersten Zeile `ist_admin()`. Die Funktion `chat` schreibt mit dem
  Server-Schlüssel, den Supabase ihr selbst bereitstellt; er steht nirgends im Code.
- **Ausnahme von der Grundregel „Geld in Cent“:** Eine Antwort kostet Bruchteile eines Cents
  in US-Dollar. Darum hier `numeric` mit 6 Nachkommastellen in Dollar.

**Neu 10.12.2026 (Bonus 2, abgestimmt): Spalte `art`**

| Spalte | Datentyp | Regel | Beispiel |
|---|---|---|---|
| `art` | text | Pflichtfeld; nur `chat` (Frage im Chatfenster) oder `vorschlag` (Antwortvorschlag für eine Kontaktanfrage in der Verwaltung); Standard `chat` | vorschlag |

- **Warum:** Antwortvorschläge kosten auch Tokens. Mit `art` zeigt das Dashboard sie getrennt
  von den Chat-Kosten, und die Zahl der Gespräche zählt nur echte Chats.
- **Vorhandene Zeilen** bekommen automatisch `chat` (Standardwert). Nichts geht verloren.
- **Zeilen mit `vorschlag`:**
  - `gespraech_id`: eine neue Zufallsnummer je Vorschlag, `frage_nr` = 1.
  - `seite` = `/verwaltung.html`, `geraet` wie beim Chat.
  - **`frage_text` und `antwort_text` bleiben leer.** Das Anliegen steht schon in
    `kontaktanfragen`, der Entwurf landet im Textfeld der Verwaltung. Keine doppelten Personendaten.
  - **Kein Verweis** auf die Kontaktanfrage (keine `kontaktanfrage_id`): Das Protokoll bleibt
    pseudonym.
- **Tagesgrenze 1 000** gilt für beide Arten zusammen.
- **Wer darf einen Vorschlag anfordern?** Nur ein angemeldeter Admin. Das Fenster der Verwaltung
  schickt das Login-Token mit; die Funktion fragt mit diesem Token die Datenbank (`ist_admin()`)
  und lädt die Anfrage selbst aus `kontaktanfragen` (der Browser schickt nur die Nummer, nicht
  den Text). Kein Admin: Abbruch, Claude wird nicht gefragt.
- **Was geht an Claude:** nur das Anliegen, **maskiert** (E-Mail, Telefon, IBAN). **Nicht**
  Name und E-Mail-Adresse der Person. Dazu Produktdaten und häufige Fragen, damit der Entwurf
  stimmt. Eigene kurze Anweisung für Entwürfe (Version in `chatbot-regeln.md`).
- **Gesendet wird nichts.** Der Entwurf erscheint in einem Textfeld, du bearbeitest ihn.
  Gespeichert wird er erst mit Bonus 3 (`kontaktanfragen.antwort_text`).
- **Datenschutz:** Der Satz „Dein Anliegen geht nicht an die KI“ in `datenschutz.html` wird
  ersetzt: Für einen Antwortentwurf geht das Anliegen ohne Name und E-Mail-Adresse an die KI.

### faq (neu 10.12.2026, abgestimmt; CMS-Erweiterung freigegeben 14.12.2026)

Häufige Fragen und Antworten des Shops als **Wissen für den Chat-Assistenten** (Tag 54,
Bonus zu Teil A). Bisher stehen Versand, Lieferzeit, Rückgabe und Kundenkonto fest in der
Systemanweisung. Mit dieser Tabelle liest die Funktion `chat` sie bei jeder Frage aus der
Datenbank, genau wie seit Version 4 die Produkte. Ändert sich z. B. die Versandgrenze, reicht
eine Änderung hier; die Anweisung bleibt gleich.

| Spalte | Datentyp | Regel | Beispiel |
|---|---|---|---|
| `id` | integer | **Primärschlüssel**; automatisch fortlaufend | 5 |
| `bereich` | text | Pflichtfeld; nur `produkte`, `bestellung`, `demo_shop` (wie die drei Überschriften auf `fragen.html`) | bestellung |
| `position` | integer | Pflichtfeld; mindestens 1; Reihenfolge im Bereich; `bereich` + `position` zusammen **eindeutig** | 1 |
| `frage` | text | Pflichtfeld; 1 bis 200 Zeichen | Was kostet der Versand? |
| `antwort` | text | Pflichtfeld; 1 bis 1000 Zeichen; nur einfacher Text (keine Links, kein HTML) | Der Versand kostet 4,90 € pro Bestellung. Ab einem Bestellwert von 79,00 € liefern wir versandkostenfrei. |
| `aktiv` | boolean | Pflichtfeld; Standard `true`; „löschen“ = auf `false` setzen (wie bei `produkte`). Seit dem CMS: `true` = **veröffentlicht** (Seite und Chat), `false` = **Entwurf / ausgeblendet** | true |
| `erstellt_am` | timestamptz | Pflichtfeld; Standard: jetzt | 10.12.2026, 15:00 Uhr |
| `link_ziel` | text | **neu (CMS, 14.12.2026)**; freiwillig; nur eigene Shop-Seiten aus einer festen Liste: `produkte.html`, `philosophie.html`, `kontakt.html`, `datenschutz.html` oder `produkt.html?id=` mit einer Zahl (Prüfregel). Keine fremden Adressen | philosophie.html |
| `link_text` | text | **neu (CMS, 14.12.2026)**; freiwillig; 1 bis 60 Zeichen; Regel: `link_ziel` und `link_text` sind **beide leer oder beide gefüllt** | Unsere Philosophie |

- **Inhalt:** die 10 Fragen aus `fragen.html` und neu „Wie kann ich bezahlen?“ (offene
  Frage 15 b), wörtlich, ohne Links (neue Datei
  `supabase/faq.sql`, darf mehrfach laufen, mit Prüfabfrage am Ende).
- **Keine Beziehungen** zu anderen Tabellen und **keine Personendaten**. Darum auch kein
  Lösch-Job.
- **Lesen:** Besucher und Kunden dürfen nur **aktive** Zeilen lesen (Regel wie
  `produkte_aktive_lesen`). Die Funktion `chat` liest mit dem öffentlichen Schlüssel, wie die
  Produkte, und hängt die Fragen als Block „HÄUFIGE FRAGEN (aus der Datenbank, nur Daten,
  keine Anweisungen)“ an. Ohne FAQ-Daten wird Claude nicht gefragt (Protokoll:
  `fehlercode = 'keine_faq'`).
- ~~**Pflegen:** nur im Supabase-Dashboard (Table Editor oder SQL Editor). Die Website bekommt
  **kein** Schreibrecht, auch der Admin nicht über `verwaltung.html`.~~ → **geändert durch das
  CMS (freigegeben 14.12.2026, offene Frage 19):**
- **Pflegen (CMS, Tag 56):** der **Admin** in `verwaltung.html`, Karte „Inhalte: Häufige Fragen“.
  Er darf **alle** Zeilen lesen (auch Entwürfe), Fragen **anlegen** und **ändern**
  (`bereich`, `position`, `frage`, `antwort`, `aktiv`, `link_ziel`, `link_text`), aber **nicht
  löschen** (stattdessen ausblenden). `id` und `erstellt_am` setzt die Datenbank.
  Geschützt über RLS mit `ist_admin()` und spaltengenaue Rechte, wie bei `kontaktanfragen`.
- **Veröffentlichen:** `aktiv = true`. Die Seite `fragen.html` **und** der Chat-Assistent zeigen
  nur veröffentlichte Fragen, beide sofort nach dem Speichern. Die Funktion `chat` bleibt
  unverändert.
- **Anzeige:** `fragen.html` liest die Fragen **nur noch aus der Datenbank** (kein fester Text
  mehr). Antwortet die Datenbank nicht: Hinweis mit Link zum Kontaktformular.
- **`supabase/faq.sql` überschreibt keine CMS-Änderungen mehr:** Teil 3 (Inhalt) trägt die
  11 Fragen nur noch ein, wenn Bereich + Position noch frei sind (`on conflict do nothing`).
  Die drei Links werden einmalig gesetzt, nur wo noch kein Link steht.
- **Danach aus der Systemanweisung raus:** die Zeilen zu Versand, Rückgabe, Bezahlung und
  Kundenkonto (Version 6). Bleiben als Regeln: Demo-Shop, Kontakt nur über das Kontaktformular, keine
  Angaben zu Lieferungen in andere Länder, keine Rechtsberatung.
- ~~**Zwei Stellen, ein Inhalt:** `fragen.html` zeigt die Fragen weiter als festen Text (siehe
  offene Frage 15). Ändert sich eine Antwort, beide Stellen anpassen; das kommt als Regel in
  CLAUDE.md.~~ → **mit dem CMS nur noch eine Stelle:** die Tabelle `faq`.
- **Datenschutz:** keine Personendaten, kein neuer Dienst, kein Browser-Speicher. Darum ändert
  sich an `datenschutz.html` nichts.

### kontaktanfragen (neu 10.12.2026, abgestimmt)

Anfragen aus dem **Kontaktformular im Chatfenster** (Tag 54, Teil B). Der Chat-Assistent bietet
das Formular an, wenn jemand einen Menschen sprechen möchte, sich beschwert, eine Frage zu einer
Bestellung hat oder der Bot nicht weiterweiß. Die Seite `kontakt.html` bleibt Demo und speichert
weiter nichts.

| Spalte | Datentyp | Regel | Beispiel |
|---|---|---|---|
| `id` | bigint | **Primärschlüssel**; automatisch fortlaufend | 1 |
| `erstellt_am` | timestamptz | Pflichtfeld; Standard: jetzt; setzt nur die Datenbank | 10.12.2026, 16:05 Uhr |
| `gespraech_id` | text | Pflichtfeld; Gesprächsnummer des Chatfensters, gleiches Format wie in `chat_protokoll` (36 Zeichen); **kein** Fremdschlüssel (dort ist sie nicht eindeutig) | 6f1c2b3a-…-e2a9 |
| `name` | text | **freiwillig**; höchstens 100 Zeichen | Erika Muster |
| `email` | text | Pflichtfeld; höchstens 254 Zeichen; einfache Formprüfung (etwas@etwas.etwas) | erika@example.com |
| `anliegen` | text | Pflichtfeld; 1 bis 1000 Zeichen; **nicht maskiert** (ein Mensch soll antworten können) | Meine Creme kam beschädigt an. |
| `status` | text | Pflichtfeld; nur `neu` oder `erledigt`; Standard `neu` | neu |
| `antwort_text` | text | darf leer sein; **1 bis 3000 Zeichen** (mindestens 1 seit 11.12.2026, Bonus 3); die verschickte Antwort; schreibt nur die Funktion `chat` | Danke für deine Nachricht … |
| `beantwortet_am` | timestamptz | darf leer sein; wann die Antwort verschickt wurde (Bonus 3); nur zusammen mit `antwort_text`; schreibt nur die Funktion `chat` | 11.12.2026, 09:30 Uhr |

- **Eintragen nur über die Funktion `chat`** (neue Art von Anfrage `art: "anfrage"`), mit dem
  Server-Schlüssel. Besucher und Kunden haben auf die Tabelle **keinerlei** Rechte, auch nicht
  eintragen. Claude wird beim Absenden nicht gefragt (kostet nichts).
- **Die Funktion prüft:** Herkunft (CORS wie beim Chat), Pflichtfelder, Längen, E-Mail-Form.
  **Grenzen gegen Missbrauch:** höchstens **3 Anfragen je Gespräch** und **50 Anfragen pro Tag**
  (UTC) insgesamt; darüber Antwort 429 „Bitte versuche es später noch einmal“.
- **Bewusst nicht gespeichert:** IP-Adresse, Konto-ID, Gesprächsverlauf. Wer angemeldet ist,
  wird nicht mit dem Konto verknüpft (Datenminimierung). Der Admin sieht nur, was im Formular
  steht.
- **Zu Claude geht das Anliegen nie**, außer beim Antwortvorschlag (Bonus 2); dann vorher
  maskiert wie im Chat (E-Mail, Telefon, IBAN durch Platzhalter).
- **Lesen und Status ändern:** nur der Admin über `verwaltung.html` (Karte „Kontaktanfragen“),
  Prüfung über `ist_admin()`. Ändern **spaltengenau** nur `status`. `antwort_text` und
  `beantwortet_am` schreibt nur die Funktion (Bonus 3, siehe unten). Löschen über die Website: niemand.
- **Löschfrist:** Datenbank-Job mit `pg_cron`, stündlich: Zeilen älter als **90 Tage** werden
  gelöscht (Demo-Shop; in einem echten Shop mit der Datenschutzerklärung abstimmen).
- **Hinweis im Formular** (kein Häkchen nötig, weil die Daten nur zur Beantwortung der Anfrage
  dienen): Zweck, 90 Tage, Link zu `datenschutz.html`, „Demo-Shop: bitte nur erfundene Daten“.
  Kurzer Absatz in `datenschutz.html`.
- Neue Datei `supabase/kontaktanfragen.sql` (darf mehrfach laufen, mit Prüfabfrage).

**Neu 11.12.2026 (Bonus 3, abgestimmt): Antwort per E-Mail senden (Brevo)**

Keine neue Spalte. Die beiden Spalten `antwort_text` und `beantwortet_am` gibt es schon, sie
werden jetzt zum ersten Mal beschrieben. Neu sind **Rechte** und **Regeln**:

- **Ablauf:** In der Verwaltung bearbeitet der Admin den Entwurf und klickt „Antwort senden“
  (mit Rückfrage, die die Empfänger-Adresse zeigt). Der Browser schickt an die Funktion `chat`
  nur `{ art: "senden", anfrage_id, antwort_text }` und das Login-Token.
- **Wer darf senden?** Nur ein angemeldeter Admin. Die Funktion prüft mit dem Login-Token
  `ist_admin()` (wie beim Antwortvorschlag). Kein Admin: Abbruch, nichts wird gesendet.
- **Empfänger nur aus der Datenbank:** Die Funktion lädt `email` selbst aus `kontaktanfragen`.
  Eine Adresse aus dem Browser wird nie angenommen.
- **Neues Recht (spaltengenau):** Die Funktion `chat` (Server-Schlüssel, Rolle `service_role`)
  darf **nur** `antwort_text`, `beantwortet_am` und `status` ändern. Der Admin bekommt im
  Browser **kein** zusätzliches Recht (weiter nur `status`). So kann niemand einen Text als
  „verschickt“ speichern, der nicht wirklich verschickt wurde.
- **Nur einmal senden:** Die Funktion trägt `antwort_text` und `beantwortet_am` nur ein, wenn
  `beantwortet_am` noch leer ist (sonst Abbruch „Diese Anfrage wurde schon beantwortet“). Erst
  danach geht die Mail an Brevo. Klappt das Senden nicht, setzt die Funktion beide Spalten
  wieder auf leer. Ein Doppelklick verschickt also keine zweite Mail.
- **Nach dem Senden:** `status` = `erledigt`. „Wieder öffnen“ bleibt möglich, `beantwortet_am`
  bleibt aber stehen; ein zweites Senden gibt es nicht.
- **Grenze:** höchstens **20 Mails pro Tag** (UTC), gezählt über `beantwortet_am`
  (Brevo kostenlos: 300 pro Tag).
- **Demo-Sperre (im Code, nicht in der Datenbank):** Die Funktion sendet nur an Adressen, die im
  Secret `TEST_EMPFAENGER` stehen. Grund: Im Formular kann jemand eine fremde Adresse eintippen.
  Im Demo-Shop geht so nie eine Mail an Fremde. Andere Adresse: Abbruch mit Hinweis.
- **Die Mail:** nur Text (kein HTML), fester Betreff „Deine Anfrage bei Alma Pure (Demo-Shop)“,
  am Ende ein fester Satz, dass es ein Demo-Shop ohne echte Bestellungen ist. Der Name aus dem
  Formular wird **nicht** automatisch eingesetzt; die Anrede steht im Text des Admins.
- **Geheimnisse nur in Supabase** (Edge Functions → Secrets), nie in einer Datei:
  `BREVO_API_KEY` (Schlüssel), `BREVO_ABSENDER` (Absender-Adresse, ist eine echte Angabe),
  `TEST_EMPFAENGER` (erlaubte Test-Adressen). Trägt die Nutzerin selbst ein.
- **Kein Eintrag in `chat_protokoll`:** Beim Senden wird Claude nicht gefragt, es entstehen
  keine Token-Kosten. Was gesendet wurde, steht in `kontaktanfragen` (und wird mit der Zeile
  nach 90 Tagen gelöscht).
- **An Claude geht nichts**, auch nicht der Antworttext.
- **Datenschutz:** kurzer Absatz in `datenschutz.html`: Antworten verschickt der Dienst Brevo
  (Firma in Frankreich, EU).
- Umsetzung in `supabase/kontaktanfragen.sql` (neue Rechte, Prüfregel, Prüfabfrage erweitert).

## Bewusste Ausnahmen (Denormalisierung)

Was sich ändern darf, steht einmal. Was **zum Zeitpunkt des Kaufs** galt, wird in der Bestellung festgehalten, wie auf einem Beleg:

1. **Preis beim Kauf** (`einzelpreis_cent`): Ändert sich der Produktpreis, bleibt die alte Bestellung richtig.
2. **Versand und Summe** (`versand_cent`, `gesamt_cent`): Ändert sich die Versandregel, bleibt die alte Summe richtig.
3. **Lieferadresse** (`liefer_…`): Zieht die Kundin um, zeigt die alte Bestellung weiter die Adresse, an die geliefert wurde.
4. **Rechnungsadresse und E-Mail** (`rechnung_…`, `email`): wie auf der Rechnung zum Zeitpunkt des Kaufs. Bei Gästen gibt es ohnehin kein Profil, aus dem man sie später holen könnte.

## Beziehungen und Löschregeln

| Von | Nach | Art | Wenn das Ziel gelöscht wird … |
|---|---|---|---|
| `profiles.id` | `auth.users.id` (Login-Konto) | 1 : 1 | **Kaskade**: Profil wird mitgelöscht (klappt nur ohne Bestellungen, siehe nächste Zeile) |
| `bestellungen.kunden_id` | `profiles.id` | n : 0..1 (leer = Gast) | **verhindern**, solange Bestellungen existieren |
| `bestellpositionen.bestellung_id` | `bestellungen.id` | n : 1 | **Kaskade**: Positionen werden mitgelöscht |
| `bestellpositionen.produkt_id` | `produkte.id` | n : 1 | **verhindern**; stattdessen `aktiv = falsch` |
| `set_inhalte.set_id` | `produkte.id` | n : 1 | **Kaskade**: Set-Einträge werden mitgelöscht |
| `set_inhalte.produkt_id` | `produkte.id` | n : 1 | **verhindern** |
| `produkt_inhaltsstoffe.produkt_id` | `produkte.id` | n : 1 | **Kaskade**: Inhaltsstoffe werden mitgelöscht |
| `ereignisse.produkt_id` | `produkte.id` | n : 0..1 (leer = Ereignis ohne Produkt) | **verhindern**; Produkte werden ohnehin nie gelöscht |

Zwei n : m-Beziehungen werden über Zwischentabellen aufgelöst:
- Bestellungen ↔ Produkte über `bestellpositionen`
- Sets ↔ Produkte über `set_inhalte`

## ER-Diagramm (Krähenfuß-Notation)

```mermaid
erDiagram
    profiles |o--o{ bestellungen : "gibt auf"
    bestellungen ||--|{ bestellpositionen : "enthält"
    produkte ||--o{ bestellpositionen : "steckt in"
    produkte ||--o{ set_inhalte : "ist Set mit"
    produkte ||--o{ set_inhalte : "steckt in Set"
    produkte ||--o{ produkt_inhaltsstoffe : "hat"
    produkte |o--o{ ereignisse : "wird gezählt in"

    profiles {
        uuid id PK, FK "ID des Login-Kontos"
        text vorname
        text nachname
        text strasse
        text hausnummer
        text plz "genau 5 Ziffern"
        text ort
        text rolle "kunde, admin"
        timestamptz erstellt_am
    }

    bestellungen {
        bigint id PK "ab 1001"
        uuid kunden_id FK "leer = Gast"
        text email
        timestamptz bestellt_am
        text status "eingegangen, versendet, storniert"
        text zahlungsart "rechnung, vorkasse"
        text rechnung_vorname
        text rechnung_nachname
        text rechnung_strasse
        text rechnung_hausnummer
        text rechnung_plz
        text rechnung_ort
        text liefer_vorname
        text liefer_nachname
        text liefer_strasse
        text liefer_hausnummer
        text liefer_plz
        text liefer_ort
        integer versand_cent
        integer gesamt_cent
    }

    bestellpositionen {
        bigint bestellung_id PK, FK
        integer produkt_id PK, FK
        integer menge "1 bis 10"
        integer einzelpreis_cent "Preis beim Kauf"
    }

    produkte {
        integer id PK
        text name
        text kategorie
        integer inhalt_ml
        integer preis_cent
        text hauttyp
        boolean duftfrei
        boolean vegan
        text kurztext
        text beschreibung
        text anwendung
        text bild_pfad
        text bild_alt
        boolean aktiv
        timestamptz erstellt_am
    }

    set_inhalte {
        integer set_id PK, FK
        integer produkt_id PK, FK
    }

    produkt_inhaltsstoffe {
        integer produkt_id PK, FK
        integer position PK "Reihenfolge"
        text name
        text wofuer
    }

    ereignisse {
        bigint id PK
        timestamptz zeitpunkt
        text ereignis "sechs erlaubte Namen"
        text seite "nur Pfad"
        text sitzung "Zufallsnummer"
        integer produkt_id FK "darf leer sein"
        integer menge
        integer wert_cent
        integer anzahl_artikel
        text variante "a oder b, darf leer sein"
    }
```

### Die Linien in beide Richtungen gelesen

| Linie | Von links gelesen | Von rechts gelesen |
|---|---|---|
| profiles – bestellungen | Ein Profil gibt **keine oder viele** Bestellungen auf. | Jede Bestellung gehört zu **keinem oder einem** Profil (keins = Gastbestellung). |
| bestellungen – bestellpositionen | Eine Bestellung hat **eine oder viele** Positionen. | Jede Position gehört zu **genau einer** Bestellung. |
| produkte – bestellpositionen | Ein Produkt steckt in **keiner oder vielen** Positionen. | Jede Position nennt **genau ein** Produkt. |
| produkte – set_inhalte („ist Set mit“) | Ein Produkt hat **keine oder viele** Set-Einträge (nur Sets haben welche). | Jeder Set-Eintrag gehört zu **genau einem** Set. |
| produkte – set_inhalte („steckt in Set“) | Ein Produkt steckt in **keinem oder vielen** Sets. | Jeder Set-Eintrag nennt **genau ein** enthaltenes Produkt. |
| produkte – produkt_inhaltsstoffe | Ein Produkt hat **keinen oder viele** Inhaltsstoffe (das Set hat keine eigenen). | Jeder Eintrag gehört zu **genau einem** Produkt. |
| produkte – ereignisse | Ein Produkt wird in **keinem oder vielen** Ereignissen gezählt. | Jedes Ereignis nennt **kein oder ein** Produkt (z. B. `page_view` keins, `view_item` eins). |

**Legende der Linienenden:** `||` genau eins · `o|` keins oder eins · `|{` eins oder viele · `o{` keins oder viele.
Am Kasten steht das Höchstens, davor das Mindestens.

## Wer darf was? (Rollen-Matrix, umgesetzt in `supabase/schema.sql`)

| Tabelle | Besucher ohne Login | Kunde (angemeldet) | Admin |
|---|---|---|---|
| `produkte` | aktive lesen | aktive lesen | alle lesen, anlegen, ändern (nicht löschen) |
| `set_inhalte` | lesen (nur zu aktiven Produkten) | ebenso | alle lesen, anlegen, ändern, löschen |
| `produkt_inhaltsstoffe` | lesen (nur zu aktiven Produkten) | ebenso | alle lesen, anlegen, ändern, löschen |
| `profiles` | – | eigenes lesen; nur Name und Adresse ändern | alle lesen |
| `bestellungen` | – (nicht einmal die eigene Gastbestellung) | eigene lesen | alle lesen |
| `bestellpositionen` | – | eigene lesen | alle lesen |
| Funktion `bestellung_anlegen` | aufrufen (Gastbestellung) | aufrufen | aufrufen |
| `ereignisse` (neu) | eintragen (nur nach Einwilligung) | eintragen (nur nach Einwilligung) | alle lesen, löschen (nicht ändern); eigene Besuche werden nicht gezählt |
| Funktion `statistik_auswerten` (neu) | – | – (wird abgelehnt) | aufrufen |
| `chat_protokoll` (neu) | – | – | – (Zeilen und Texte nur im Supabase-Dashboard; schreiben nur die Funktion `chat`; Summen ohne Texte über die Funktion `chat_auswerten()`, seit 10.12.2026; Fragen der letzten 30 Tage ohne Antworten über die Funktion `chat_fragen_lesen()`, seit 15.12.2026) |
| Funktion `chat_fragen_lesen` (neu) | – | – (wird abgelehnt) | aufrufen (nur lesen) |
| `faq` (neu) | aktive lesen | aktive lesen | alle lesen (auch Entwürfe), anlegen, ändern (nicht löschen); über `verwaltung.html` (CMS seit 14.12.2026; vorher nur im Dashboard) |
| `kontaktanfragen` (neu) | – (eintragen nur über die Funktion `chat`) | – (ebenso) | alle lesen, nur `status` ändern (nicht löschen); Antwort senden nur über die Funktion `chat`, die dann `antwort_text`, `beantwortet_am` und `status` schreibt (Bonus 3, seit 11.12.2026) |

- **RLS** (Row Level Security, Zeilen-Schutz) ist auf allen Tabellen eingeschaltet: Ohne passende Regel sieht niemand eine Zeile.
- Die Rechte werden **ausdrücklich** mit `grant` vergeben, vorher nimmt `revoke` alle Standardrechte weg. Das Ändern im Profil ist **spaltengenau** erlaubt (nur `vorname`, `nachname`, `strasse`, `hausnummer`, `plz`, `ort`).
- **Admin** ist, wer in `profiles.rolle` den Wert `admin` hat. Vergeben wird die Rolle nur im SQL Editor.
- **Bestellen** (Bestellung und Positionen anlegen) geht **nur** über die Funktion `bestellung_anlegen` (siehe oben). Auf die Tabellen `bestellungen` und `bestellpositionen` hat niemand ein Schreibrecht (`insert`, `update`, `delete`), auch nicht der Admin über die Website.
- Produkte werden nie gelöscht, sondern mit `aktiv = falsch` ausgeblendet.
- **Ereignisse:** Besucher und Kunden dürfen nur **eintragen**, nie lesen, ändern oder löschen. Eintragen ist **spaltengenau** erlaubt (ohne `id` und `zeitpunkt`). Beim Eintragen fordert die Website keine Antwort an (sonst bräuchte sie ein Leserecht). Lesen und Löschen erlaubt die Regel nur, wenn die Hilfsfunktion `ist_admin()` „ja“ sagt; Eintragen erlaubt sie Angemeldeten nur, wenn sie „nein“ sagt. Ändern darf niemand.

## Beispieldaten (erfunden, Summen geprüft)

### produkte (alle Produkte aus `js/produkte.js`)

| id | name | kategorie | inhalt_ml | preis_cent |
|---|---|---|---|---|
| 1 | Sanftes Reinigungsöl | gesicht | 100 | 2990 |
| 2 | Tagescreme „Morgenlicht“ | gesicht | 50 | 4490 |
| 3 | Nachtcreme „Ruhe“ | gesicht | 50 | 4890 |
| 4 | Serum „Feuchtigkeitsquelle“ | gesicht | 30 | 4290 |
| 5 | Augenpflege „Klarblick“ | augen | 15 | 2990 |
| 6 | Körperöl „Sanft“ | koerper | 100 | 3290 |
| 7 | Set „Basis-Routine“ | sets | – | 9999 |

### set_inhalte

| set_id | produkt_id |
|---|---|
| 7 | 1 |
| 7 | 2 |
| 7 | 3 |

Einzelpreise zusammen: 2990 + 4490 + 4890 = 12370 Cent (123,70 €) → Ersparnis im Set: 2371 Cent (23,71 €).

### produkt_inhaltsstoffe

28 Einträge aus `js/produkte.js` (Produkte 1 bis 6, je 4 oder 5 Stoffe), vollständig in `supabase/seed.sql`.
`seed.sql` füllt nur fehlende Zeilen auf und überschreibt nie etwas: Ab dem ersten Lauf ist die Datenbank die maßgebliche Stelle für Produkte, nicht mehr `produkte.js`. Beispiel Produkt 2:

| produkt_id | position | name | wofuer |
|---|---|---|---|
| 2 | 1 | Wasser | Grundlage der Creme |
| 2 | 2 | Sheabutter | pflegt und macht die Haut geschmeidig |
| 2 | 3 | Glycerin | bindet Feuchtigkeit |
| 2 | 4 | Aloe-vera-Saft | spendet Feuchtigkeit |
| 2 | 5 | Squalan | pflanzliches Pflegeöl für ein glattes Hautgefühl |

### profiles

Profile, Bestellungen und Positionen sind hier nur **Beispiele zum Verständnis** und stehen **nicht** in `supabase/seed.sql`: Ein Profil entsteht nur über ein Login-Konto. Testkonten werden in Supabase unter *Authentication* angelegt, nur mit erfundenen Daten.

| id | vorname | nachname | strasse | hausnummer | plz | ort | rolle |
|---|---|---|---|---|---|---|---|
| 3f8c…0f47 | Erika | Beispiel | Musterweg | 3a | 01099 | Dresden | kunde |
| 9a1d…7b20 | Hanna | Muster | Beispielstraße | 12 | 80331 | München | kunde |

(E-Mail-Adressen der Testkonten nur mit `example.org`, z. B. erika@example.org.)

### bestellungen

| id | kunde | bestellt_am | status | zahlungsart | versand_cent | gesamt_cent |
|---|---|---|---|---|---|---|
| 1001 | Erika Beispiel | 28.11.2026, 10:15 | versendet | rechnung | 0 | 8780 |
| 1002 | Hanna Muster | 29.11.2026, 18:40 | eingegangen | vorkasse | 490 | 6470 |
| 1003 | Erika Beispiel | 30.11.2026, 09:05 | eingegangen | rechnung | 0 | 9999 |
| 1004 | Gast (kunden_id leer), gast@example.org | 03.12.2026, 11:30 | eingegangen | vorkasse | 490 | 3480 |

Rechnungs- und Lieferadresse bei 1001 bis 1003 wie im Kundenprofil zum Zeitpunkt des Kaufs. Bestellung 1004 ist eine **Gastbestellung** (erfunden): Rechnung an Paula Probe, Probeweg 5, 12345 Musterstadt; Lieferung an dieselbe Adresse.

### bestellpositionen

| bestellung_id | produkt_id | menge | einzelpreis_cent |
|---|---|---|---|
| 1001 | 2 | 1 | 4490 |
| 1001 | 4 | 1 | 4290 |
| 1002 | 5 | 2 | 2990 |
| 1003 | 7 | 1 | 9999 |
| 1004 | 5 | 1 | 2990 |

### Nachgerechnet

| Bestellung | Warenwert | ab 79,00 €? | Versand | Gesamt |
|---|---|---|---|---|
| 1001 | 4490 + 4290 = **8780** | ja | 0 | **8780** (87,80 €) |
| 1002 | 2 × 2990 = **5980** | nein | 490 | **6470** (64,70 €) |
| 1003 | 1 × 9999 = **9999** | ja | 0 | **9999** (99,99 €) |
| 1004 | 1 × 2990 = **2990** | nein | 490 | **3480** (34,80 €) |

### ereignisse (eine erfundene Test-Sitzung)

| id | zeitpunkt | ereignis | seite | sitzung | produkt_id | menge | wert_cent | anzahl_artikel | variante |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 04.12.2026, 10:00 | page_view | /produkte.html | 6f1c…e2a9 | – | – | – | – | b |
| 2 | 04.12.2026, 10:00 | view_item | /produkt.html | 6f1c…e2a9 | 5 | – | 2990 | – | b |
| 3 | 04.12.2026, 10:00 | add_to_cart | /produkt.html | 6f1c…e2a9 | 5 | 1 | 2990 | – | b |
| 4 | 04.12.2026, 10:00 | view_cart | /warenkorb.html | 6f1c…e2a9 | – | – | 2990 | 1 | b |
| 5 | 04.12.2026, 10:00 | purchase | /kasse.html | 6f1c…e2a9 | – | – | 2990 | 1 | b |

Nachgerechnet: Augenpflege 1 × 2990 Cent = Warenwert 2990, vom Warenkorb bis zur Bestellung gleich. Die 490 Cent Versand zählen nicht mit. (Welche Bestellung das war, steht absichtlich nirgends.)
`page_view` gibt es auf jeder Seite; hier ist zur Übersicht nur der erste gezeigt. Alle Zeiten stehen auf der vollen Stunde, weil die Datenbank sie abrundet.
Alle Einträge des Besuchs tragen dieselbe Fassung (`b`): Der Besuch hat die Produktseite mit dem Versandvorteil gesehen. Vor dem A/B-Test wäre `variante` leer.

## Bewusst weggelassen

- **Mehrwertsteuer:** Alle Preise enthalten die MwSt. bereits; sie wird nicht extra gespeichert.
- **Geburtsdatum, Telefon, Land:** werden nicht gebraucht (Datenminimierung).
- **Warenkorb:** bleibt im Browser; erst die Bestellung kommt in die Datenbank.
- **Passwörter und Zahlungsdaten:** nie in diesen Tabellen.

## Offene Fragen

1. ~~**Geburtsdatum in der Kasse:** Das freiwillige Feld in `kasse.html` passt nicht zur Datenminimierung. Ganz entfernen?~~ → entschieden am 08.12.2026: Feld entfernt (`kasse.html`, `js/kasse.js`, Satz in `datenschutz.html`). An der Datenbank ändert sich nichts, es wurde nie gespeichert.
2. **Kunde möchte sein Konto löschen:** Löschen ist verhindert, solange Bestellungen existieren. Wie lange müssen Bestellungen aufbewahrt werden, und was passiert danach? Das gilt jetzt auch für **Gastbestellungen** mit Namen, Adresse und E-Mail. (Im echten Shop mit der Steuerberatung und der Datenschutzerklärung klären.)
3. ~~Bestellen über die Website~~ → geplant als Funktion `bestellung_anlegen` (siehe oben).
4. **Status ändern durch den Admin** (z. B. „versendet“): stand früher in der Matrix, ist aber noch nicht umgesetzt.
5. ~~**Statistik:** Die Tabelle für Ereignisse kommt dazu, ohne Bezug zu Kunden.~~ → Entwurf: Tabelle `ereignisse` (siehe oben), ohne Konto-ID und ohne Bestellnummer.
6. **Längenregel für Name und Adresse:** Der Trigger kürzt Namen beim Registrieren auf 100 Zeichen. Ändert jemand sein Profil danach, gibt es noch keine Höchstlänge. Eine Prüfregel (z. B. höchstens 100 Zeichen) in `profiles` ergänzen?
7. ~~Rechnungs- und Lieferadresse~~ → entschieden: eigene Spalten `rechnung_…` in `bestellungen`.
8. **Schutz vor Bots:** Die Bremse in `bestellung_anlegen` reicht für den Demo-Shop. Ein echter Shop bräuchte einen eigenen Server mit CAPTCHA und Zugriffsbegrenzung.
9. **Bestätigungs-E-Mail:** Wird nicht verschickt (Demo). Ein echter Shop bräuchte dafür einen E-Mail-Dienst.
10. ~~**Statistik, Missbrauchsschutz:** Reichen erlaubte Namen und Höchstwerte?~~ → entschieden nach der Angreifer-Prüfung: strenge Zeichenregeln für `seite` und `sitzung`, Zeit auf die volle Stunde, Tagesgrenze 10 000 (siehe `ereignisse`). Mehr Schutz ginge nur mit eigenem Server.
11. ~~**Statistik, Löschen nach 30 Tagen:** Erlaubt der Supabase-Tarif einen Datenbank-Job?~~ → ja, Supabase Cron (`pg_cron`) gibt es auch im kostenlosen Tarif; Job läuft stündlich (siehe `ereignisse`).
12. **Statistik, Bonus-Ereignis:** Welche zusätzliche Zählung kommt dazu (z. B. Beginn der Kasse)? Erst hier eintragen, dann Prüfregel erweitern (Schritt 12).
13. ~~**A/B-Test:** Neue Spalte `ereignisse.variante` und Funktion `ab_test_auswerten()`?~~ → freigegeben am 07.12.2026, umgesetzt in `supabase/schema.sql` (Test: `supabase/test_ab_test.sql`).
14. ~~**Chat-Protokoll:** Neue Tabelle `chat_protokoll` mit Löschen in zwei Stufen (Texte 30 Tage, Zeile 12 Monate) und Tagesgrenze 1 000 Antworten?~~ → freigegeben am 09.12.2026, umgesetzt in `supabase/chat_protokoll.sql`.
15. ~~**FAQ-Tabelle:** Neue Tabelle `faq` als Wissen für den Chat-Assistenten?~~ → freigegeben
    am 10.12.2026, umgesetzt in `supabase/faq.sql`. Entschieden:
    a) `fragen.html` zeigt weiter **festen Text** (funktioniert ohne Datenbank); bei Änderungen
       beide Stellen pflegen.
    b) **11. Frage** „Wie kann ich bezahlen?“ kommt in die Tabelle **und** in `fragen.html`
       (Bereich Bestellung und Versand): „An der Kasse kannst du zwischen Rechnung und Vorkasse
       (Überweisung) wählen. Im Demo-Shop wird nichts bezahlt.“ Danach kann auch die Bezahl-Zeile
       aus der Systemanweisung raus.
    c) Pflege **nur im Supabase-Dashboard**, kein Schreibrecht für die Website.
    **a) und c) geändert durch Frage 19 (CMS).**
16. ~~**Kontaktanfragen:** Neue Tabelle `kontaktanfragen`?~~ **Erledigt 10.12.2026:**
    Tabelle freigegeben. Löschfrist **90 Tage**, Name **freiwillig**, Grenzen **3 je
    Gespräch** und **50 pro Tag**.
17. ~~**Antwortvorschlag:** Neue Spalte `chat_protokoll.art`?~~ **Erledigt 10.12.2026:**
    freigegeben (`chat` / `vorschlag`), Texte bei Vorschlägen leer, Anliegen maskiert und
    ohne Name und E-Mail an Claude, umgesetzt in `supabase/chat_protokoll.sql` (Teil 1b).
18. ~~**Antwort per E-Mail (Bonus 3):** Darf die Funktion `chat` `antwort_text`,
    `beantwortet_am` und `status` schreiben?~~ **Freigegeben 11.12.2026:** ja, nur einmal je
    Anfrage, höchstens 20 Mails pro Tag, nur an Adressen aus `TEST_EMPFAENGER`;
    `antwort_text` 1 bis 3000 Zeichen. Umsetzung in `supabase/kontaktanfragen.sql` (Teil 2b).
19. ~~**CMS für die häufigen Fragen (Tag 56):** Darf der Admin die Tabelle
    `faq` in `verwaltung.html` pflegen?~~ **Freigegeben 14.12.2026** (Details im Abschnitt `faq`):
    a) Admin darf alle Zeilen lesen, anlegen und ändern, **nicht löschen**; `aktiv` heißt jetzt
       „veröffentlicht“.
    b) Neue Spalten `link_ziel` und `link_text` (freiwillig, nur eigene Seiten aus fester Liste)
       für „Mehr dazu: …“ unter der Antwort.
    c) `fragen.html` zeigt nur noch die Datenbank-Fassung; der feste Text entfällt
       (ersetzt 15 a). Pflege nicht mehr nur im Dashboard (ersetzt 15 c).
    d) `faq.sql` überschreibt beim erneuten Lauf keine CMS-Änderungen mehr.
    Umgesetzt in `supabase/faq.sql` (Teil 1b und 2b), Test `supabase/test_faq_cms.sql`
    (15 von 15 ok am 14.12.2026); Oberfläche: `verwaltung.html` + `js/verwaltung-faq.js`,
    Anzeige: `fragen.html` + `js/fragen.js`.
20. ~~**Kundenfragen in der Verwaltung (Plan: `chat-fragen-plan.md`):** Darf der Admin
    die Fragen aus `chat_protokoll` in `verwaltung.html` sehen?~~ **Freigegeben 15.12.2026:**
    a) **Keine Änderung an der Tabelle** `chat_protokoll`: keine neue Spalte, keine neue RLS-Regel,
       keine Tabellenrechte. Die Website bleibt ohne jedes Recht auf die Tabelle.
    b) Neue **Funktion `chat_fragen_lesen()`** (Datei `supabase/chat_fragen.sql`), gleiches Muster
       wie `chat_auswerten()`: `security definer`, `set search_path = ''`, `stable`;
       **erste Zeile** prüft `ist_admin()`, sonst Abbruch mit „Nur für Admins.“
    c) **Herausgegeben werden nur:** `erstellt_am`, `gespraech_id` **gekürzt auf 8 Zeichen**,
       `frage_nr`, `seite`, `geraet`, `status`, `frage_text`. **Nicht:** `antwort_text`, Kosten,
       Tokens, Modell, Fehlercode, die volle Gesprächs-ID.
    d) **Nur** Zeilen mit `art = 'chat'` und `frage_text is not null` (also höchstens 30 Tage alt,
       danach leert der Lösch-Job den Text); neueste zuerst, **höchstens 50**.
    e) **Rechte:** `revoke all … from public, anon, authenticated`, danach `grant execute … to
       authenticated` (die Funktion selbst lässt nur den Admin durch). Besucher und Kunden: nichts.
    f) **Nur lesen:** Die Funktion ändert und löscht nichts. Löschfristen bleiben unverändert
       (Texte 30 Tage, Zeilen 12 Monate).
    g) Nachgezogen am 15.12.2026: Rollen-Matrix (Zeile `chat_protokoll`), Abschnitt
       `chat_protokoll` („Lesen“), Stand-Datum oben. Umsetzung folgt in `supabase/chat_fragen.sql`.

### Erledigt (03.12.2026)

- **Bestellen als Gast:** `kunden_id` darf leer sein, neue Spalten `email` und `rechnung_…`, Bestellungen nur über die Funktion `bestellung_anlegen` (Preise, Versand und Summe rechnet die Datenbank).
- **Adresse aus Registrierung und Kasse** ins Profil (siehe `profiles`).

### Erledigt (02.12.2026)

- **Inhaltsstoffe:** eigene Tabelle `produkt_inhaltsstoffe` statt `jsonb`-Spalte.
- **Rolle (kunde / admin):** Spalte `rolle` in `profiles`, Standard: kunde; vergeben nur im SQL Editor.
- **`kunden` heißt jetzt `profiles`**, Name und Adresse dürfen leer sein (Profil entsteht schon beim Registrieren).
