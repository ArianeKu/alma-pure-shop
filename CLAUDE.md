# Alma Pure (DemoShop) – Regeln für Claude Code

- Ich bin kein Programmierer. Erkläre vor dem Code kurz, was als Nächstes passiert, und
  danach, was der Code macht und warum. Antworte auf Deutsch, freundlich, ohne Fachjargon.
- Technik: reines HTML, CSS und JavaScript. Kein Framework, kein Build-Tool.
  Fremde Bibliotheken nur als Datei im Projekt (website/js/vendor/), mit fester Versionsnummer
  im Dateinamen, Lizenztext und Eintrag in js/vendor/QUELLEN.txt. Kein CDN.
- Content-Security-Policy (CSP): Jede Seite hat dieselbe CSP-Zeile im <head>. Skripte nur als
  eigene Dateien in js/, keine <script>-Blöcke und kein onclick im HTML. Neue Seiten bekommen
  dieselbe CSP-Zeile. Neue Server, mit denen die Seite spricht, müssen in connect-src ergänzt werden.
- Arbeite in kleinen Schritten. Ändere nichts an Dateien, die nichts mit der Aufgabe zu tun haben.
- Bei Fehlern: erst die Ursache einfach erklären, dann die Lösung zeigen.
- Aktuelle Struktur (alles im Ordner website/):
  - Seiten: index.html (Startseite), produkte.html, produkt.html, warenkorb.html,
    kasse.html (Kundenangaben und Demo-Bestellung), kontakt.html (Kontaktformular, im Fuß verlinkt),
    philosophie.html
  - Kundenkonto (Supabase Auth): registrieren.html, anmelden.html, konto.html ("Mein Konto":
    Name und E-Mail, Adresse ändern, abmelden). Im Menü jeder Seite "Anmelden" bzw. "Mein Konto".
  - Verwaltung (nur Admins, profiles.rolle = 'admin'): verwaltung.html (Übersicht Kundenkonten,
    Produkte, Bestellungen; nur lesen). Link nur auf "Mein Konto" für Admins. Schutz über RLS.
  - Rechtliches (im Fuß jeder Seite verlinkt): impressum.html, datenschutz.html (Platzhalter),
    bildnachweis.html (Herkunft und Lizenz aller Bilder)
  - css/style.css (das gesamte CSS für alle Seiten)
  - js/app.js (Menü-Button fürs Handy, Bestseller auf der Startseite; auf allen Seiten als letztes Skript)
  - js/produkte.js (Produktdaten als gespeicherter Stand, Bilder, Texte, Inhaltsstoffe, Produktkarten),
    js/warenkorb.js (Warenkorb-Logik),
    js/formular.js (Hilfen für Formulare: Eingaben prüfen, Fehlermeldungen; nichts wird verschickt)
  - Datenbank (Supabase): js/supabase-config.js (Project URL und Publishable Key),
    js/datenbank.js (holt Name, Preis, Kurztext und technische Daten der aktiven Produkte;
    antwortet die Datenbank nicht: Hinweis, "In den Warenkorb" und Bestellen gesperrt),
    js/vendor/supabase-js-2.119.0.js (Bibliothek, Lizenz und Quelle in js/vendor/)
  - Seitenskripte: js/produktuebersicht.js (produkte.html), js/produktseite.js (produkt.html),
    js/warenkorbseite.js (warenkorb.html), js/kasse.js (kasse.html), js/kontakt.js (kontakt.html),
    js/registrieren.js, js/anmelden.js, js/kontoseite.js (konto.html), js/verwaltung.js (verwaltung.html)
  - js/konto.js (auf allen Seiten vor app.js: Menüpunkt Anmelden/Mein Konto, Verbindung zu
    Supabase Auth, deutsche Fehlermeldungen; Anmeldung liegt im localStorage unter
    "alma-pure-anmeldung", nie das Passwort)
  - bilder/ (fertige Bilder, Produktbilder in bilder/produkte/), fonts/ (lokale Schriften, Quellen in fonts/QUELLEN.txt)
  - Sicherung des ursprünglichen Entwurfs: sicherung/index_entwurf.html (nicht verändern).
  - Im Projektordner: .gitignore (was Git nicht sichert), CLAUDE.md (diese Regeln),
    bildliste.md (interne Bildliste), bilder-original/ (Originale und Lizenz-PDFs, NICHT im Repository),
    handbuch/ (Schritt-für-Schritt-Handbuch zum Projekt; nach größeren Änderungen das passende Kapitel ergänzen),
    datenmodell.md (Bauplan der Datenbank: Tabellen, Schlüssel, ER-Diagramm, offene Fragen),
    supabase/ (SQL für Supabase: schema.sql = Tabellen, Prüfregeln, Rechte, RLS und
    Registrierungs-Trigger, Funktion bestellung_anlegen; seed.sql = Produktdaten aus js/produkte.js;
    beide dürfen mehrfach laufen, bei Änderungen an datenmodell.md nachziehen;
    test_bestellung.sql = Test im SQL Editor, nimmt am Ende alles zurück),
    dokumentation/datenmodell.html (Übersichtsseite zum Datenmodell fürs Onboarding; nicht Teil
    der Website; bei Änderungen an datenmodell.md nachziehen).
- Datenmodell: Änderungen am Datenmodell (Tabellen, Spalten, Regeln, Beziehungen) immer
  zuerst in datenmodell.md eintragen und mit mir abstimmen, erst danach in der Datenbank
  oder im Code umsetzen.
- Gestaltung: ruhig, hell, erwachsen, viel Weißraum. Farben: Creme #faf6f0,
  Salbei #6b7f5e, helles Salbei #e9efe3, Text dunkelgrau #3a3a3a.
  Schrift: Überschriften Georgia (Serifenschrift), Fließtext Arial.
  Als lokale Reserve, falls Georgia/Arial fehlen: die freien Schriften Gelasio und Arimo
  in website/fonts/. Nichts von fremden Servern laden (kein Google Fonts, kein CDN).
- Responsive: Die Seite muss auch auf dem Handy gut aussehen.
- Barrierefreiheit: ausreichender Farbkontrast, Alt-Texte für alle Bilder,
  Schriftgröße mindestens 16 px.
- Keine Geheimnisse im Code: API-Schlüssel, Passwörter und Zugangsdaten gehören nie in
  den Code oder auf GitHub, sondern in eine .env-Datei, die in .gitignore steht.
  Weise mich aktiv darauf hin, sobald so etwas ins Spiel kommt.
  - Supabase: Der Publishable Key (sb_publishable_…) und die Project URL DÜRFEN in die
    Website (js/supabase-config.js). Sie sind öffentlich gedacht; geschützt wird über RLS.
  - Der Secret Key (sb_secret_…), der alte service_role-Schlüssel und das Datenbank-Passwort
    kommen NIE in die Website, nie in den Code und nie auf GitHub. Taucht einer davon auf:
    sofort anhalten und mich warnen.
- Nur erfundene Daten: keine echten personenbezogenen Daten. Namen, Bewertungen,
  Adressen und Bestellungen sind Testdaten.
- Auf der Seite steht sichtbar, dass es ein Demo-Shop ohne echte Bestellungen ist.
- Keine Wirk- oder Heilversprechen: "spendet Feuchtigkeit" und "pflegt" sind in Ordnung,
  "reduziert Falten" oder "heilt" nicht. "schadstofffrei" nur vorsichtig verwenden,
  besser konkret: "ohne Mikroplastik, Parabene und synthetische Duftstoffe".
- Bilder (Regeln nach Handout „Bilder auf Websites“, Tag 46):
  - Herkunft: nur eigene Bilder, KI-Bilder mit geprüften Anbieter-Bedingungen oder frei
    lizenzierte Bilder (Unsplash, Pexels, Pixabay, CC0, CC BY). Nie CC-Lizenzen mit NC.
    Keine Bilder von echten Shops, Herstellern, Google-Suche oder Social Media.
    Keine erkennbaren Personen, fremden Marken oder Kunstwerke. Keine fremden Fotos als KI-Vorlage.
  - Nachweis: jedes Bild in bildliste.md (Datei, Seite, Quelle, Urheber, Lizenz, Bedingungen,
    Änderungen, Alternativtext, Abrufdatum; bei KI zusätzlich Anbieter, Tarif, Datum, Bedingungen)
    UND auf bildnachweis.html. Bei CC BY ist der Nachweis im Shop Pflicht.
  - Ablauf: Original nach bilder-original/, daraus fertiges Bild nach website/bilder/.
  - Format: Fotos als WebP, Logos/Icons als SVG. Etwa doppelte Anzeigebreite
    (Produkte 1200 × 1200, Format 1 : 1), höchstens 300 KB pro Bild.
  - Dateiname: kurz, beschreibend, klein, Wörter mit Bindestrich, ohne Umlaute und Leerzeichen.
  - Kamera- und Standortdaten (EXIF) entfernen; Herkunftsdaten von KI-Bildern nicht absichtlich entfernen.
  - Alternativtext: knapp, Wichtigstes zuerst (bei Produkten der Name), Bedeutung statt
    Aufzählung, ohne „Bild von“, keine Suchwort-Listen. Reine Schmuckbilder: alt="".
  - Im HTML immer width und height angeben (Seite springt nicht).
    loading="lazy" nur für Bilder unterhalb des ersten sichtbaren Bereichs.
  - KI-Bilder, die wie echte Fotos wirken, sichtbar direkt am Bild kennzeichnen
    (Etikett „KI-generiert“, CSS-Klasse ki-etikett).
  - Bilder immer aus dem eigenen Projekt laden, nie von fremden Servern einbinden.
- Pflichtseiten: Impressum und Datenschutz sind Platzhalterseiten mit dem Hinweis,
  dass sie in einem echten Shop vollständig sein müssten. Neue Seiten bekommen dieselbe
  Fußzeile mit Impressum, Datenschutz und Bildnachweis.
- Texte auf der Website: ruhig, respektvoll, erwachsen, Ansprache mit "Sie".
  Keine Jugendsprache, keine Angstmache vor dem Älterwerden.
  Markenversprechen: "Pflege, die Haut ab 40 versteht. Klare Inhaltsstoffe."
- Git und GitHub: Git ist eingerichtet (Zweig main), GitHub-CLI gh ist installiert.
  - Commit und Push nur, wenn ich ausdrücklich darum bitte. Nie von dir aus.
  - Vor jedem Commit und Push alle Dateien prüfen auf Passwörter, API-Schlüssel,
    Tokens und echte persönliche Daten (Namen, E-Mail-Adressen, Telefonnummern,
    Adressen). Wenn du etwas findest: anhalten und mich fragen.
  - Geheime Dateien wie .env stehen in .gitignore und werden nie gesichert.
  - Sag mir vor jedem Befehl, was er tut und was ich selbst machen muss
    (z. B. im Browser anmelden).
  - Erinnere mich nach abgeschlossenen Arbeitsschritten daran, den Stand zu sichern,
    und schlage eine kurze, verständliche Commit-Nachricht vor.
- Frag mich ab und zu, ob ich den Code erklären kann. Ich muss meine Lösung am
  Ende selbst verstehen und präsentieren können.
