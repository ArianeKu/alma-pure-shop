# Plan: Kundenfragen aus dem Chat in der Verwaltung anzeigen

Stand: 15.12.2026 · Status: **freigegeben am 15.12.2026** (Entscheidungen E1 bis E5 in Abschnitt 8)
Anlass: Wunsch, als Admin in `verwaltung.html` zu sehen, was Kundinnen und Kunden im Chat gefragt haben.

---

## 1. Ausgangslage

- Jede Antwort des Chat-Assistenten steht als Zeile in der Tabelle **`chat_protokoll`** (Supabase):
  Zeitpunkt, Gesprächsnummer, Nummer der Frage, Seite, Gerät, Status, Kosten, **Frage und Antwort**
  (mit Platzhaltern statt E-Mail, Telefon und IBAN).
- Die Texte werden nach **30 Tagen** automatisch geleert, die Zeilen nach 12 Monaten gelöscht.
- **Heute** sind die Texte **nur im Supabase-Dashboard** lesbar. Die Tabelle hat RLS ohne jede Regel,
  die Website kommt nicht heran.
- Die Karte „Chat-Assistent: Kosten und Nutzung“ in der Verwaltung zeigt über die Funktion
  `chat_auswerten()` **nur Summen, keine Texte**.
- In `CLAUDE.md` steht als Regel: „Protokoll nur im Dashboard lesbar.“ Diese Regel würde sich ändern.

## 2. Ziel

Eine neue Karte **„Chat: Fragen der letzten 30 Tage“** in `verwaltung.html`, nur für Admins.
Der Kundenservice sieht, was wirklich gefragt wird, und kann daraus zum Beispiel neue häufige Fragen
im CMS anlegen.

## 3. Lösungsweg

Gleiches Muster wie bei `chat_auswerten()`, das sich bewährt hat:

```
verwaltung.html → js/verwaltung.js → verbindung.rpc("chat_fragen_lesen")
                                         │
                         Funktion in Supabase (security definer)
                         1. Zeile: Ist das ein Admin? (ist_admin()) Sonst Abbruch.
                         2. liest chat_protokoll, nur art = 'chat', nur mit Text
                         3. gibt nur die nötigen Spalten zurück
```

**Warum eine Funktion und keine Leseregel (RLS) für den Admin?**

- Die Tabelle `chat_protokoll` bleibt **komplett gesperrt** für die Website. Auch ein Admin kann
  über die Website keine beliebigen Abfragen auf die Tabelle machen.
- Die Funktion gibt **nur ausgewählte Spalten** heraus (kein `antwort_text`, wenn E1 so entschieden
  wird, keine Kosten je Zeile, Gesprächsnummer nur gekürzt).
- Die Prüfabfrage „`chat_protokoll` weiter ohne Rechte für die Website“ aus `chat_auswertung.sql`
  bleibt gültig.

## 4. Technische Umsetzung

| Datei | Änderung |
|---|---|
| `datenmodell.md` | **zuerst:** neue offene Frage 20, Zeile `chat_protokoll` in der Rechte-Übersicht ergänzen, Stand-Datum |
| `supabase/chat_fragen.sql` (neu) | Funktion `chat_fragen_lesen()`, Rechte, Prüfabfrage; darf mehrfach laufen |
| `website/verwaltung.html` | neue Karte nach „Chat-Assistent: Kosten und Nutzung“ |
| `website/js/verwaltung.js` | neuer Abschnitt 2e: Fragen laden und als Tabelle anzeigen (nur `textContent`) |
| `website/css/style.css` | wenn nötig kleine Ergänzung (lange Fragen umbrechen) |
| `website/datenschutz.html` | Abschnitt 9: Satz zum Einsehen ergänzen, Stand-Datum |
| `CLAUDE.md` | Regel „Protokoll nur im Dashboard lesbar“ anpassen, neue Datei nennen |
| `handbuch/27_chat_fragen.md` (neu) | kurze Doku |

**Die Funktion `chat_fragen_lesen()` (Entwurf):**

- `security definer`, `set search_path = ''`, `stable`.
- **Erste Zeile:** `if not coalesce((select public.ist_admin()), false) then raise exception …`
- Liest nur Zeilen mit `art = 'chat'` und `frage_text is not null` (also höchstens 30 Tage alt).
- Gibt zurück (als JSON-Liste, neueste zuerst): `erstellt_am`, Gesprächsnummer **gekürzt auf 8 Zeichen**,
  `frage_nr`, `seite`, `geraet`, `status`, `frage_text`. Nur wenn E1 = „mit Antwort“: zusätzlich `antwort_text`.
- Höchstens **50 Zeilen** (siehe E2).
- Rechte: `revoke all … from public, anon, authenticated;` danach `grant execute … to authenticated;`
  (die Funktion selbst lässt nur den Admin durch). Danach `notify pgrst, 'reload schema';`.
- Prüfabfrage am Ende (wie in `chat_auswertung.sql`): Funktion vorhanden, `anon` darf nicht,
  Admin-Prüfung im Code, `chat_protokoll` weiter ohne Tabellenrechte.

**Die Karte in der Verwaltung:**

- Überschrift „Chat: Fragen der letzten 30 Tage“, darunter ein Satz: „Texte werden nach 30 Tagen
  automatisch gelöscht. E-Mail, Telefon und IBAN sind durch Platzhalter ersetzt. Wer gefragt hat,
  ist nicht gespeichert.“
- Tabelle: **Zeit** (deutsches Datum, Uhrzeit), **Gespräch** (8 Zeichen) und Nr., **Seite**, **Gerät**,
  **Frage**, **Status** (ok / abgeschnitten / Fehler).
- Alles mit `textContent`: Kundentexte können HTML oder Skript-Text enthalten, der darf nie ausgeführt werden.
- Leere Liste: „In den letzten 30 Tagen wurden keine Fragen gestellt.“
- Fehler: ruhige Meldung, die anderen Karten funktionieren weiter.
- Die Verwaltung bleibt eine **reine Leseseite** für diese Daten: kein Löschen, kein Ändern.

## 5. Datenschutz und Sicherheit (Bewertung, keine Rechtsberatung)

| Frage | Bewertung |
|---|---|
| Neue Daten? | **Nein.** Es wird nichts Neues gespeichert, nur Vorhandenes an einer zweiten Stelle angezeigt. |
| Zweck | Unverändert: Qualität des Assistenten prüfen (steht schon in Abschnitt 9). Neu dazu: Fragen für die häufigen Fragen auswerten; das passt zum selben Zweck. |
| Rechtsgrundlage | Unverändert berechtigtes Interesse (lit. f). Widerspruchsrecht-Kasten nennt den Chat mit Protokoll schon. |
| Wer sieht es? | Nur Konten mit `profiles.rolle = 'admin'`. Der Satz „Einsehen kann das Protokoll nur der Betreiber“ bleibt richtig. Ergänzung: „… im Supabase-Dashboard und in der Verwaltung des Shops (nur mit Admin-Konto).“ |
| Personenbezug | Kein Name, kein Konto, keine IP. Aber: Kundinnen können trotz Hinweis Persönliches in die Frage schreiben (z. B. einen Namen). Platzhalter gibt es nur für E-Mail, Telefon, IBAN. |
| Risiko | Das Admin-Konto wird wertvoller: Wer es übernimmt, sieht 30 Tage Fragen. **Empfehlung:** starkes Passwort; für einen echten Shop Zwei-Faktor-Anmeldung prüfen. |
| Schadcode in Fragen | Anzeige nur mit `textContent`, CSP verbietet fremde Skripte. |
| Datensparsamkeit | Nur nötige Spalten, Gesprächsnummer gekürzt, keine Kosten je Zeile, höchstens 50 Zeilen. |

## 6. Test

| Nr. | Test | Erwartung |
|---|---|---|
| T1 | `chat_fragen.sql` im SQL Editor ausführen | Prüfabfrage zeigt überall „ok“ |
| T2 | Als Admin `verwaltung.html` öffnen | Karte zeigt die letzten Fragen, neueste zuerst |
| T3 | Als Kundin angemeldet `rpc("chat_fragen_lesen")` aufrufen | Fehler „Nur für Admins.“, keine Daten |
| T4 | Ohne Anmeldung aufrufen | Fehler (kein Recht), keine Daten |
| T5 | Eine Frage mit `<b>Test</b>` im Text | erscheint als Text, nicht fett (eine echte Chat-Frage kostet Guthaben: vorher absprechen) |
| T6 | Ältere Fragen (über 30 Tage) | erscheinen nicht (Text ist schon geleert) |
| T7 | Handy-Ansicht der Verwaltung | Tabelle seitlich verschiebbar, nichts ragt heraus |
| T8 | Supabase nicht erreichbar | ruhige Meldung, Rest der Verwaltung funktioniert |

## 7. Reihenfolge der Arbeitsschritte

1. Diesen Plan freigeben (Entscheidungen unten) und auf `develop` sichern. **Freigegeben 15.12.2026.**
2. `datenmodell.md`: offene Frage 20 eintragen und **mit dir abstimmen**. **Erledigt 15.12.2026.**
3. `supabase/chat_fragen.sql` schreiben. **Du** führst sie im SQL Editor aus, danach Prüfabfrage (T1). **Erledigt 15.12.2026.**
4. Karte in `verwaltung.html` und `js/verwaltung.js` bauen, testen (T2 bis T8). **Erledigt 15.12.2026.**
5. `datenschutz.html`, `CLAUDE.md`, Handbuch-Kapitel 27. **Erledigt 15.12.2026.**
6. Auf `develop` sichern, danach Übernahme nach `main`.

## 8. Entscheidungen (freigegeben am 15.12.2026)

| Nr. | Frage | Entscheidung |
|---|---|---|
| E1 | Nur die Fragen oder auch die Antworten des Assistenten anzeigen? | **Nur Fragen plus Status.** Reicht, um zu sehen, was gefragt wird; Antworten bei Bedarf im Dashboard prüfen (Datensparsamkeit) |
| E2 | Wie viele Fragen? | **Die letzten 50**, ohne Blättern und ohne Suche (einfach, für den Demo-Shop genug) |
| E3 | Wo kommt der Code hin? | **SQL in neuer Datei `supabase/chat_fragen.sql`**, JavaScript als Abschnitt 2e in `js/verwaltung.js` (klein, nur lesen) |
| E4 | Knopf „Als häufige Frage anlegen“, der die Frage ins CMS-Formular übernimmt? | **Jetzt nicht**, als möglicher späterer Bonus |
| E5 | Gesprächsnummer anzeigen? | **Ja, gekürzt auf 8 Zeichen**, damit Fragen aus einem Gespräch zusammen erkennbar sind |

## 9. Testergebnisse

| Nr. | Datum | Ergebnis |
|---|---|---|
| T1 | 15.12.2026 | **ok:** `chat_fragen.sql` im SQL Editor ausgeführt, Prüfabfrage 7 von 7 „ok“ |
| Vorschau | 15.12.2026 | Echte Seite und echtes `js/verwaltung.js` in der lokalen Vorschau, Datenbank durch einen Platzhalter mit 4 erfundenen Fragen ersetzt (nichts an Supabase gesendet): |
| T5 (Vorschau) | 15.12.2026 | **ok:** `<b>Test</b><img src=x onerror=…>` erscheint als Text, kein fettes Wort, kein Bild, kein Skript |
| T7 | 15.12.2026 | **ok:** 375 px breit: Seite ragt nicht heraus, Tabelle seitlich verschiebbar; lange Wörter brechen um |
| T8 | 15.12.2026 | **ok:** Fehler der Datenbank: ruhige Meldung, andere Karten bleiben; leere Liste: „In den letzten 30 Tagen wurden keine Fragen gestellt.“ |
| Sonst | 15.12.2026 | **ok:** neueste zuerst, Gesprächsnummer und Nr., Seite/Gerät „–“ wenn leer, Status „Fehler“/„abgeschnitten“, keine Fehler in der Konsole |
| T2, T3, T4 | 15.12.2026 | **ok** (Test durch die Betreiberin in der lokalen Vorschau mit echter Anmeldung): Als Admin erscheinen die echten Chat-Fragen in der Karte, ohne Antworten; Rückmeldung „Alles geklappt, Fragen werden angezeigt“ |
| T6 | – | nicht eigens getestet: Fragen über 30 Tage gibt es noch nicht; abgesichert doppelt (Funktion filtert auf 30 Tage, Lösch-Job leert die Texte) |
