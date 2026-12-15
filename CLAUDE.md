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
    fragen.html (Häufige Fragen, im Fuß jeder Seite und auf kontakt.html verlinkt; seit 14.12.2026
    kommen die Fragen NUR aus der Tabelle faq (js/fragen.js, nur aktive Zeilen), dieselben kennt
    der Chat-Assistent: EINE Stelle, gepflegt im CMS in verwaltung.html; Fragen klappen mit
    <details> ohne eigenes Skript auf; Versandkosten, Versandgrenze, Lieferzeit und Rückgabe stehen
    in den Antworten als Text: bei Änderungen in js/warenkorb.js oder js/produktseite.js die
    Antwort im CMS mit anpassen),
    philosophie.html, 404.html (Fehlerseite "Seite nicht gefunden"; GitHub Pages zeigt sie
    automatisch; lädt bewusst KEIN tracking.js, weil der vertippte Pfad nicht gezählt werden darf),
    sitemap.xml (SEO: öffentliche Seiten und die 7 Produktseiten; siehe Regel "Suchmaschinen")
  - Kundenkonto (Supabase Auth): registrieren.html, anmelden.html, konto.html ("Mein Konto":
    Name und E-Mail, Adresse ändern, abmelden). Im Menü jeder Seite "Anmelden" bzw. "Mein Konto".
  - Verwaltung (nur Admins, profiles.rolle = 'admin'): verwaltung.html (Statistik mit Kennzahlen,
    Trichter und Zahlen je Produkt; Karte "A/B-Test" mit Zuteilung, Kennzahlen je Fassung und
    Ergebnis; Karte "Chat-Assistent: Kosten und Nutzung" (Funktion chat_auswerten, Budget 5 $
    im Monat, nur Summen, keine Texte, Antwortvorschläge getrennt); Karte "Chat: Fragen der
    letzten 30 Tage" (seit 15.12.2026, Funktion chat_fragen_lesen, nur Fragen ohne Antworten
    und Kosten, höchstens 50, Gesprächsnummer gekürzt; Plan: chat-fragen-plan.md); Karte "Kontaktanfragen"
    (Status neu/erledigt umschalten; Knopf "Antwort vorschlagen": KI-Entwurf im Textfeld;
    Knopf "Antwort senden" über die Funktion chat, vorbereitet, aber nicht eingerichtet, siehe
    Chat-Assistent, Bonus 3);
    Karte "Inhalte: Häufige Fragen" = CMS (seit 14.12.2026, js/verwaltung-faq.js: Fragen anlegen,
    bearbeiten, veröffentlichen/ausblenden über die Spalte aktiv, optionaler Link "Mehr dazu"
    nur auf eigene Seiten aus fester Liste; Löschen gibt es nicht; neue Fragen starten als Entwurf);
    Übersicht Kundenkonten, Produkte, Bestellungen; die Seite liest sonst nur, Ausnahmen:
    der Status einer Kontaktanfrage und die häufigen Fragen (CMS)).
    Link nur auf "Mein Konto" für Admins. Schutz über RLS. Laut RLS darf der Admin Ereignisse
    löschen (Testdaten); das geschieht im Supabase-Dashboard, nicht auf der Seite.
  - Rechtliches (im Fuß jeder Seite verlinkt): impressum.html (nach § 5 DDG, Platzhalter in
    eckigen Klammern, kein OS-Link), datenschutz.html (Datenschutzerklärung nach Art. 13 DSGVO
    seit 11.12.2026: Überblick-Tabelle, je Verarbeitung ein Abschnitt, Tabelle "Was dein Browser
    speichert", Kasten Widerspruchsrecht; Anker #chat-titel, #kontaktanfragen-titel und #spracheingabe nutzt js/chat.js),
    bildnachweis.html (Herkunft und Lizenz aller Bilder). Im Fuß jeder Seite außerdem der Link
    "Datenschutz-Einstellungen" (öffnet den Einwilligungsbanner wieder).
  - css/style.css (das gesamte CSS für alle Seiten)
  - js/app.js (Menü-Button fürs Handy, Bestseller auf der Startseite; auf allen Seiten als letztes Skript)
  - js/kopfzeile.js (seit 14.12.2026, PageSpeed: setzt sofort die Klasse "menue-bereit", damit das
    Handy-Menü von Anfang an zugeklappt ist und nichts springt; steht direkt nach </header>)
  - js/produkte.js (Produktdaten als gespeicherter Stand, Bilder, Texte, Inhaltsstoffe, Produktkarten),
    js/warenkorb.js (Warenkorb-Logik),
    js/formular.js (Hilfen für Formulare: Eingaben prüfen, Fehlermeldungen; nichts wird verschickt)
  - Datenbank (Supabase): js/supabase-config.js (Project URL und Publishable Key),
    js/datenbank.js (holt Name, Preis, Kurztext und technische Daten der aktiven Produkte;
    antwortet die Datenbank nicht: Hinweis, "In den Warenkorb" und Bestellen gesperrt),
    js/vendor/supabase-js-2.119.0.js (Bibliothek, Lizenz und Quelle in js/vendor/)
  - Seitenskripte: js/produktuebersicht.js (produkte.html), js/produktseite.js (produkt.html;
    zeigt in Fassung B des A/B-Tests die Zeile "Ab 79,00 € versandkostenfrei" unter dem Button),
    js/warenkorbseite.js (warenkorb.html), js/kasse.js (kasse.html), js/kontakt.js (kontakt.html),
    js/registrieren.js, js/anmelden.js, js/kontoseite.js (konto.html), js/verwaltung.js (verwaltung.html),
    js/verwaltung-faq.js (verwaltung.html, CMS-Karte; steht direkt vor js/verwaltung.js, wird von dort
    nach der Admin-Prüfung gestartet), js/fragen.js (fragen.html; eigene Verbindung ohne Anmeldung,
    damit auch ein Admin dort nie einen Entwurf sieht; CSS in Abschnitt 28 von style.css)
  - js/konto.js (auf allen Seiten: Menüpunkt Anmelden/Mein Konto, Verbindung zu
    Supabase Auth, deutsche Fehlermeldungen; Anmeldung liegt im localStorage unter
    "alma-pure-anmeldung", nie das Passwort)
  - Statistik: js/einwilligung.js (Einwilligungsbanner, Entscheidung im localStorage unter
    "alma-pure-einwilligung", Widerruf über den Fußlink "Datenschutz-Einstellungen"),
    js/tracking.js (zaehleEreignis(): sendet ein Ereignis an die Tabelle ereignisse, nur mit
    Einwilligung, nie für Admins; Sitzungsnummer und Fassung des A/B-Tests im sessionStorage
    unter "alma-pure-sitzung"; Schalter AB_TEST_AKTIV; holeTestVariante() gibt "a" oder "b",
    ohne Einwilligung, für Admins und bei Fehlern immer "a")
  - Chat-Assistent: js/chat.js (Knopf "Fragen? KI-Chat" unten rechts und Chatfenster; auf allen
    Shop-Seiten außer verwaltung.html und 404.html; schickt Fragen an die Supabase-Funktion
    "chat", Adresse aus SUPABASE_URL; Verlauf nur im Arbeitsspeicher, nichts im Browser-Speicher;
    ausgeblendet, solange der Einwilligungsbanner offen ist; CSS in Abschnitt 27 von style.css;
    zeigt bei aktion "kontaktformular" ein Formular im Chat, das als art "anfrage" an dieselbe
    Funktion geht und in der Tabelle kontaktanfragen landet; seit 15.12.2026 Knopf "Sprechen"
    für die Spracheingabe, siehe Regel "Spracheingabe im Chat")
  - Skript-Reihenfolge auf jeder Seite: Zwei Skripte stehen OBEN, damit beim Laden nichts springt
    (Layout Shift, PageSpeed 14.12.2026): js/kopfzeile.js direkt nach </header>, js/einwilligung.js
    direkt vor <main> (baut den Banner genau dort ein; die Fußzeilen-Links verbindet es erst, wenn
    die Seite fertig ist). Dort oben nichts einbauen, was <main> oder die Fußzeile braucht.
    Am Ende: supabase-js und js/supabase-config.js laden auf allen Seiten; danach js/konto.js,
    js/tracking.js direkt hintereinander, dann das Seitenskript (z. B. js/warenkorbseite.js), dann js/chat.js, js/app.js immer zuletzt.
    Seitenskripte stehen nie vor tracking.js, sonst kann beim ersten Besuch ein Ereignis
    verloren gehen (Daten aus der Datenbank kommen an, bevor tracking.js geladen ist).
    Seitenskripte, die etwas zählen, rufen zaehleEreignis trotzdem nur mit der Prüfung
    typeof zaehleEreignis === "function" auf.
  - bilder/ (fertige Bilder, Produktbilder in bilder/produkte/), fonts/ (lokale Schriften, Quellen in fonts/QUELLEN.txt)
  - Sicherung des ursprünglichen Entwurfs: sicherung/index_entwurf.html (nicht verändern).
  - Im Projektordner: .gitignore (was Git nicht sichert), CLAUDE.md (diese Regeln),
    .claude/ (launch.json = lokale Vorschau; settings.json = Sicherheitsregeln für Claude Code:
    deny = verboten (.env lesen/ändern, sicherung/ ändern, git push --force, git reset --hard),
    ask = immer nachfragen (git commit, push, merge), allow = ohne Nachfrage (git status, diff, log);
    nur nach Absprache mit mir ändern; settings.local.json = private Erlaubnisse, NICHT im Repository),
    bildliste.md (interne Bildliste), bilder-original/ (Originale und Lizenz-PDFs, NICHT im Repository),
    handbuch/ (Schritt-für-Schritt-Handbuch zum Projekt; nach größeren Änderungen das passende Kapitel ergänzen),
    datenmodell.md (Bauplan der Datenbank: Tabellen, Schlüssel, ER-Diagramm, offene Fragen),
    implementierungsplan.md (Plan der Statistik: Kennzahlen, Messplan, Entscheidungen,
    Nachweis des Einwilligungsbanners, Version 1 und 2),
    ab-test.md (Konzept des A/B-Tests "Versandvorteil am Button": Hypothese, Kennzahlen,
    Stichprobe, Prüfungen, Entscheidungsregel, Testprotokoll und Ergebnis),
    sprachfunktion-plan.md (Plan der Spracheingabe im Chat: Wege, Entscheidungen E1 bis E4,
    Datenschutz-Bewertung, Tests und Testergebnisse),
    chat-fragen-plan.md (Plan der Karte "Chat: Fragen der letzten 30 Tage": Funktion statt
    Leserecht, Entscheidungen E1 bis E5, Datenschutz-Bewertung, Tests und Testergebnisse),
    supabase/ (SQL für Supabase: schema.sql = Tabellen, Prüfregeln, Rechte, RLS und
    Registrierungs-Trigger, Funktion bestellung_anlegen, Tabelle ereignisse (mit Spalte variante)
    mit Lösch-Job nach 30 Tagen, Funktion statistik_auswerten, Funktion ab_test_auswerten
    (Teil 9c), Neuladen des Schema-Caches (Teil 9d); seed.sql = Produktdaten aus js/produkte.js;
    beide dürfen mehrfach laufen, bei Änderungen an datenmodell.md nachziehen;
    test_bestellung.sql, test_ereignisse.sql, test_statistik.sql, test_ab_test.sql = Tests im
    SQL Editor, nehmen am Ende alles zurück;
    test_chat_kosten.sql = Kosten des Chat-Assistenten nachrechnen und Maskierung prüfen
    (liest nur; Ergebnis in chatbot-regeln.md Abschnitt 6); chat_protokoll.sql = Tabelle chat_protokoll mit
    RLS ohne Rechte für Besucher und Lösch-Job, darf mehrfach laufen;
    faq.sql = Tabelle faq (häufige Fragen für fragen.html und den Chat, Besucher lesen nur aktive
    Zeilen; seit 14.12.2026 Teil 1b: Spalten link_ziel/link_text, Teil 2b: Admin liest alle,
    legt an und ändert, niemand löscht; Teil 3 überschreibt keine CMS-Änderungen), darf mehrfach
    laufen; test_faq_cms.sql = Test der CMS-Rechte, nimmt am Ende alles zurück;
    kontaktanfragen.sql = Tabelle kontaktanfragen (Formular im Chat: Name freiwillig, E-Mail,
    Anliegen, Status; Besucher dürfen nichts, eintragen nur die Funktion chat, Admin liest und
    ändert nur status; Lösch-Job nach 90 Tagen; seit 11.12.2026 Teil 2b: die Funktion chat
    darf nur antwort_text, beantwortet_am und status ändern), darf mehrfach laufen;
    chat_protokoll.sql enthält seit 10.12.2026 auch die Spalte art (chat/vorschlag, Teil 1b);
    chat_auswertung.sql = Funktion chat_auswerten() für die Verwaltung (Kosten, Tokens, Fehler,
    Versionen aus chat_protokoll; security definer mit ist_admin()-Prüfung in der ersten Zeile;
    Budget 5 $ steht in der Funktion), darf mehrfach laufen;
    chat_fragen.sql = Funktion chat_fragen_lesen() für die Verwaltung (seit 15.12.2026: nur
    Fragen mit art 'chat' der letzten 30 Tage, höchstens 50, ohne antwort_text und Kosten;
    security definer mit ist_admin()-Prüfung in der ersten Zeile; chat_protokoll bleibt ohne
    Tabellenrechte), darf mehrfach laufen;
    functions/chat/index.ts = Edge Function "chat" für den Chat-Assistenten, wird im
    Supabase-Dashboard eingefügt und deployt),
    chatbot-regeln.md (Original der Systemanweisung mit Versionsnummer, Kundenfragen,
    Testfragen, Testergebnisse, Änderungen der Anweisung),
    dokumentation/datenmodell.html (Übersichtsseite zum Datenmodell fürs Onboarding; nicht Teil
    der Website; bei Änderungen an datenmodell.md nachziehen).
- Datenmodell: Änderungen am Datenmodell (Tabellen, Spalten, Regeln, Beziehungen) immer
  zuerst in datenmodell.md eintragen und mit mir abstimmen, erst danach in der Datenbank
  oder im Code umsetzen.
- Statistik (Einwilligung und Zählung, Details in implementierungsplan.md):
  - Gezählt wird nur nach "Alle akzeptieren" (§ 25 TDDDG). Beide Buttons gleichwertig, nichts
    vorausgewählt. Wird der Banner-Text geändert: EINWILLIGUNG_VERSION in js/einwilligung.js
    erhöhen und den Nachweis in implementierungsplan.md (Abschnitt 12) ergänzen.
  - Keine Cookies. Kommt ein neuer Eintrag im Browser-Speicher dazu, die Tabelle
    "Was dein Browser speichert" in datenschutz.html nachziehen.
  - Neue Ereignisse: zuerst in implementierungsplan.md (Messplan) und datenmodell.md,
    dann in die Prüfregel in schema.sql, erst dann in den Code.
  - Keine Personendaten in Ereignissen: keine Namen, E-Mail-Adressen, Bestellnummern.
    Seite nur als Pfad, Beträge in Cent ohne Versand, Zeit nur auf die volle Stunde.
    Die Statistik heißt deshalb "pseudonym", nicht "anonym".
  - Admins werden nicht gezählt.
  - Die Datenbank rechnet (Funktion statistik_auswerten), JavaScript zeigt nur an, und zwar
    nur mit textContent.
  - Neue Funktionen oder Ansichten im Schema public immer mit revoke … from public, anon
    anlegen und die Admin-Prüfung über ist_admin() machen (Supabase gibt sonst automatisch
    Rechte für Besucher).
  - Die Statistik darf den Shop nie stören: Fehler still übergehen, Warenkorb und Bestellen
    funktionieren auch ohne Statistik.
  - Vor dem Start (und nach Tests) die Testdaten in ereignisse löschen.
- A/B-Test (Details in ab-test.md):
  - Zuteilung zufällig 50 : 50 je Besuch (crypto.getRandomValues), die Fassung bleibt im
    ganzen Besuch gleich. Ohne Einwilligung und für Admins immer Fassung A, nichts gespeichert.
  - Nur eine Änderung pro Test. Während des Tests keine anderen Änderungen am Shop (Preise,
    Texte, Versandgrenze); falls doch: im Testprotokoll in ab-test.md vermerken.
  - Laufzeit und Entscheidungsregel stehen vorab fest. Nicht früher stoppen, nicht auf die
    Hauptkennzahl schauen, um zu entscheiden ("kein Peeking"). Laufzeit unter 30 Tagen, weil
    Ereignisse dann gelöscht werden; das Ergebnis sofort in ab-test.md festhalten.
  - Die Datenbank rechnet (Funktion ab_test_auswerten), JavaScript zeigt nur an (textContent).
  - Test beenden: AB_TEST_AKTIV in js/tracking.js auf false setzen oder Fassung B fest übernehmen.
  - Stand: Test "Versandvorteil am Button" am 08.12.2026 vorzeitig beendet (Präsentationstermin),
    kein Nachweis eines Unterschieds, Fassung A bleibt, AB_TEST_AKTIV = false. Derzeit läuft kein Test.
- Chat-Assistent (KI, seit 09.12.2026, Details in chatbot-regeln.md und handbuch/22_chatbot.md):
  - Der Claude-Schlüssel steht NUR in Supabase (Edge Functions → Secrets, Name
    ANTHROPIC_API_KEY). Nie in eine Datei, einen Commit, einen Prompt oder einen Screenshot,
    auch nicht teilweise. Ich trage ihn selbst ein. Taucht er irgendwo auf: sofort anhalten,
    mich warnen, Schlüssel in der Claude Console sperren lassen.
  - Weg einer Frage: js/chat.js → Funktion "chat" bei Supabase → Claude (Haiku 5.5,
    claude-haiku-5-5) → zurück. Der Browser spricht nie direkt mit Claude.
  - Antwortvorschläge (Bonus 2, seit 10.12.2026): art "vorschlag" in derselben Funktion, nur
    mit Login-Token eines Admins (Prüfung ist_admin() mit diesem Token, kein Server-Schlüssel);
    die Funktion lädt das Anliegen selbst, nur das Anliegen geht maskiert an Claude (nie Name
    oder E-Mail); eigene Anweisung ANWEISUNG_VORSCHLAG (Original: chatbot-regeln.md Abschnitt 5,
    VORSCHLAG_VERSION in beiden erhöhen); Protokoll mit art = 'vorschlag' ohne Texte.
    CORS erlaubt dafür zusätzlich den Header authorization.
  - Antwort per E-Mail (Bonus 3, 11.12.2026): VORBEREITET, NICHT LIVE GETESTET. Art "senden" in
    derselben Funktion, nur Admin-Token, Empfänger nur aus der Datenbank, Demo-Sperre (nur
    Adressen aus Secret TEST_EMPFAENGER), höchstens 20 pro Tag, nur einmal je Anfrage
    (Rechte: kontaktanfragen.sql Teil 2b). Abgebrochen, weil Brevo eine private
    Telefonnummer verlangte; die gebe ich nicht an. Darum sind BREVO_API_KEY, BREVO_ABSENDER
    und TEST_EMPFAENGER NICHT eingetragen, und es wird nichts verschickt. Nicht neu
    vorschlagen. Würde es doch aktiviert: Absatz zu Brevo in datenschutz.html ergänzen.
  - Systemanweisung: Original in chatbot-regeln.md, Kopie als SYSTEMANWEISUNG in
    supabase/functions/chat/index.ts. Bei jeder Änderung beide gleich halten,
    ANWEISUNG_VERSION in beiden erhöhen, im Dashboard "Deploy updates", danach die
    betroffenen Testfragen erneut stellen und das Ergebnis eintragen.
  - Wissen nur aus dem Shop, und zwar aus der Datenbank (seit 10.12.2026): Die Funktion liest
    bei jeder Frage mit dem öffentlichen Schlüssel produkte, set_inhalte,
    produkt_inhaltsstoffe und faq (nur aktive Zeilen) und hängt sie an die Anweisung an.
    Preise, Versand, Rückgabe und Bezahlung stehen NICHT mehr in der Anweisung. Ohne diese
    Daten wird Claude nicht gefragt. Der Server-Schlüssel dient nur dem Protokoll.
    Seit dem CMS (14.12.2026) wirkt jede veröffentlichte FAQ-Änderung sofort auch im Chat.
  - Weiterleitung (Bestellungen, Reklamationen, Mensch gewünscht): Formular im Chat (seit
    Version 7). Claude antwortet als JSON {antwort, aktion} (Structured Outputs); zusätzlich
    zeigt der Code das Formular bei Wörtern wie "Mensch" oder "Reklamation" (WUNSCH_NACH_MENSCH).
    Anfragen: höchstens 3 je Gespräch und 50 pro Tag, Claude wird dabei nicht gefragt.
  - Kostenbremse: höchstens 500 Zeichen je Frage (Fenster und Funktion), die letzten
    10 Nachrichten, 400 Tokens je Antwort, höchstens 1000 Antworten pro Tag.
  - Erlaubte Herkunft (CORS): https://arianeku.github.io (nur bis .io), http://localhost:8010,
    http://127.0.0.1:8010. Neue Adressen nur nach Absprache.
  - Vor der ersten Frage sichtbar: KI-Hinweis, keine persönlichen Daten, 30 Tage, Link zum
    Datenschutz. Antworten nur mit textContent anzeigen.
  - E-Mail, Telefon und IBAN werden in der Funktion durch Platzhalter ersetzt, bevor etwas
    zu Claude geht oder gespeichert wird. Das ganze Protokoll ist nur im Dashboard lesbar;
    die Website hat keine Rechte auf die Tabelle chat_protokoll. In der Verwaltung sieht der
    Admin nur, was die Funktionen chat_auswerten() (Summen) und chat_fragen_lesen() (Fragen
    der letzten 30 Tage, ohne Antworten) herausgeben. Mehr nur nach Absprache, zuerst in
    datenmodell.md und datenschutz.html (Abschnitt 9, "Was speichern wir?").
    Texte nach 30 Tagen geleert, Zeilen nach 12 Monaten gelöscht.
- Spracheingabe im Chat (seit 15.12.2026, Details in sprachfunktion-plan.md und
  handbuch/26_sprachfunktion.md):
  - Die Erkennung macht der Browser (Web Speech API, SpeechRecognition bzw.
    webkitSpeechRecognition), kein bezahlter Dienst, kein Schlüssel, keine neue Adresse in der CSP.
    Audio geht nie an den Shop, Supabase oder Claude. Claude kann kein Audio.
  - Knopf "Sprechen" nur, wenn der Browser es kann und die Seite sicher ist (nicht in Firefox).
  - Vor dem ersten Start im Besuch ein Hinweis mit zwei gleichwertigen Knöpfen ("Lieber tippen",
    "Verstanden, Mikrofon starten"); Zustimmung nur im Arbeitsspeicher, nichts im Browser-Speicher.
  - Erkannter Text kommt NUR ins Textfeld (höchstens 500 Zeichen), nie automatisch senden.
  - Erkennung auf dem Gerät (processLocally) nur, wenn available() "available" meldet; kein
    Modell-Download anstoßen. Sonst Server-Modus des Browser-Herstellers mit Hinweis.
  - Ändert sich der Hinweis-Text oder der Ablauf: datenschutz.html (Abschnitt 9, Anker
    #spracheingabe, Überblick-Tabelle, Stand-Datum) und handbuch/26_sprachfunktion.md nachziehen.
  - Was immer gelten muss, im Code absichern, nicht nur in der Anweisung (Beispiel:
    befehlsformAusschreiben in index.ts). Die Anweisung ist eine Bitte, keine Garantie.
  - Testfragen vorher fragen: Jede Frage kostet etwas aus dem gemeinsamen Guthaben.
- SQL in Supabase: Nach jedem Lauf im SQL Editor mit einer kurzen Prüfabfrage nachsehen, ob die
  Änderung wirklich in der Datenbank angekommen ist (Spalte, Regel, Funktion). Eine fehlende
  Fehlermeldung allein ist kein Beweis.
- Lokale Vorschau: .claude/launch.json, Eintrag "website" auf Port 8010
  (Port 8000 ist von einem anderen Projekt belegt).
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
- Pflichtseiten: Impressum und Datenschutz enthalten nur Platzhalter in eckigen Klammern
  (keine echte Adresse) und den Hinweis, dass ein echter Shop sie vollständig und
  fachkundig geprüft bräuchte. Neue Seiten bekommen dieselbe Fußzeile mit Impressum,
  Datenschutz und Bildnachweis.
- Suchmaschinen (SEO, seit 14.12.2026, Details in handbuch/25_cms.md): Jede Seite hat einen
  eigenen <title> mit "– Alma Pure (Demo-Shop)" und eine eigene meta description, genau eine <h1>.
  Öffentliche Seiten: <link rel="canonical"> mit https://arianeku.github.io/alma-pure-shop/… und ein
  Eintrag in website/sitemap.xml. Interne Seiten (Warenkorb, Kasse, Anmelden, Registrieren, Konto,
  Verwaltung, 404): <meta name="robots" content="noindex">, nicht in die Sitemap. Produktseite:
  Titel, Beschreibung und canonical setzt js/produktseite.js (SHOP_ADRESSE). Kommt ein Produkt
  dazu oder fällt eines weg: sitemap.xml anpassen. Keine robots.txt (wirkt im Unterordner
  /alma-pure-shop/ nicht). Keine strukturierten Produktdaten (CSP, erfundene Angebote).
- PageSpeed (seit 14.12.2026, Details in handbuch/25_cms.md): Nichts darf nach dem ersten Zeichnen
  den Inhalt verschieben (Layout Shift). Was oben auf der Seite erscheint, muss sofort feststehen;
  Bilder immer mit width und height. Das Startbild hat fetchpriority="high". main hat
  min-height: 100vh (style.css Abschnitt 1), damit die Fußzeile nicht springt, wenn Inhalte
  aus der Datenbank nachkommen. Bewusst nicht umgesetzt:
  längere Cache-Dauer (legt GitHub Pages fest), mehrere Bildgrößen (srcset), Schriften vorab laden.
- Datenschutzerklärung aktuell halten (seit 11.12.2026, Details in handbuch/24_rechtstexte.md):
  - Bei jedem neuen Dienst (neue Adresse in connect-src, neue Edge Function, neuer Anbieter),
    jeder neuen Tabelle oder Spalte mit Personendaten, jedem neuen Eintrag im Browser-Speicher
    und jeder geänderten Löschfrist: datenschutz.html im selben Arbeitsschritt anpassen
    (Überblick-Tabelle UND Abschnitt) und das Stand-Datum oben und in Abschnitt 15 setzen.
  - Je Verarbeitung immer dieselben Angaben: was, wozu, Rechtsgrundlage, Empfänger,
    Drittland mit Absicherung, Speicherdauer. Bei berechtigtem Interesse (lit. f) die
    Verarbeitung auch im Kasten "Dein Widerspruchsrecht" nennen.
  - Nur beschreiben, was der Shop wirklich tut: nichts Kopiertes (kein Google, kein
    Newsletter), nichts Vorbereitetes, das nicht läuft (z. B. Brevo).
  - Gesetze mit aktuellem Namen: DDG (nicht TMG), TDDDG (nicht TTDSG). Kein OS-Link.
  - Supabase-Region ist Irland (eu-west-1), nicht Frankfurt.
- Texte auf der Website: ruhig, respektvoll, erwachsen, Ansprache mit "du" (klein geschrieben:
  du, dich, dir, dein). Gilt überall: auch Datenschutz, Impressum, Verwaltung und Fehlermeldungen
  der Datenbank. Befehlsformen ausgeschrieben ("prüfe", nicht "prüf").
  Seit 09.12.2026 (vorher "Sie"; Grund: fast alle vergleichbaren Pflegemarken duzen).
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
