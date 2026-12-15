# 27. Kundenfragen aus dem Chat in der Verwaltung

[← Spracheingabe im Chat](26_sprachfunktion.md) · [Übersicht](README.md)

## Worum ging es?

Als Admin möchte ich sehen, **was Kundinnen und Kunden den Chat-Assistenten fragen**. Daraus kann
ich zum Beispiel neue häufige Fragen im CMS anlegen (Kapitel 25).

Die Fragen standen schon in der Tabelle `chat_protokoll` (Kapitel 22). Bisher waren sie aber
**nur im Supabase-Dashboard** lesbar. Die Verwaltung zeigte nur Summen (Kosten, Tokens, Fehler).

Vorgehen wie bei der Sprachfunktion: **erst Plan, dann Bau.** Der Plan mit allen Entscheidungen
steht in **`chat-fragen-plan.md`** im Projektordner. Er wurde am 15.12.2026 freigegeben und
gesichert, bevor Code geschrieben wurde.

## Die Grundidee in einem Satz

**Die Tabelle bleibt zu, eine Funktion reicht nur das Nötige heraus, und nur an den Admin.**

## Schritt 1: Welcher Weg?

| Weg | Wie | Ergebnis |
|---|---|---|
| Nur Dashboard | wie bisher | bleibt als Weg für alles (auch Antworten), aber umständlich |
| Leseregel (RLS) für den Admin auf `chat_protokoll` | Admin darf die Tabelle direkt lesen | verworfen: Admin sähe **alle** Spalten, auch Antworten und Kosten je Zeile |
| **Funktion `chat_fragen_lesen()`** | Funktion liest die Tabelle und gibt ausgewählte Spalten heraus | **gewählt** |

**Warum eine Funktion?** Gleiches Muster wie `chat_auswerten()` für die Kosten (Kapitel 23).
Die Tabelle `chat_protokoll` bekommt **keine** neuen Rechte. Die Funktion bestimmt genau, was
herauskommt. Das ist das Prinzip **„so wenig Rechte wie nötig“** (wie bei Konnektoren, Tag 57,
Präsentation „ERP, CRM, Konnektoren“).

**Freigegebene Entscheidungen (E1 bis E5):**

| Nr. | Entscheidung | Warum |
|---|---|---|
| E1 | **Nur Fragen** plus Status, keine Antworten | reicht, um zu sehen, was gefragt wird (Datensparsamkeit) |
| E2 | **Die letzten 50**, ohne Blättern und Suche | einfach, für den Demo-Shop genug |
| E3 | Neue Datei `supabase/chat_fragen.sql`, JavaScript in `js/verwaltung.js` | klein, nur lesen |
| E4 | Kein Knopf „Als häufige Frage anlegen“ | möglicher späterer Bonus |
| E5 | Gesprächsnummer **gekürzt auf 8 Zeichen** | Fragen aus einem Gespräch erkennbar, aber keine volle Kennung |

## Wie die Daten fließen

```
Admin öffnet verwaltung.html
   → js/verwaltung.js: Ist das ein Admin? (ist_admin)   ← nur Bequemlichkeit im Browser
   → verbindung.rpc("chat_fragen_lesen")
        ↓
   Supabase: Funktion chat_fragen_lesen()
        1. Zeile: ist_admin()? Nein → Abbruch „Nur für Admins.“   ← der echte Schutz
        2. liest chat_protokoll: art = 'chat', Frage vorhanden, letzte 30 Tage
        3. neueste zuerst, höchstens 50
        4. gibt nur heraus: Zeit, Gespräch (8 Zeichen), Nr., Seite, Gerät, Status, Frage
        ↓
   js/verwaltung.js schreibt die Zeilen mit textContent in die Tabelle
```

## Beteiligte Dateien

| Datei | Was ist neu? |
|---|---|
| `chat-fragen-plan.md` | Plan, Entscheidungen, Datenschutz-Bewertung, Testergebnisse |
| `datenmodell.md` | offene Frage 20, Rollen-Matrix, Abschnitt `chat_protokoll` („Lesen“) |
| `dokumentation/datenmodell.html` | dieselben Stellen in der Übersichtsseite |
| `supabase/chat_fragen.sql` | Funktion, Rechte, Prüfabfrage (darf mehrfach laufen) |
| `website/verwaltung.html` | Karte „Chat: Fragen der letzten 30 Tage“ |
| `website/js/verwaltung.js` | Abschnitt 2d2: `ladeChatFragen()` und `zeigeChatFragen()` |
| `website/css/style.css` | lange Fragen umbrechen (Klasse `chat-frage-text`) |
| `website/datenschutz.html` | Abschnitt 9: Zweck und wer was einsehen kann, Stand |
| `CLAUDE.md` | Regel zum Protokoll angepasst, neue Dateien genannt |

## So arbeitet die Funktion (in `chat_fragen.sql`)

**1. Erweiterte Rechte, aber mit Türsteher.** `security definer` heißt: Die Funktion läuft mit
den Rechten ihres Besitzers und darf deshalb die gesperrte Tabelle lesen. Darum prüft sie in der
**ersten Zeile** `ist_admin()`. Ohne diese Zeile könnte jede angemeldete Person alle Fragen lesen.

**2. Fester Suchpfad.** `set search_path = ''` und vollständige Namen (`public.chat_protokoll`)
verhindern, dass jemand eine gleichnamige Tabelle unterschiebt.

**3. Auswahl.** Nur Zeilen mit `art = 'chat'` (keine Antwortvorschläge aus der Verwaltung), nur mit
Text, nur aus den letzten 30 Tagen. Die 30 Tage prüft die Funktion **selbst**, auch wenn der
stündliche Lösch-Job noch nicht gelaufen ist (doppelte Absicherung).

**4. Rechte.** `revoke all … from public, anon, authenticated`, danach nur
`grant execute … to authenticated`. Besucher ohne Anmeldung dürfen die Funktion gar nicht
aufrufen, angemeldete Kundinnen dürfen, werden aber in Zeile 1 abgewiesen.

**5. Prüfabfrage.** Sieben Prüfungen am Ende der Datei, z. B.: Besucher dürfen nicht aufrufen,
Admin-Prüfung ist da, kein `antwort_text` in der Funktion, Tabelle weiter ohne Rechte.

## So arbeitet die Anzeige (in `verwaltung.js`)

- `ladeChatFragen()` ruft die Funktion auf. Bei einem Fehler erscheint eine ruhige Meldung; die
  anderen Karten laufen weiter (jede Karte lädt für sich).
- `zeigeChatFragen()` baut je Frage eine Tabellenzeile über `fuegeZeileAn()`. Diese Hilfe
  schreibt **immer mit `textContent`**. Tippt jemand HTML oder ein Skript in den Chat, erscheint
  es nur als Text und wird nie ausgeführt.
- Gerät und Status werden übersetzt („desktop“ → „Computer“, „fehler“ → „Fehler“), leere Werte als „–“.

## Datenschutz: Bewertung und Umsetzung

| Frage | Antwort |
|---|---|
| Neue Daten? | Nein. Es wird nichts Neues gespeichert, nur Vorhandenes an zweiter Stelle gezeigt. |
| Zweck | Qualität prüfen (stand schon da) und häufige Fragen erkennen. In `datenschutz.html` ergänzt. |
| Rechtsgrundlage | unverändert berechtigtes Interesse (Art. 6 Abs. 1 lit. f DSGVO) |
| Wer sieht es? | Nur der Admin. In der Datenschutzerklärung steht jetzt: vollständig im Dashboard, in der Verwaltung nur die Fragen der letzten 30 Tage ohne Antworten und Kosten. |
| Restrisiko | Kundinnen können trotz Hinweis Persönliches eintippen (z. B. einen Namen). Das Admin-Konto wird wertvoller: starkes Passwort, in einem echten Shop Zwei-Faktor-Anmeldung. |

## Tests

| Nr. | Test | Ergebnis |
|---|---|---|
| T1 | SQL im SQL Editor, Prüfabfrage | 7 von 7 „ok“ |
| T2 | Als Admin in der Verwaltung | echte Fragen sichtbar, ohne Antworten |
| T3 / T4 | Als Kundin / ohne Anmeldung | „Kein Zugriff“ bzw. Weiterleitung zur Anmeldung |
| T5 | HTML in einer Frage (Vorschau mit erfundenen Daten) | erscheint als Text |
| T7 | Handy, 375 px | nichts ragt heraus, Tabelle seitlich verschiebbar |
| T8 | Datenbank antwortet nicht | ruhige Meldung, Rest der Verwaltung läuft |

**Wie wurde ohne Admin-Passwort getestet?** Für T5, T7 und T8 lief die echte Seite mit dem echten
Skript in der lokalen Vorschau; nur die Datenbank wurde durch einen Platzhalter mit erfundenen
Fragen ersetzt. T2 bis T4 hat die Betreiberin selbst mit echter Anmeldung geprüft.

## Fragen zum Üben (für die Präsentation)

1. Warum bekommt der Admin eine Funktion und kein Leserecht auf die Tabelle `chat_protokoll`?
2. Was bedeutet `security definer`, und warum ist die erste Zeile mit `ist_admin()` so wichtig?
3. Die Verwaltung prüft im Browser schon, ob ein Admin angemeldet ist. Warum reicht das nicht?
4. Warum werden die Fragen mit `textContent` angezeigt und nicht mit `innerHTML`?
5. Warum zeigt die Karte keine Antworten und nur 8 Zeichen der Gesprächsnummer?
6. Was musste in der Datenschutzerklärung geändert werden, und was blieb gleich?
