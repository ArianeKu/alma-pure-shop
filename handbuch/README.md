# Handbuch: Alma Pure – Demo-Shop mit HTML, CSS und JavaScript

Dieses Handbuch beschreibt Schritt für Schritt, wie der Demo-Shop **Alma Pure** entstanden ist
(Stand: 15.12.2026). Es ist zum Nachlesen, Nachmachen und als Grundlage für die Präsentation gedacht.

## Worum geht es?

**Alma Pure** ist ein erfundener Onlineshop für Pflegeprodukte für Frauen ab 40.
Markenversprechen: *„Pflege, die Haut ab 40 versteht. Klare Inhaltsstoffe.“*

Der Shop ist ein **Übungsprojekt**: Es gibt keine echten Produkte, Bestellungen oder Zahlungen.
Alle Namen, Preise und Bewertungen sind erfunden. Gebaut wurde er mit Claude Code –
ohne Framework und ohne Build-Tool, nur mit **HTML** (Inhalt), **CSS** (Aussehen) und
**JavaScript** (Verhalten).

Online: https://arianeku.github.io/alma-pure-shop/

## Inhalt

| Nr. | Kapitel | Inhalt |
|---|---|---|
| 1 | [Idee, Konzept und Regeln](01_idee_und_konzept.md) | Zielgruppe, Sortiment, CLAUDE.md als Spielregeln |
| 2 | [Aufbau und Dateien](02_aufbau_und_dateien.md) | Ordner, wie die Dateien zusammenspielen, Vorschau starten |
| 3 | [Startseite und Gestaltung](03_startseite_und_gestaltung.md) | Farben, Schriften, Handy-Ansicht, Menü-Button, Barrierefreiheit |
| 4 | [Produktdaten und Produktkarten](04_produktdaten_und_karten.md) | `produkte.js`, Karten erzeugen, Filter, Grundpreis |
| 5 | [Die Produktseite](05_produktseite.md) | Eine Seite für alle Produkte, mitlaufendes Bild, Handy-Leiste |
| 6 | [Warenkorb, Kasse und Kontakt](06_warenkorb.md) | Speichern im Browser, Mengen, Versand, Kasse, Kontaktformular |
| 7 | [Rechtliches und Texte](07_rechtliches_und_texte.md) | Demo-Hinweis, Impressum, Datenschutz, keine Heilversprechen, Fehlerseite 404, Häufige Fragen |
| 8 | [Bilder im Shop (Tag 46)](08_bilder.md) | Rechte, WebP, Alt-Texte, verzögertes Laden, KI-Kennzeichnung, Bildnachweis |
| 9 | [Sichern und veröffentlichen](09_git_und_github_pages.md) | Git, GitHub, GitHub Pages, Zweige `develop` und `main` |
| 10 | [Spickzettel, Probleme und Präsentation](10_spickzettel_und_praesentation.md) | Befehle, typische Fehler, Begriffe, Fragen zum Üben |
| 11 | [Das Datenmodell (Tag 47)](11_datenmodell.md) | Tabellen, Schlüssel, Normalisierung, ER-Diagramm, Löschregeln |
| 12 | [Die Datenbank in Supabase (Tag 48)](12_supabase_sql.md) | SQL-Dateien, Rechte, RLS, Trigger beim Registrieren, mehrfach ausführbar |
| 13 | [Die Website spricht mit der Datenbank (Tag 48)](13_datenbank_anbindung.md) | supabase-js, Schlüssel, Produktdaten laden, Sperre bei Ausfall, Content-Security-Policy |
| 14 | [Kundenkonto: Registrieren, Anmelden, Mein Konto (Tag 48)](14_kundenkonto.md) | Supabase Auth, Profil per Trigger, Adresse ändern, Abmelden, Einstellungen in Supabase |
| 15 | [Adresse, Kasse und Lieferadresse (Tag 49)](15_adresse_kasse_lieferadresse.md) | Freiwillige Adresse, Kasse füllt Kontodaten aus, abweichende Lieferadresse per Checkbox |
| 16 | [Verwaltung, Prüfen und Veröffentlichen (Tag 49)](16_verwaltung_und_veroeffentlichen.md) | Admin-Rolle, Verwaltungsseite, Prüfung vor dem Push, Online-Test als Besucher |
| 17 | [Bestellen als Gast (Tag 49, Bonus)](17_bestellen_als_gast.md) | Bestellungen in der Datenbank, Funktion `bestellung_anlegen`, Test im SQL Editor, Spalte „Bestellt als“ |
| 18 | [Statistik mit Einwilligung (Tag 50)](18_statistik.md) | Einwilligungsbanner, sieben Ereignisse (eines als Bonus), Tabelle `ereignisse`, Funktion `statistik_auswerten`, Karte „Statistik“ |
| 19 | [A/B-Test: Versandvorteil am Button](19_ab_test.md) | Hypothese, Kennzahlen und Leitplanken, Stichprobe, Zuteilung je Besuch, Spalte `variante`, Funktion `ab_test_auswerten`, Karte „A/B-Test“, Ergebnis und Ende des Tests |
| 20 | [Sicherheitsregeln für Claude Code](20_sicherheitsregeln_claude_code.md) | `.claude/settings.json`, deny / ask / allow, Gegenprobe |
| 21 | [Anrede: von „Sie“ zu „du“](21_anrede_du.md) | Recherche bei ähnlichen Marken, Regeln für „du“, Umstellung in neun Schritten, Banner Version 3, Meldungen der Datenbank |
| 22 | [Der Chat-Assistent mit KI (Tag 53)](22_chatbot.md) | Schlüssel nur in Supabase, Funktion `chat`, Systemanweisung, Kostenbremse, Protokoll mit Maskierung, Einrichten in vier Schritten, Tests, „Anweisung ist keine Garantie“ |
| 23 | [Den Chatbot schärfen (Tag 54)](23_chatbot_schaerfen.md) | Wissen aus der Datenbank, Tabelle `faq`, Kontaktformular im Chat (feste Antwortform), Kosten und Anfragen in der Verwaltung, Konzept weiterer Funktionen, Antwortvorschlag, Kosten-Monitoring |
| 24 | [Rechtstexte: Datenschutzerklärung und Impressum (Tag 55)](24_rechtstexte.md) | Datenfluss-Inventur, Art. 13 DSGVO je Verarbeitung, Widerspruchsrecht, Impressum nach § 5 DDG ohne OS-Link, Regel zum Aktuellhalten |
| 25 | [Ein CMS für die häufigen Fragen und SEO (Tag 56)](25_cms.md) | Welche Inhalte und wer pflegt, Rechte für den Admin per RLS, Karte „Inhalte: Häufige Fragen“, `fragen.html` aus der Datenbank, Entwurf und Veröffentlichen; Bonus SEO: Beschreibung je Produkt, canonical, noindex, Sitemap |
| 26 | [Spracheingabe im Chat (Tag 57)](26_sprachfunktion.md) | Spracherkennung des Browsers statt bezahltem Dienst, Text erst ins Textfeld, Hinweis vor dem Start, wohin das Audio geht, Datenschutz, Grenzen, Tests |
| 27 | [Kundenfragen aus dem Chat in der Verwaltung](27_chat_fragen.md) | Funktion statt Leserecht, `security definer` mit Admin-Prüfung, nur Fragen ohne Antworten, Karte in der Verwaltung, Datenschutz, Tests |

## Ablauf auf einen Blick

```
Konzept + Regeln (CLAUDE.md) → Startseite → Produktdaten → Produktübersicht → Produktseite
   → Warenkorb → Impressum/Datenschutz → GitHub Pages → Bilder optimieren + Bildnachweis
   → Datenmodell (Bauplan für die Datenbank) → SQL für Supabase (Tabellen, Rechte, Produktdaten)
   → Website an die Datenbank anbinden (Produktdaten aus Supabase, Sicherheitsregel)
   → Kundenkonto (Registrieren, Anmelden, Mein Konto mit Supabase Auth)
   → Adresse in Registrierung und Kasse, abweichende Lieferadresse
   → Verwaltung für Admins → alles prüfen → veröffentlichen und online testen
   → Bestellen als Gast (Bestellungen über eine Datenbank-Funktion speichern)
   → Statistik mit Einwilligung (Banner, Ereignisse zählen, Auswertung für Admins)
   → A/B-Test (Konzept zuerst, dann Fassung B, Auswertung je Fassung, Ergebnis: Fassung A bleibt)
   → Arbeiten auf develop, Freigabe nach main → Fehlerseite 404 → Häufige Fragen
   → Anrede „du“ statt „Sie“ (erst Recherche, dann Shop, Banner und Datenbank umgestellt)
   → Chat-Assistent mit KI (Funktion bei Supabase, Schlüssel nur dort, Tests, Anweisung Version 3)
   → Chatbot schärfen (Wissen aus der Datenbank, Kontaktformular im Chat, Kosten in der Verwaltung,
     Antwortvorschlag; Antwort per E-Mail nur vorbereitet)
   → Rechtstexte (Inventur der Datenflüsse, Datenschutzerklärung nach Art. 13 DSGVO, Impressum nach § 5 DDG)
   → CMS für die häufigen Fragen (eine Stelle für Fragen-Seite und Chat, Pflege in der Verwaltung)
   → SEO (Beschreibung je Produkt, canonical, noindex für interne Seiten, sitemap.xml)
   → Spracheingabe im Chat (erst Plan, dann Knopf „Sprechen“ mit Browser-Spracherkennung, Datenschutz)
   → Kundenfragen aus dem Chat in der Verwaltung (Plan, Funktion nur für Admins, Karte, Datenschutz)
```

## Meilensteine (aus der Git-Geschichte)

| Datum | Was wurde gesichert? |
|---|---|
| 25.11.2026 | Erster Stand: Alma Pure Demo-Shop |
| 26.11.2026 | Produktseite, Versand ab 79 €, Grundpreis, Schrift mindestens 16 px |
| 26.11.2026 | Produktbeschreibungen für alle 7 Produkte |
| 26.11.2026 | Warenkorb: Menge 1 bis 10, Kaufen-Button auf Karten, Demo-Bestätigung |
| 26.11.2026 | Fußzeile mit besserem Kontrast; Impressum und Datenschutz; GitHub Pages |
| 26.11.2026 | Produktseite: Bild bleibt stehen, kleine Leiste auf dem Handy |
| 30.11.2026 | Bilder: WebP, Bildliste, Bildnachweis und KI-Kennzeichnung |
| 01.12.2026 | Datenmodell mit ER-Diagramm (`datenmodell.md`) |
| 02.12.2026 | SQL für Supabase, Website lädt Produktdaten aus der Datenbank, Kundenkonto |
| 03.12.2026 | Freiwillige Adresse, Kasse mit Kontodaten und Lieferadresse, Verwaltung für Admins, veröffentlicht |
| 03.12.2026 | Bestellen als Gast: Funktion `bestellung_anlegen`, Kasse speichert Bestellungen |
| 04.12.2026 | Statistik mit Einwilligung: Banner, Ereignisse, Datenschutzseite, Karte „Statistik“ für Admins |
| 04.12.2026 | Skript-Reihenfolge korrigiert, Bonus-Ereignis „Kasse geöffnet“ |
| 07.12.2026 | A/B-Test „Versandvorteil am Button“ vorbereitet (Konzept, Banner Version 2, Karte „A/B-Test“) |
| 08.12.2026 | Sicherheitsregeln für Claude Code, Geburtsdatum aus der Kasse entfernt, Aufräumen |
| 08.12.2026 | Ab jetzt zwei Zweige: `develop` zum Arbeiten, `main` ist live |
| 08.12.2026 | Fußzeile mit Blättern, ruhigere Produktkarten, eigene Fehlerseite (404) ohne Statistik |
| 08.12.2026 | A/B-Test vorzeitig beendet: kein Nachweis eines Unterschieds, Fassung A bleibt |
| 09.12.2026 | Neue Seite „Häufige Fragen“ mit aufklappbaren Antworten |
| 09.12.2026 | Anrede auf „du“ umgestellt: ganzer Shop, Einwilligungsbanner (Version 3), Meldungen der Datenbank |
| 09.12.2026 | Chat-Assistent mit KI: Funktion `chat`, Chat-Protokoll, Chatfenster, Anweisung Version 3, Tests |
| 09.12.2026 | Chatfenster größer; Chat-Assistent veröffentlicht und im Live-Shop getestet |
| 10.12.2026 | Chatbot geschärft: Wissen aus der Datenbank (Anweisung Version 7), Kontaktformular im Chat, Kosten und Anfragen in der Verwaltung, Antwortvorschlag, Kosten-Monitoring |
| 11.12.2026 | Bonus 3 vorbereitet: Antwort per E-Mail (Brevo), bewusst nicht live geschaltet |
| 11.12.2026 | Rechtstexte: Datenschutzerklärung nach Art. 13 DSGVO, Impressum nach § 5 DDG |
| 11.12.2026 | Handbuch nachgezogen: Aufbau und Dateien, Spickzettel, Hinweise auf spätere Tabellen und Karten |
| 15.12.2026 | Plan Sprachfunktion freigegeben; Spracheingabe im Chat und Ergänzung der Datenschutzerklärung |
| 15.12.2026 | Kundenfragen aus dem Chat in der Verwaltung: Plan, Funktion `chat_fragen_lesen`, Karte, Datenschutz |

> **Hinweis zu Daten:** Alle Namen, Bewertungen, Bestellnummern und Adressen im Shop und in diesem
> Handbuch sind erfunden. Für Tests nie echte personenbezogene Daten verwenden.
