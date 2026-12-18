# Istzustand Alma Pure (Demo-Shop), Stand 18.12.2026

Zusammenfassung aus Git, Projektordner und Memory. Momentaufnahme, kein Live-Stand.

## 1. Git-Stand
- Aktueller Zweig: `develop`. Arbeitsbaum sauber, nichts Ungesichertes.
- `develop`, `main`, `origin/develop` und `origin/main` zeigen auf denselben Commit (`74ae04c`,
  "Datenschutz und Doku: Kundenfragen in der Verwaltung"). Testversion und Live-Seite sind gleich.

## 2. Was der Shop kann
- **Seiten:** Start, Produkte, Produktseite, Warenkorb, Kasse (Demo-Bestellung), Kontakt,
  Häufige Fragen, Philosophie, 404, Impressum, Datenschutz, Bildnachweis.
- **Kundenkonto:** Registrieren, Anmelden, "Mein Konto" über Supabase Auth.
- **Datenbank:** Produkte, Bestellungen und Fragen kommen aus Supabase (Region Irland, eu-west-1).
  Schutz über RLS.
- **Statistik:** Gezählt wird nur nach "Alle akzeptieren", ohne Cookies, ohne Admins.
  Einwilligungs-Version: 3.
- **A/B-Test:** beendet am 08.12.2026 (kein Nachweis eines Unterschieds). Fassung A bleibt,
  `AB_TEST_AKTIV = false`. Derzeit läuft kein Test.
- **Chat-Assistent:** Supabase-Funktion `chat` mit Claude Haiku 5.5. Anweisung Version 7,
  Antwortvorschlag Version 2. Kontaktformular im Chat, Kostenbremsen, Maskierung von E-Mail,
  Telefon und IBAN.
- **Spracheingabe (seit 15.12.2026):** Echtes Mikrofon in Edge erfolgreich getestet.
- **CMS (seit 14.12.2026):** Häufige Fragen werden in der Verwaltung gepflegt und gelten sofort
  auch im Chat.
- **Verwaltung (nur Admins):** Statistik, A/B-Auswertung, Chat-Kosten, Karte "Chat: Fragen der
  letzten 30 Tage" (Funktion `chat_fragen_lesen`), Kontaktanfragen, CMS, Konten, Produkte,
  Bestellungen.
- **Qualität:** SEO (canonical, noindex, Sitemap) umgesetzt. PageSpeed 100 auf Handy und Computer,
  kein Layout Shift.
- **Doku:** Handbuch bis Kapitel 27, dazu `datenmodell.md`, `implementierungsplan.md`, `ab-test.md`,
  `chatbot-regeln.md`, `sprachfunktion-plan.md`, `chat-fragen-plan.md`.

## 3. Memory (6 Einträge)
| Eintrag | Inhalt |
|---|---|
| Eigene Projekte für fremde Themen (27.11.) | Aufgaben ohne Shop-Bezug (z. B. Ollama) kommen in einen eigenen Projektordner unter `C:\Users\arian\Projekte\`; vorher nach dem Ordnernamen fragen. |
| Supabase und Browser-Übersetzung (02.12.) | Automatische Übersetzung lässt das Dashboard abstürzen; in Anleitungen englische Button-Namen nennen (Run, New query …). |
| Arbeitsweise develop und Freigabe (08.12.) | Arbeit auf `develop`; erst Vorschläge, du prüfst; Commit/Push und Merge nach `main` (= live) getrennt abfragen; Vorschau nur über `localhost:8010`. |
| Dateien zum Einfügen öffnen (10.12.) | Nach Änderungen an `index.ts` oder SQL-Dateien diese sofort im Datei-Bereich öffnen. |
| Bonus 3 Brevo abgebrochen (11.12.) | Code für "Antwort per E-Mail" vorbereitet, nicht live, keine Secrets eingetragen; nicht neu vorschlagen (keine private Telefonnummer). |
| Konten der Mitstreiter bleiben (14.12.) | Konten und Bestellungen der Kursteilnehmenden bleiben; nicht mehr zum Löschen drängen. |

## 4. Mögliche offene Punkte
- Ob `index.ts` zuletzt in Supabase deployt wurde, steht nur im Memory (Bonus 3) und lässt sich
  vom Projektordner aus nicht prüfen. Ebenso offen: Testanfragen in `kontaktanfragen` aufräumen;
  falls ein Brevo-Schlüssel existiert, bei Brevo löschen.
- Prüfen, ob `chat_fragen.sql` in Supabase gelaufen ist (mit Prüfabfrage, nicht nur "keine
  Fehlermeldung").
- Zu sichern gibt es aktuell nichts, diese Datei ausgenommen.
