# Datenmodell Alma Pure (Demo-Shop)

Stand: 03.12.2026 · Tag 49 · Bauplan für die Datenbank in Supabase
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
| `bestellungen` | wer wann was bezahlt, Versand, Summe, Lieferadresse | `id` (Bestellnummer ab 1001) |
| `bestellpositionen` | welches Produkt in welcher Menge zu welchem Preis | `bestellung_id` + `produkt_id` |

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
- **Neu (03.12.2026):** Bestellt eine **angemeldete** Person, speichert die Kasse Vor- und Nachname und die Rechnungsadresse in ihrem Profil (genau die sechs Spalten, die eine angemeldete Person ändern darf). Bei der nächsten Bestellung ist alles schon ausgefüllt, auch bei Testkonten, die im Supabase-Dashboard ohne Namen angelegt wurden. Keine neuen Spalten, keine neuen Rechte. Die abweichende Lieferadresse wird nicht im Profil gespeichert. Von **Gästen** (ohne Konto) wird nichts gespeichert (Datenminimierung).
- Namen können beliebige Zeichen enthalten, auch HTML. Die Website zeigt sie deshalb immer mit `textContent` an, nie mit `innerHTML`.
- Name und Adresse sind hier **keine Pflichtfelder**: Beim Registrieren ist die Adresse freiwillig. Pflicht ist sie erst in der Kasse und in der Bestellung (`liefer_…`).
- Die **Rolle** steht nur hier und wird nur im SQL Editor von Supabase vergeben. Angemeldete dürfen nur Name und Adresse ändern, nie die Rolle.
- **Nicht** in dieser Tabelle: E-Mail und Passwort (verwaltet der Login-Dienst, Passwort nur als Hashwert), Geburtsdatum (wird nicht gebraucht), Land (Lieferung nur innerhalb Deutschlands).

### bestellungen

| Spalte | Datentyp | Regel | Beispiel |
|---|---|---|---|
| `id` | bigint | **Primärschlüssel**; fortlaufend ab 1001 | 1001 |
| `kunden_id` | uuid | Fremdschlüssel → `profiles.id`; Pflichtfeld; Löschen des Profils wird verhindert | 3f8c…0f47 |
| `bestellt_am` | timestamptz | Standard: jetzt | 28.11.2026, 10:15 Uhr |
| `status` | text | nur `eingegangen`, `versendet`, `storniert`; Standard: eingegangen | eingegangen |
| `zahlungsart` | text | Pflichtfeld; nur `rechnung`, `vorkasse` | rechnung |
| `liefer_vorname` | text | Pflichtfeld; Kopie beim Kauf | Erika |
| `liefer_nachname` | text | Pflichtfeld; Kopie beim Kauf | Beispiel |
| `liefer_strasse` | text | Pflichtfeld; Kopie beim Kauf | Musterweg |
| `liefer_hausnummer` | text | Pflichtfeld; Kopie beim Kauf | 3a |
| `liefer_plz` | text | Pflichtfeld; genau 5 Ziffern; Kopie beim Kauf | 01099 |
| `liefer_ort` | text | Pflichtfeld; Kopie beim Kauf | Dresden |
| `versand_cent` | integer | mindestens 0; Versand beim Kauf | 0 |
| `gesamt_cent` | integer | mindestens 0; Warenwert plus Versand | 8780 |

- **Versandregel** (aus `js/warenkorb.js`): 4,90 € pro Bestellung, ab 79,00 € Warenwert versandkostenfrei. Die Regel selbst steht nicht in der Datenbank, nur ihr Ergebnis in jeder Bestellung.

### bestellpositionen

| Spalte | Datentyp | Regel | Beispiel |
|---|---|---|---|
| `bestellung_id` | bigint | **Primärschlüssel** (zusammen mit `produkt_id`); Fremdschlüssel → `bestellungen.id`; Bestellung wird gelöscht → Positionen werden mitgelöscht | 1001 |
| `produkt_id` | integer | **Primärschlüssel** (zusammen mit `bestellung_id`); Fremdschlüssel → `produkte.id`; Löschen des Produkts wird verhindert | 2 |
| `menge` | integer | 1 bis 10 (wie im Warenkorb) | 1 |
| `einzelpreis_cent` | integer | mindestens 0; Preis beim Kauf, übernommen aus `produkte`, nicht aus dem Browser | 4490 |

## Bewusste Ausnahmen (Denormalisierung)

Was sich ändern darf, steht einmal. Was **zum Zeitpunkt des Kaufs** galt, wird in der Bestellung festgehalten, wie auf einem Beleg:

1. **Preis beim Kauf** (`einzelpreis_cent`): Ändert sich der Produktpreis, bleibt die alte Bestellung richtig.
2. **Versand und Summe** (`versand_cent`, `gesamt_cent`): Ändert sich die Versandregel, bleibt die alte Summe richtig.
3. **Lieferadresse** (`liefer_…`): Zieht die Kundin um, zeigt die alte Bestellung weiter die Adresse, an die geliefert wurde.

## Beziehungen und Löschregeln

| Von | Nach | Art | Wenn das Ziel gelöscht wird … |
|---|---|---|---|
| `profiles.id` | `auth.users.id` (Login-Konto) | 1 : 1 | **Kaskade**: Profil wird mitgelöscht (klappt nur ohne Bestellungen, siehe nächste Zeile) |
| `bestellungen.kunden_id` | `profiles.id` | n : 1 | **verhindern**, solange Bestellungen existieren |
| `bestellpositionen.bestellung_id` | `bestellungen.id` | n : 1 | **Kaskade**: Positionen werden mitgelöscht |
| `bestellpositionen.produkt_id` | `produkte.id` | n : 1 | **verhindern**; stattdessen `aktiv = falsch` |
| `set_inhalte.set_id` | `produkte.id` | n : 1 | **Kaskade**: Set-Einträge werden mitgelöscht |
| `set_inhalte.produkt_id` | `produkte.id` | n : 1 | **verhindern** |
| `produkt_inhaltsstoffe.produkt_id` | `produkte.id` | n : 1 | **Kaskade**: Inhaltsstoffe werden mitgelöscht |

Zwei n : m-Beziehungen werden über Zwischentabellen aufgelöst:
- Bestellungen ↔ Produkte über `bestellpositionen`
- Sets ↔ Produkte über `set_inhalte`

## ER-Diagramm (Krähenfuß-Notation)

```mermaid
erDiagram
    profiles ||--o{ bestellungen : "gibt auf"
    bestellungen ||--|{ bestellpositionen : "enthält"
    produkte ||--o{ bestellpositionen : "steckt in"
    produkte ||--o{ set_inhalte : "ist Set mit"
    produkte ||--o{ set_inhalte : "steckt in Set"
    produkte ||--o{ produkt_inhaltsstoffe : "hat"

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
        uuid kunden_id FK
        timestamptz bestellt_am
        text status "eingegangen, versendet, storniert"
        text zahlungsart "rechnung, vorkasse"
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
```

### Die Linien in beide Richtungen gelesen

| Linie | Von links gelesen | Von rechts gelesen |
|---|---|---|
| profiles – bestellungen | Ein Profil gibt **keine oder viele** Bestellungen auf. | Jede Bestellung gehört zu **genau einem** Profil. |
| bestellungen – bestellpositionen | Eine Bestellung hat **eine oder viele** Positionen. | Jede Position gehört zu **genau einer** Bestellung. |
| produkte – bestellpositionen | Ein Produkt steckt in **keiner oder vielen** Positionen. | Jede Position nennt **genau ein** Produkt. |
| produkte – set_inhalte („ist Set mit“) | Ein Produkt hat **keine oder viele** Set-Einträge (nur Sets haben welche). | Jeder Set-Eintrag gehört zu **genau einem** Set. |
| produkte – set_inhalte („steckt in Set“) | Ein Produkt steckt in **keinem oder vielen** Sets. | Jeder Set-Eintrag nennt **genau ein** enthaltenes Produkt. |
| produkte – produkt_inhaltsstoffe | Ein Produkt hat **keinen oder viele** Inhaltsstoffe (das Set hat keine eigenen). | Jeder Eintrag gehört zu **genau einem** Produkt. |

**Legende der Linienenden:** `||` genau eins · `o|` keins oder eins · `|{` eins oder viele · `o{` keins oder viele.
Am Kasten steht das Höchstens, davor das Mindestens.

## Wer darf was? (Rollen-Matrix, umgesetzt in `supabase/schema.sql`)

| Tabelle | Besucher ohne Login | Kunde (angemeldet) | Admin |
|---|---|---|---|
| `produkte` | aktive lesen | aktive lesen | alle lesen, anlegen, ändern (nicht löschen) |
| `set_inhalte` | lesen (nur zu aktiven Produkten) | ebenso | alle lesen, anlegen, ändern, löschen |
| `produkt_inhaltsstoffe` | lesen (nur zu aktiven Produkten) | ebenso | alle lesen, anlegen, ändern, löschen |
| `profiles` | – | eigenes lesen; nur Name und Adresse ändern | alle lesen |
| `bestellungen` | – | eigene lesen | alle lesen |
| `bestellpositionen` | – | eigene lesen | alle lesen |

- **RLS** (Row Level Security, Zeilen-Schutz) ist auf allen Tabellen eingeschaltet: Ohne passende Regel sieht niemand eine Zeile.
- Die Rechte werden **ausdrücklich** mit `grant` vergeben, vorher nimmt `revoke` alle Standardrechte weg. Das Ändern im Profil ist **spaltengenau** erlaubt (nur `vorname`, `nachname`, `strasse`, `hausnummer`, `plz`, `ort`).
- **Admin** ist, wer in `profiles.rolle` den Wert `admin` hat. Vergeben wird die Rolle nur im SQL Editor.
- **Bestellen** (Bestellung und Positionen anlegen) kommt in einem späteren Schritt über eine eigene Datenbank-Funktion, die die Preise aus `produkte` nimmt, nicht aus dem Browser. Bis dahin darf niemand über die Website Bestellungen anlegen.
- Produkte werden nie gelöscht, sondern mit `aktiv = falsch` ausgeblendet.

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

Lieferadresse jeweils wie im Kundenprofil zum Zeitpunkt des Kaufs.

### bestellpositionen

| bestellung_id | produkt_id | menge | einzelpreis_cent |
|---|---|---|---|
| 1001 | 2 | 1 | 4490 |
| 1001 | 4 | 1 | 4290 |
| 1002 | 5 | 2 | 2990 |
| 1003 | 7 | 1 | 9999 |

### Nachgerechnet

| Bestellung | Warenwert | ab 79,00 €? | Versand | Gesamt |
|---|---|---|---|---|
| 1001 | 4490 + 4290 = **8780** | ja | 0 | **8780** (87,80 €) |
| 1002 | 2 × 2990 = **5980** | nein | 490 | **6470** (64,70 €) |
| 1003 | 1 × 9999 = **9999** | ja | 0 | **9999** (99,99 €) |

## Bewusst weggelassen

- **Mehrwertsteuer:** Alle Preise enthalten die MwSt. bereits; sie wird nicht extra gespeichert.
- **Geburtsdatum, Telefon, Land:** werden nicht gebraucht (Datenminimierung).
- **Warenkorb:** bleibt im Browser; erst die Bestellung kommt in die Datenbank.
- **Passwörter und Zahlungsdaten:** nie in diesen Tabellen.

## Offene Fragen

1. **Geburtsdatum in der Kasse:** Das freiwillige Feld in `kasse.html` passt nicht zur Datenminimierung. Entfernen?
2. **Kunde möchte sein Konto löschen:** Löschen ist verhindert, solange Bestellungen existieren. Wie lange müssen Bestellungen aufbewahrt werden, und was passiert danach? (Im echten Shop mit der Steuerberatung klären.)
3. **Bestellen über die Website:** Eigene Datenbank-Funktion, die Preise, Versand und Summe selbst berechnet. Kommt in einem späteren Schritt.
4. **Status ändern durch den Admin** (z. B. „versendet“): stand früher in der Matrix, ist aber noch nicht umgesetzt.
5. **Statistik:** Die Tabelle für Ereignisse kommt am Donnerstag dazu, ohne Bezug zu Kunden.
6. **Längenregel für Name und Adresse:** Der Trigger kürzt Namen beim Registrieren auf 100 Zeichen. Ändert jemand sein Profil danach, gibt es noch keine Höchstlänge. Eine Prüfregel (z. B. höchstens 100 Zeichen) in `profiles` ergänzen?
7. **Rechnungs- und Lieferadresse:** Die Kasse fragt ab 03.12.2026 eine Rechnungsadresse und auf Wunsch eine abweichende Lieferadresse ab. `bestellungen` speichert bisher nur die Lieferadresse (`liefer_…`). Soll die Rechnungsadresse zusätzlich in der Bestellung festgehalten werden (eigene Spalten `rechnung_…`)? Klären, sobald Bestellen über die Website kommt (Frage 3).

### Erledigt (02.12.2026)

- **Inhaltsstoffe:** eigene Tabelle `produkt_inhaltsstoffe` statt `jsonb`-Spalte.
- **Rolle (kunde / admin):** Spalte `rolle` in `profiles`, Standard: kunde; vergeben nur im SQL Editor.
- **`kunden` heißt jetzt `profiles`**, Name und Adresse dürfen leer sein (Profil entsteht schon beim Registrieren).
