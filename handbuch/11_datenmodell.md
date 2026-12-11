# 11. Das Datenmodell (Tag 47)

[← Spickzettel und Präsentation](10_spickzettel_und_praesentation.md) · [Übersicht](README.md)

## Die Idee

Bis jetzt liegen die Daten des Shops verstreut:

| Was | Wo heute | Problem |
|---|---|---|
| Produkte | fest in `js/produkte.js` | nur über den Code änderbar |
| Warenkorb | im Browser (`localStorage`) | passt so: Er gehört nur der Besucherin |
| Bestellung | nirgends | nach der Demo-Bestätigung ist sie weg |

Ab Tag 48 bekommt der Shop eine **Datenbank** (Supabase, eine PostgreSQL-Datenbank in der Cloud).
Bevor man sie baut, zeichnet man den **Bauplan**: das **Datenmodell**. Es steht in der Datei
[`datenmodell.md`](../datenmodell.md) im Projektordner.

> **Regel in der CLAUDE.md:** Änderungen am Datenmodell kommen immer **zuerst** in `datenmodell.md`,
> erst danach in die Datenbank oder in den Code.

## So ist das Datenmodell entstanden

Die Aufgabe hatte drei Teile. Wichtig war: **erst selbst überlegen**, dann mit Claude prüfen.

1. **Teil A, selbst überlegen (ohne KI):** eigene Notizen zu Tabellen, Spalten und Schlüsseln.
2. **Teil B, im Dialog prüfen:** Claude hat die Notizen mit den vier Prüffragen zur Normalisierung
   geprüft und jede Änderung erklärt. Danach habe ich selbst entschieden, was beim Löschen passiert
   und was beim Kauf festgehalten wird.
3. **Teil C, Datei anlegen:** Claude Code hat `datenmodell.md` geschrieben, das ER-Diagramm im Browser
   geprüft und die Regel in der CLAUDE.md ergänzt.

**Der wichtigste Lernschritt:** In meinen ersten Notizen standen *Produktnummer* und *Menge* in der
Tabelle **Bestellungen**. Bestellt jemand zwei Produkte, bräuchte die Bestellung aber zwei
Produktnummern in einer Zelle. Das ist nicht erlaubt. Die Lösung ist die Tabelle **Bestellpositionen**:
eine Zeile pro Produkt in der Bestellung.

## Die fünf Tabellen

| Tabelle | Was sie speichert | Primärschlüssel |
|---|---|---|
| `produkte` | alle 7 Produkte, auch das Set | `id` (dieselbe Nummer wie in `produkte.js`) |
| `set_inhalte` | welche Produkte im Set stecken (7 enthält 1, 2, 3) | `set_id` + `produkt_id` |
| `kunden` | Vorname, Nachname, Adresse | `id` (ab Tag 48 die ID aus dem Login) |
| `bestellungen` | wer, wann, Zahlungsart, Lieferadresse, Versand, Summe | `id` (Bestellnummer ab 1001) |
| `bestellpositionen` | welches Produkt, wie viele, zu welchem Preis | `bestellung_id` + `produkt_id` |

> **Was später dazukam** (Stand 11.12.2026, vollständig in [`datenmodell.md`](../datenmodell.md)):
>
> | Tabelle | Wozu | Kapitel |
> |---|---|---|
> | `kunden` heißt jetzt `profiles` (mit Spalte `rolle`) | Profil zum Login-Konto, Admin-Rolle | [12](12_supabase_sql.md) |
> | `produkt_inhaltsstoffe` | Inhaltsstoffe je Produkt für die Produktseite | [12](12_supabase_sql.md) |
> | `ereignisse` | Statistik, pseudonym, nur mit Einwilligung, 30 Tage | [18](18_statistik.md), [19](19_ab_test.md) |
> | `chat_protokoll` | eine Zeile je Antwort des Chat-Assistenten (Tokens, Kosten), Texte maskiert | [22](22_chatbot.md) |
> | `faq` | häufige Fragen als Wissen für den Chat-Assistenten | [23](23_chatbot_schaerfen.md) |
> | `kontaktanfragen` | Anfragen aus dem Formular im Chat, nach 90 Tagen gelöscht | [23](23_chatbot_schaerfen.md) |
>
> Die Regel blieb immer gleich: neue Tabellen erst in `datenmodell.md` eintragen und abstimmen,
> dann in der Datenbank anlegen.

**Drei Fallen, die vermieden werden:**
- **Geld in Cent** als ganze Zahl: `4490` statt `44.90` (keine Rundungsfehler)
- **Zeit mit Zeitzone** (`timestamptz`): Der Zeitpunkt stimmt auch nach der Umstellung auf Sommerzeit.
- **Postleitzahl als Text:** `01099` bleibt `01099`. Als Zahl würde die Null verschwinden.

## Normalisierung: jede Information an genau einer Stelle

Merksatz (nach William Kent): *Jede Spalte beschreibt den Schlüssel, den ganzen Schlüssel und nichts
als den Schlüssel.*

| Normalform | Bedeutung | Beispiel bei Alma Pure |
|---|---|---|
| 1. | In jeder Zelle steht ein einziger Wert, keine Listen | Vorname und Nachname getrennt; Set-Inhalt nicht als Liste `[1, 2, 3]`, sondern in `set_inhalte` |
| 2. | Jede Spalte hängt vom **ganzen** Schlüssel ab | Der Produktname hängt nur am Produkt, deshalb steht er nicht in den Positionen |
| 3. | Keine Umwege über andere Spalten | Name und Adresse gehören zum Kunden, nicht zur Bestellung |

**Prüffragen:** Steht mehr als ein Wert in einer Zelle? Steht dieselbe Angabe in mehreren Zeilen?
Hängt eine Spalte nur an einem Teil des Schlüssels? Hängt sie an einer anderen Spalte statt am Schlüssel?
Wird eine Frage mit Ja beantwortet, ist das Modell noch nicht fertig.

**Nicht gespeichert, sondern berechnet:** der alte Set-Preis (123,70 €). Er ist die Summe der Einzelpreise.

## Bewusste Ausnahmen: was zum Zeitpunkt des Kaufs galt

Manche Werte stehen **absichtlich zweimal**. Sie sollen so bleiben, wie sie beim Kauf waren, wie auf
einem Kassenbon:

| Was | Wo festgehalten | Warum |
|---|---|---|
| Preis | `bestellpositionen.einzelpreis_cent` | Wird die Tagescreme später billiger, zeigt die alte Bestellung weiter 44,90 €. |
| Versand und Summe | `bestellungen.versand_cent`, `gesamt_cent` | Ändert sich die Versandgrenze, bleibt die alte Summe richtig. |
| Lieferadresse | `bestellungen.liefer_…` | Zieht die Kundin um, zeigt die alte Bestellung die Adresse, an die geliefert wurde. |

## Was passiert beim Löschen?

Ein **Fremdschlüssel** verweist auf eine Zeile in einer anderen Tabelle. Für jeden Verweis ist
festgelegt, was beim Löschen passiert:

| Wird gelöscht … | Dann … | Regel |
|---|---|---|
| eine Bestellung | werden ihre Positionen mitgelöscht | Kaskade |
| ein Produkt | wird das Löschen abgelehnt, solange es in Bestellungen oder Sets steckt; stattdessen `aktiv = falsch` | verhindern |
| ein Set | werden seine Einträge in `set_inhalte` mitgelöscht | Kaskade |
| ein Kunde | wird das Löschen abgelehnt, solange er Bestellungen hat | verhindern |

## Das ER-Diagramm lesen

Das ER-Diagramm ist der gezeichnete Bauplan. Es steht als **Mermaid-Text** in `datenmodell.md`,
und GitHub zeigt daraus automatisch eine Grafik. Die Kästen sind die Tabellen, die Linien die Beziehungen.

**Die vier Linienenden (Krähenfuß):**

| Zeichen in Mermaid | Bedeutung |
|---|---|
| `\|\|` | genau eins |
| `o\|` | keins oder eins |
| `\|{` | eins oder viele |
| `o{` | keins oder viele |

Am Kasten steht das **Höchstens**, davor das **Mindestens**.
Jede Linie liest man **in beide Richtungen**, zum Beispiel `kunden ||--o{ bestellungen`:
- Ein Kunde gibt **keine oder viele** Bestellungen auf.
- Jede Bestellung gehört zu **genau einem** Kunden.

**n : m wird aufgelöst:** Eine Bestellung enthält viele Produkte, ein Produkt steckt in vielen
Bestellungen. Das ist n : m. Die Zwischentabelle `bestellpositionen` macht daraus zwei
Beziehungen 1 : n. Beim Set ist es genauso, dort mit `set_inhalte`.

## Die Übersichtsseite (Bonus)

Für neue Teammitglieder, externe Entwickler und Partner gibt es eine eigene Seite:
[`dokumentation/datenmodell.html`](../dokumentation/datenmodell.html). Sie liegt bewusst **nicht** im
Ordner `website/`, weil sie nicht zum Shop gehört.

- Inhalt: das ER-Diagramm, die Legende der Linienenden, alle Linien in beide Richtungen gelesen,
  eine Karte je Tabelle (alle Spalten zum Aufklappen) und die Grundregeln.
- Das Diagramm ist direkt als **SVG-Grafik** in die Seite gezeichnet. Es wird nichts von fremden
  Servern geladen, und die Seite funktioniert auch ohne Internet.
- Die Linienenden sind als SVG-`marker` gezeichnet. Einmal festgelegt, setzt der Browser sie an jedes
  Linienende und dreht sie passend.
- Ansehen: in der Vorschau den Eintrag **„dokumentation“** starten (Port 8001) oder die Datei
  direkt im Browser öffnen.
- Maßgeblich bleibt `datenmodell.md`. Ändert sich dort etwas, wird die Seite nachgezogen.

## Was bewusst nicht in die Datenbank kommt

- **Passwörter und E-Mail:** verwaltet ab Tag 48 der Login-Dienst, das Passwort nur als Hashwert
- **Geburtsdatum, Telefon, Land:** werden für die Lieferung nicht gebraucht (Datenminimierung, DSGVO)
- **Mehrwertsteuer:** Sie ist in allen Preisen schon enthalten.
- **Warenkorb:** bleibt im Browser; erst die fertige Bestellung kommt in die Datenbank.
- **Zahlungsdaten:** Im Demo-Shop wird nicht bezahlt.

Alle Personen in den Beispieldaten sind erfunden (Erika Beispiel, Hanna Muster, E-Mail nur mit `example.org`).

## Wie es weitergeht

| Wann | Was |
|---|---|
| Tag 48 | Supabase-Projekt, Tabellen aus dem ER-Diagramm anlegen, Login und Rollen |
| Donnerstag | Statistik: eigene Tabelle für Ereignisse, ohne Bezug zu Kunden |
| ab Montag | A/B-Test |

**Sicherheit ab Tag 48:** Der öffentliche Schlüssel der Datenbank steht später sichtbar im Code der
Seite. Schützen können deshalb nur **Regeln in der Datenbank** (wer darf was lesen und schreiben).
**Geheime** Schlüssel dagegen gehören nie in den Code oder auf GitHub, sondern in eine `.env`-Datei,
die in `.gitignore` steht.

[← Spickzettel und Präsentation](10_spickzettel_und_praesentation.md) · [Übersicht](README.md) · [Weiter: Die Datenbank in Supabase →](12_supabase_sql.md)
