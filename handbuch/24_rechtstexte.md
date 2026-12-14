# 24. Rechtstexte: Datenschutzerklärung und Impressum (Tag 55)

[← Den Chatbot schärfen](23_chatbot_schaerfen.md) · [Übersicht](README.md) · [Weiter: CMS →](25_cms.md)

> Dieses Kapitel beschreibt, was im Übungsprojekt umgesetzt ist. Es ist keine Rechtsberatung.

## Worum ging es?

Am 11.12.2026 hat der Shop eine **vollständige Datenschutzerklärung nach Art. 13 DSGVO** und ein
**Impressum nach § 5 DDG** bekommen. Grundsatz: *Erst bauen, dann ehrlich beschreiben, was mit den
Daten passiert.* In die Erklärung gehört alles, was der Shop wirklich tut, und nichts, was er nicht tut.

## Schritt 1 und 2: Datenfluss-Inventur

Claude hat den Code durchsucht: Browser-Speicher (`localStorage`, `sessionStorage`), alle Tabellen in
`supabase/*.sql`, die Funktion `supabase/functions/chat/index.ts`, alle fremden Adressen (die
Content-Security-Policy erlaubt nur Supabase) und die Logs der Anbieter.

| Funktion | Welche Daten | Wohin | Wie lange | Rechtsgrundlage |
|---|---|---|---|---|
| Website aufrufen | IP-Adresse, Uhrzeit, Seite | GitHub Pages (USA) | legt GitHub fest | lit. f (sicherer Betrieb) |
| Datenbank, Anmeldung | IP-Adresse in technischen Logs | Supabase (Irland) | höchstens 24 Stunden | lit. f |
| Warenkorb | Artikel, Mengen | nur Browser (`almaPureWarenkorb`) | bis gelöscht | § 25 Abs. 2 TDDDG |
| Anmeldung | Anmelde-Ausweis, nie das Passwort | nur Browser (`alma-pure-anmeldung`) | bis Abmeldung | § 25 Abs. 2 TDDDG |
| Einwilligung | ja/nein, Datum, Version | nur Browser (`alma-pure-einwilligung`) | bis gelöscht | § 25 Abs. 2 TDDDG |
| Kundenkonto | E-Mail, Passwort-Hash, Name, Adresse | Supabase: `auth.users`, `profiles` | bis Löschung verlangt | lit. b |
| Bestellung | Name, E-Mail, Rechnungs- und Lieferadresse, Zahlungsart, Produkte | Supabase: `bestellungen`, `bestellpositionen` | Demo: bis Testdaten gelöscht; echt: 8 Jahre | lit. b, später lit. c |
| Statistik, A/B-Test | Ereignis, Seite, Zufallsnummer, Fassung, volle Stunde | Supabase: `ereignisse`; Browser: `alma-pure-sitzung` | 30 Tage | Einwilligung (lit. a, § 25 Abs. 1 TDDDG) |
| Chat-Assistent | Frage, letzte Nachrichten, Shopwissen (maskiert) | Supabase-Funktion → Anthropic (USA) | Anthropic in der Regel 30 Tage | lit. f |
| Chat-Protokoll | Frage, Antwort (maskiert), Kosten, Tokens, Seite, Gerät | Supabase: `chat_protokoll` | Texte 30 Tage, Zeilen 12 Monate | lit. f |
| Kontaktanfrage im Chat | Name (freiwillig), E-Mail, Anliegen, Status | Supabase: `kontaktanfragen` | 90 Tage | lit. b oder f |
| KI-Antwortvorschlag | nur das Anliegen (maskiert) | Anthropic (USA) | Protokoll ohne Text | lit. f |
| Kontaktseite | wird nur im Browser geprüft | nirgendwohin | nichts gespeichert | – |

**Bewusst nicht in der Erklärung:**

- **Brevo** (Antwort per E-Mail): Der Code ist vorbereitet, aber nicht eingerichtet. Es wird nichts
  verschickt. Würde es aktiviert, käme ein eigener Abschnitt dazu.
- **Google, Newsletter, Analyse-Werkzeuge, Cookies:** gibt es im Shop nicht. Kopierte Bausteine
  wären genauso falsch wie fehlende.
- Die Tabellen `produkte`, `set_inhalte`, `produkt_inhaltsstoffe` und `faq` enthalten keine Personendaten.

**Zwei Abweichungen von der Präsentation:**

- Die Datenbank steht in **Irland** (eu-west-1), nicht in Frankfurt (geprüft am 04.12.2026, siehe
  `implementierungsplan.md`). Frankfurt war nur das Beispiel „Nordlicht“.
- Die Aufbewahrung der Supabase-Logs im kostenlosen Tarif ist in den Quellen nicht einheitlich
  (1 Stunde oder 1 Tag). Deshalb steht in der Erklärung „höchstens 24 Stunden“.

## Schritt 3: So ist die Datenschutzerklärung aufgebaut

1. **Verantwortlicher** (Platzhalter) und datenschutzbeauftragte Person (Platzhalter; wegen des
   KI-Chats wäre im echten Shop eine Folgenabschätzung zu prüfen)
2. **Überblick-Tabelle**: Was · Rechtsgrundlage · Wer bekommt die Daten (Ort) · Wie lange
3. **Je Verarbeitung ein Abschnitt** mit denselben Fragen: was, wozu, Rechtsgrundlage, Empfänger,
   Drittland, wie lange (Hosting, Supabase, Browser-Speicher, Kundenkonto, Bestellung, Statistik,
   Chat, Kontaktanfragen, Kontaktseite)
4. **Deine Rechte** (Art. 15 bis 21, Widerruf)
5. **Eigener Kasten „Dein Widerspruchsrecht“**: Art. 21 Abs. 4 DSGVO verlangt, dass der Hinweis
   getrennt von anderen Informationen steht. Er nennt alle Verarbeitungen mit berechtigtem Interesse.
6. **Beschwerde** bei einer Aufsichtsbehörde (Platzhalter)
7. **Pflicht und Automatik**: welche Angaben nötig sind; keine automatisierte Entscheidung
8. **Stand-Datum** oben und am Ende

Die Anker `#chat-titel` und `#kontaktanfragen-titel` sind geblieben, weil das Chatfenster
(`js/chat.js`) direkt dorthin verlinkt.

## Schritt 4: Impressum nach § 5 DDG

| Angabe | Im Demo-Shop |
|---|---|
| Name, Rechtsform, Anschrift | Platzhalter in eckigen Klammern |
| Vertretung | Platzhalter |
| Kontakt | E-Mail und Telefon als Platzhalter, dazu Link zum Kontaktformular (zweiter schneller Weg) |
| Register | Platzhalter „falls vorhanden“ |
| Umsatzsteuer-ID, Wirtschafts-ID | Platzhalter „falls vorhanden“ |
| Verantwortlich nach § 18 Abs. 2 MStV | Platzhalter, nur bei redaktionellen Inhalten nötig |
| Verbraucherstreitbeilegung (§ 36 VSBG) | Platzhalter-Satz |
| OS-Link | **bewusst keiner**: Die EU-Plattform ist seit 20.07.2025 abgeschaltet |

## Schritt 5: Verlinkung

Impressum und Datenschutz stehen im Fuß **aller 16 Seiten** (geprüft). Zusätzlich verlinken auf die
Datenschutzerklärung: Registrierung, Kasse, Kontaktseite, Einwilligungsbanner, Chatfenster und das
Kontaktformular im Chat.

## Schritt 6: Aktuell halten

In der `CLAUDE.md` steht seit heute die Regel „Datenschutzerklärung aktuell halten“: Bei jedem
neuen Dienst, jeder neuen Tabelle oder Spalte mit Personendaten, jedem neuen Eintrag im
Browser-Speicher und jeder geänderten Löschfrist wird `datenschutz.html` im selben Arbeitsschritt
angepasst und das Stand-Datum gesetzt.

## Typische Fehler, die wir vermieden haben

- kopierte Bausteine (Google Analytics, Newsletter)
- fehlende Dienste (Hosting, Chatbot)
- alte Gesetzesnamen: richtig sind **DDG** (statt TMG) und **TDDDG** (statt TTDSG)
- fehlende Speicherfristen
- versteckter Widerspruch
- kein Stand-Datum

## Quellen der Anbieterangaben (abgerufen 11.12.2026)

- GitHub Docs „About GitHub Pages“ (IP-Adressen werden zu Sicherheitszwecken gespeichert)
- Supabase Docs „Logs“ und „Manage Logs usage“ (Aufbewahrung je nach Tarif)
- Anthropic Privacy Center „How long do you store commercial API data?“ (Löschung in der Regel
  nach 30 Tagen, kein Training mit API-Daten)
- Präsentation „Rechtstexte für euren Shop“ (Tag 55)

[← Den Chatbot schärfen](23_chatbot_schaerfen.md) · [Übersicht](README.md) · [Weiter: CMS →](25_cms.md)
