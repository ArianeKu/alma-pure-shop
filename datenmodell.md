# Datenmodell Alma Pure (Demo-Shop)

Stand: 01.12.2026 · Tag 47 · Bauplan für die Datenbank (ab Tag 48 in Supabase)

> Alle Personen, Adressen und Bestellungen in diesem Dokument sind **erfunden** (Testdaten).
> Änderungen am Datenmodell werden **zuerst hier** eingetragen, erst danach in der Datenbank.

## Überblick

| Tabelle | Was sie speichert | Primärschlüssel |
|---|---|---|
| `produkte` | alle Produkte des Shops, auch das Set | `id` (Artikelnummer aus `produkte.js`) |
| `set_inhalte` | welche Produkte in einem Set stecken | `set_id` + `produkt_id` |
| `kunden` | Name und Adresse der Kundinnen und Kunden | `id` (ab Tag 48 die ID aus dem Login) |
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

### kunden

| Spalte | Datentyp | Regel | Beispiel |
|---|---|---|---|
| `id` | uuid | **Primärschlüssel**; ab Tag 48 dieselbe ID wie das Login-Konto | 3f8c2b1e-7a4d-4c9e-9b2f-5d6e8a1c0f47 |
| `vorname` | text | Pflichtfeld | Erika |
| `nachname` | text | Pflichtfeld | Beispiel |
| `strasse` | text | Pflichtfeld | Musterweg |
| `hausnummer` | text | Pflichtfeld; Text wegen „3a“ | 3a |
| `plz` | text | Pflichtfeld; genau 5 Ziffern | 01099 |
| `ort` | text | Pflichtfeld | Dresden |
| `erstellt_am` | timestamptz | Standard: jetzt | wird automatisch gesetzt |

- **Nicht** in dieser Tabelle: E-Mail und Passwort (verwaltet der Login-Dienst, Passwort nur als Hashwert), Geburtsdatum (wird nicht gebraucht), Land (Lieferung nur innerhalb Deutschlands).

### bestellungen

| Spalte | Datentyp | Regel | Beispiel |
|---|---|---|---|
| `id` | bigint | **Primärschlüssel**; fortlaufend ab 1001 | 1001 |
| `kunden_id` | uuid | Fremdschlüssel → `kunden.id`; Pflichtfeld; Löschen des Kunden wird verhindert | 3f8c…0f47 |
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
| `bestellungen.kunden_id` | `kunden.id` | n : 1 | **verhindern**, solange Bestellungen existieren |
| `bestellpositionen.bestellung_id` | `bestellungen.id` | n : 1 | **Kaskade**: Positionen werden mitgelöscht |
| `bestellpositionen.produkt_id` | `produkte.id` | n : 1 | **verhindern**; stattdessen `aktiv = falsch` |
| `set_inhalte.set_id` | `produkte.id` | n : 1 | **Kaskade**: Set-Einträge werden mitgelöscht |
| `set_inhalte.produkt_id` | `produkte.id` | n : 1 | **verhindern** |

Zwei n : m-Beziehungen werden über Zwischentabellen aufgelöst:
- Bestellungen ↔ Produkte über `bestellpositionen`
- Sets ↔ Produkte über `set_inhalte`

## ER-Diagramm (Krähenfuß-Notation)

```mermaid
erDiagram
    kunden ||--o{ bestellungen : "gibt auf"
    bestellungen ||--|{ bestellpositionen : "enthält"
    produkte ||--o{ bestellpositionen : "steckt in"
    produkte ||--o{ set_inhalte : "ist Set mit"
    produkte ||--o{ set_inhalte : "steckt in Set"

    kunden {
        uuid id PK
        text vorname
        text nachname
        text strasse
        text hausnummer
        text plz "genau 5 Ziffern"
        text ort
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
```

### Die Linien in beide Richtungen gelesen

| Linie | Von links gelesen | Von rechts gelesen |
|---|---|---|
| kunden – bestellungen | Ein Kunde gibt **keine oder viele** Bestellungen auf. | Jede Bestellung gehört zu **genau einem** Kunden. |
| bestellungen – bestellpositionen | Eine Bestellung hat **eine oder viele** Positionen. | Jede Position gehört zu **genau einer** Bestellung. |
| produkte – bestellpositionen | Ein Produkt steckt in **keiner oder vielen** Positionen. | Jede Position nennt **genau ein** Produkt. |
| produkte – set_inhalte („ist Set mit“) | Ein Produkt hat **keine oder viele** Set-Einträge (nur Sets haben welche). | Jeder Set-Eintrag gehört zu **genau einem** Set. |
| produkte – set_inhalte („steckt in Set“) | Ein Produkt steckt in **keinem oder vielen** Sets. | Jeder Set-Eintrag nennt **genau ein** enthaltenes Produkt. |

**Legende der Linienenden:** `||` genau eins · `o|` keins oder eins · `|{` eins oder viele · `o{` keins oder viele.
Am Kasten steht das Höchstens, davor das Mindestens.

## Wer darf was? (Rollen-Matrix, Umsetzung ab Tag 48)

| Tabelle | Besucher ohne Login | Kunde | Admin |
|---|---|---|---|
| `produkte` | aktive lesen | aktive lesen | alle lesen, anlegen, ändern |
| `set_inhalte` | lesen | lesen | lesen, anlegen, ändern |
| `kunden` | – | eigenes Profil lesen und ändern | alle lesen |
| `bestellungen` | – | eigene lesen und anlegen | alle lesen, Status ändern |
| `bestellpositionen` | – | eigene lesen, mit der Bestellung anlegen | alle lesen |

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

### kunden

| id | vorname | nachname | strasse | hausnummer | plz | ort |
|---|---|---|---|---|---|---|
| 3f8c…0f47 | Erika | Beispiel | Musterweg | 3a | 01099 | Dresden |
| 9a1d…7b20 | Hanna | Muster | Beispielstraße | 12 | 80331 | München |

(E-Mail-Adressen der Testkonten ab Tag 48 nur mit `example.org`, z. B. erika@example.org.)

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
- **Inhaltsstoffe:** Sie bleiben vorerst nur in `js/produkte.js`.
- **Geburtsdatum, Telefon, Land:** werden nicht gebraucht (Datenminimierung).
- **Warenkorb:** bleibt im Browser; erst die Bestellung kommt in die Datenbank.
- **Passwörter und Zahlungsdaten:** nie in diesen Tabellen.

## Offene Fragen

1. **Inhaltsstoffe:** Wenn die Produktseiten ab Tag 48 aus der Datenbank lesen, fehlen sie dort. Eigene Tabelle oder eine `jsonb`-Spalte in `produkte`?
2. **Geburtsdatum in der Kasse:** Das freiwillige Feld in `kasse.html` passt nicht zur Datenminimierung. Entfernen?
3. **Kunde möchte sein Konto löschen:** Löschen ist verhindert, solange Bestellungen existieren. Wie lange müssen Bestellungen aufbewahrt werden, und was passiert danach? (Im echten Shop mit der Steuerberatung klären.)
4. **Rolle (kunde / admin):** Kommt ab Tag 48 mit dem Login dazu (Spalte `rolle` in `kunden`, Standard: kunde).
5. **Statistik:** Die Tabelle für Ereignisse kommt am Donnerstag dazu, ohne Bezug zu Kunden.
