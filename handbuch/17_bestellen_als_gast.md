# 17. Bestellen als Gast (Tag 49, Bonus)

[← Verwaltung, Prüfen und Veröffentlichen](16_verwaltung_und_veroeffentlichen.md) · [Übersicht](README.md) · [Statistik →](18_statistik.md)

## Die Idee

Bisher hat die Kasse nur eine Demo-Bestätigung mit erfundener Nummer gezeigt. Gespeichert wurde
nichts. Jetzt landet jede Bestellung als **Testbestellung in der Datenbank**, und zwar auch dann,
wenn jemand **kein Kundenkonto** hat (Gast).

| Wer bestellt? | Was wird gespeichert? |
|---|---|
| Gast | Bestellung mit E-Mail, Rechnungs- und Lieferadresse, ohne Kundennummer |
| angemeldet | dasselbe, plus Kundennummer; Name und Adresse zusätzlich im Profil (Kapitel 15) |

Verschickt und bezahlt wird weiterhin nichts. Es ist ein Demo-Shop, und es gibt keine
Bestätigungs-E-Mail.

## Die schwierige Frage: Wie darf ein Gast schreiben?

Ein Gast hat keinen Login. Für die Datenbank ist er „irgendwer aus dem Internet“ (Rolle `anon`).
Würden wir `anon` erlauben, direkt in `bestellungen` zu schreiben, könnte jeder:

- einen eigenen Preis mitschicken (1 Cent statt 29,90 €),
- eine fremde Kundennummer eintragen,
- tausende Bestellungen auf einmal anlegen.

Die Lösung ist eine **einzige Tür**: Niemand schreibt direkt in die Tabellen. Bestellungen entstehen
nur über die Datenbank-Funktion `bestellung_anlegen`. Sie prüft alles und rechnet selbst.

```
Kasse (Browser)                         Datenbank (Supabase)
───────────────                         ────────────────────
Produkt-Nr. + Menge  ─┐
E-Mail                │   rpc(...)      bestellung_anlegen
Rechnungsadresse      ├──────────────→    1. prüfen (8 Prüfungen)
Lieferadresse / null  │                   2. Preise aus "produkte" holen
Zahlungsart          ─┘                   3. Versand und Summe rechnen
                                          4. Bestellung + Positionen speichern
Bestätigung  ←─────────────────────────   Antwort: Bestellnummer + Summe
```

Der Browser schickt **keine** Preise, keine Summe und keine Kundennummer.

## Zuerst das Datenmodell

Wie immer stand die Änderung zuerst in `datenmodell.md` und auf der Übersichtsseite
`dokumentation/datenmodell.html`. Erst nach der Abstimmung kam das SQL.

- `bestellungen.kunden_id` darf jetzt **leer** sein. Leer bedeutet: Gastbestellung.
  Im ER-Diagramm wird die Linie zu `profiles` deshalb von „genau eins“ zu „keins oder eins“.
- Neue Spalten `email` und `rechnung_vorname` … `rechnung_ort`, alle Pflicht. Sie sind eine
  **Kopie beim Kauf**, wie die Lieferadresse. Bei Gästen gibt es kein Profil, aus dem man sie später
  holen könnte.
- Neuer Abschnitt „Funktion `bestellung_anlegen`“ mit allen Prüfungen und ihren Grenzen.

## Das SQL (`supabase/schema.sql`)

**Teil 1g: die vorhandene Tabelle ändern.** `create table if not exists` ändert eine Tabelle, die
es schon gibt, **nicht**. Darum stehen die Änderungen als `alter table` da, und jede Zeile darf
mehrfach laufen:

```sql
alter table public.bestellungen alter column kunden_id drop not null;
alter table public.bestellungen add column if not exists email text;
-- ... rechnung_vorname bis rechnung_ort, danach "set not null" und Prüfregeln
```

**Teil 7: die Funktion.** Die wichtigsten Zeilen:

```sql
create or replace function public.bestellung_anlegen(
  warenkorb jsonb, email_adresse text, rechnungsadresse jsonb,
  lieferadresse jsonb, zahlungsweise text)
returns jsonb
language plpgsql
security definer          -- darf schreiben, obwohl der Aufrufer es nicht darf
set search_path = ''      -- nur ausdrücklich genannte Tabellen (public.…), Schutz vor Tricks
```

| Nr. | Prüfung |
|---|---|
| 1 | Warenkorb: 1 bis 20 Produkte, jede Menge 1 bis 10, kein Produkt doppelt |
| 2 | nur aktive Produkte, die es gibt |
| 3 | Preise aus `produkte.preis_cent`; Versand 4,90 €, ab 79 € frei |
| 4 | E-Mail in der Form etwas@etwas.etwas |
| 5 | Namen und Adressen ausgefüllt, höchstens 100 Zeichen, PLZ 5 Ziffern (Hilfsfunktion `bestellangabe`) |
| 6 | Zahlungsart nur `rechnung` oder `vorkasse` |
| 7 | Kundennummer aus dem Login (`auth.uid()`), bei Gästen leer |
| 8 | Bremse: höchstens 5 Bestellungen pro E-Mail und Stunde, 50 Gastbestellungen pro Tag |

Schlägt eine Prüfung fehl, meldet die Funktion einen deutschen Satz (`raise exception`). Die
Datenbank nimmt dann **alles** zurück, nichts bleibt halb gespeichert.

**Rechte:** Nur `anon` und `authenticated` dürfen die Funktion aufrufen (`grant execute`). Auf die
Tabellen selbst hat niemand ein Schreibrecht.

> **Achtung, Versandregel an zwei Stellen:** in `js/warenkorb.js` (nur zur Anzeige) und in
> `bestellung_anlegen` (maßgeblich). Bei einer Änderung beide anpassen.

## Testen im SQL Editor (`supabase/test_bestellung.sql`)

Das Testskript tut so, als wäre es ein Besucher ohne Login (`set local role anon`), und probiert
7 Dinge aus: direkt schreiben, lesen, Menge 11, falsche E-Mail, Hilfsfunktion, eine richtige
Gastbestellung mit falschem Preis und schließlich, was wirklich gespeichert wurde.

**Das Ergebnis erscheint als rote Fehlermeldung, und das ist gewollt.** Am Ende löst der Test
absichtlich einen Fehler aus. Dadurch nimmt die Datenbank alles zurück, und keine Test-Bestellung
bleibt übrig. Ergebnis bei uns: 7 × „ok“, und Test 6 ergab 3480 Cent statt 1 Cent.

Kleiner Nebeneffekt: Die Bestellnummer, die der Test benutzt hat, ist verbraucht. Die Nummern haben
dann eine Lücke (z. B. 1001 fehlt). Das ist harmlos.

## Die Kasse (`js/kasse.js`, Abschnitt 3)

```js
const antwort = await holeKontoVerbindung().rpc("bestellung_anlegen", {
  warenkorb: warenkorb,                 // [{ produkt_id: 5, menge: 1 }]
  email_adresse: angaben.email,
  rechnungsadresse: rechnungsadresse,
  lieferadresse: lieferadresse,         // null = wie Rechnungsadresse
  zahlungsweise: ZAHLUNGSARTEN[angaben.zahlungText]   // "Rechnung" -> "rechnung"
});
if (antwort.error) throw antwort.error;
```

- **`rpc`** heißt „ruf eine Funktion in der Datenbank auf“. Ist jemand angemeldet, schickt
  supabase-js den Login-Ausweis automatisch mit, und die Funktion erkennt die Kundennummer selbst.
- **Erfolg:** Warenkorb leeren, Bestätigung mit der **echten Bestellnummer** und der Summe aus der
  Datenbank zeigen.
- **Fehler:** Unter dem Button erscheint eine Meldung, Warenkorb und Eingaben bleiben. Meldungen
  unserer Funktion (Code `P0001`) werden direkt angezeigt, z. B. „Bitte wähle je Produkt eine
  Menge von 1 bis 10.“
- **Doppelklick:** Während gesendet wird, ist der Button gesperrt („Bestellung wird gesendet …“).
- Das **Geburtsdatum** wird nicht mitgeschickt (Datenminimierung). Seit 08.12.2026 fragt die Kasse
  es gar nicht mehr ab.
- Die Texte auf Kasse und Warenkorb sagen jetzt ehrlich: „… wird nichts verschickt und nichts
  bezahlt. Deine Bestellung wird als Testbestellung gespeichert, bitte verwende deshalb nur
  erfundene Angaben.“ (Seit 09.12.2026 mit „du“, siehe Kapitel 21.)

## Die Verwaltung

Die Tabelle „Bestellungen“ hat eine neue Spalte **„Bestellt als“**:

```js
b.kunden_id ? "Kundenkonto" : "Gast",   // keine Kundennummer = Gastbestellung
```

## Grenzen (ehrlich gesagt)

- Die Bremse hält Unfug und einfache Skripte auf, aber **keinen gezielten Angriff** mit vielen
  wechselnden E-Mail-Adressen. Ein echter Shop bräuchte einen eigenen Server mit Bot-Schutz
  (CAPTCHA) und Zugriffsbegrenzung.
- Ein Gast kann seine Bestellung später **nicht** abrufen. Die Datenbank gibt Bestellungen nur an
  angemeldete Besitzer und an den Admin heraus.
- Es gibt **keine Bestätigungs-E-Mail** (offene Frage 9 in `datenmodell.md`).
- In einem echten Shop wären vollständige Datenschutzhinweise Pflicht, denn hier werden E-Mail und
  Adresse gespeichert.

## So testen Sie es selbst

1. **Strg + F5** auf der Kasse.
2. Abgemeldet etwas in den Warenkorb legen, „Beispieldaten einfügen“, abschicken: Bestellnummer wie
   1003, Text „als Gast, ohne Kundenkonto“, Warenkorb leer.
3. Angemeldet dasselbe: neue Nummer, dazu „Dein Name und deine Adresse sind in deinem Kundenkonto
   gespeichert“.
4. Als Admin unter „Verwaltung“: eine Bestellung mit **Gast**, eine mit **Kundenkonto**.
5. `supabase/test_bestellung.sql` im SQL Editor: 7 × „ok“ in der roten Meldung.

## Fragen zum Üben

- Warum schickt die Kasse Produktnummer und Menge, aber **keinen Preis**?
- Was bedeutet `security definer`, und warum braucht die Funktion es?
- Warum darf `anon` die Funktion aufrufen, aber nicht direkt in `bestellungen` schreiben?
- Warum stehen E-Mail und Rechnungsadresse in der Bestellung, obwohl sie bei Kunden auch im Profil
  stehen?
- Warum ist die rote Meldung beim SQL-Test ein gutes Zeichen?

[← Verwaltung, Prüfen und Veröffentlichen](16_verwaltung_und_veroeffentlichen.md) · [Übersicht](README.md) · [Statistik →](18_statistik.md)
