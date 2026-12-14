# 2. Aufbau und Dateien

[← Idee und Konzept](01_idee_und_konzept.md) · [Übersicht](README.md) · [Weiter: Startseite und Gestaltung →](03_startseite_und_gestaltung.md)

## Der Projektordner

Stand 11.12.2026. Der Ordner ist mit dem Shop gewachsen; in Klammern steht das Kapitel, in dem
eine Datei dazugekommen ist.

```
alma_pure_shop/
├── website/                   ← nur dieser Ordner wird veröffentlicht
│   ├── index.html             Startseite
│   ├── produkte.html          Produktübersicht
│   ├── produkt.html           Produktseite (eine für alle Produkte)
│   ├── warenkorb.html         Warenkorb
│   ├── kasse.html             Kasse: Kundenangaben und Demo-Bestellung
│   ├── kontakt.html           Kontaktformular
│   ├── fragen.html            Häufige Fragen (aufklappbar)
│   ├── philosophie.html       Unsere Philosophie
│   ├── registrieren.html      Kundenkonto anlegen (Kap. 14)
│   ├── anmelden.html          Anmelden (Kap. 14)
│   ├── konto.html             „Mein Konto“ (Kap. 14)
│   ├── verwaltung.html        Verwaltung, nur für Admins (Kap. 16)
│   ├── impressum.html         Impressum nach § 5 DDG, Platzhalter in eckigen Klammern (Kap. 24)
│   ├── datenschutz.html       Datenschutzerklärung nach Art. 13 DSGVO (Kap. 24)
│   ├── bildnachweis.html      Herkunft der Bilder
│   ├── 404.html               Fehlerseite „Seite nicht gefunden“ (ohne Statistik)
│   ├── css/style.css          das gesamte Aussehen aller Seiten
│   ├── js/
│   │   ├── produkte.js        Produktdaten (gespeicherter Stand), Bilder, Produktkarten
│   │   ├── warenkorb.js       Warenkorb-Logik
│   │   ├── formular.js        Hilfen für Formulare (Eingaben prüfen, Fehlermeldungen)
│   │   ├── supabase-config.js Adresse und öffentlicher Schlüssel der Datenbank (Kap. 13)
│   │   ├── datenbank.js       holt die Produktdaten aus der Datenbank (Kap. 13)
│   │   ├── konto.js           Menüpunkt „Anmelden“ / „Mein Konto“, Anmeldung (Kap. 14)
│   │   ├── einwilligung.js    Einwilligungsbanner (Kap. 18), steht vor <main>
│   │   ├── kopfzeile.js       klappt das Handy-Menü sofort zu (Kap. 25, PageSpeed)
│   │   ├── tracking.js        zählt Ereignisse, nur mit Einwilligung (Kap. 18, 19)
│   │   ├── chat.js            Chatfenster „Fragen? KI-Chat“ (Kap. 22, 23)
│   │   ├── produktuebersicht.js, produktseite.js, warenkorbseite.js, kasse.js,
│   │   │   kontakt.js, registrieren.js, anmelden.js, kontoseite.js, verwaltung.js
│   │   │                      Seitenskripte: je eines für eine bestimmte Seite
│   │   ├── app.js             Menü-Button, Bestseller, „In den Warenkorb“ auf den Karten
│   │   └── vendor/            fremde Bibliothek supabase-js mit Lizenz und Quelle (Kap. 13)
│   ├── bilder/                fertige Bilder (WebP, SVG)
│   └── fonts/                 lokale Ersatzschriften
├── supabase/                  SQL für die Datenbank und die Funktion „chat“ (Kap. 12, 17–19, 22–23)
│   └── functions/chat/index.ts  Edge Function für den Chat-Assistenten
├── dokumentation/             Übersichtsseite zum Datenmodell (nicht Teil der Website, Kap. 11)
├── bilder-original/           Originalbilder und Lizenz-PDFs (NICHT bei Git/GitHub)
├── handbuch/                  dieses Handbuch
├── sicherung/                 erster Entwurf der Startseite (nicht verändern)
├── .github/workflows/         Anleitung für GitHub Pages
├── .claude/launch.json        Einstellung für die Vorschau
├── .claude/settings.json      Sicherheitsregeln für Claude Code (Kap. 20)
├── bildliste.md               interne Liste: woher stammt jedes Bild?
├── datenmodell.md             Bauplan der Datenbank (Kap. 11)
├── implementierungsplan.md    Plan der Statistik, Nachweis des Banners (Kap. 18)
├── ab-test.md                 Konzept und Ergebnis des A/B-Tests (Kap. 19)
├── chatbot-regeln.md          Original der Systemanweisung, Testfragen und -ergebnisse (Kap. 22, 23)
├── Konzept_Alma_Pure_1.md     das Konzept
├── CLAUDE.md                  Regeln für Claude Code
└── .gitignore                 was Git nicht sichern soll (z. B. `.env` mit Geheimnissen)
```

## Wie die Dateien zusammenspielen

Jede Seite ist eine eigene HTML-Datei. Alle Seiten binden **dieselbe** CSS-Datei ein.
So sieht der ganze Shop einheitlich aus, und eine Änderung an Farben wirkt überall.

```html
<link rel="stylesheet" href="css/style.css">
```

Am Ende jeder Seite stehen die Skripte **in einer festen Reihenfolge**. Am Anfang (Kapitel 4) waren
es nur drei: `produkte.js`, `warenkorb.js`, `app.js`. Heute sieht es auf der Produktübersicht so aus:

```html
<script src="js/produkte.js"></script>                 <!-- 1. Produktdaten und Karten -->
<script src="js/warenkorb.js"></script>                <!-- 2. Warenkorb, braucht die Produktdaten -->
<script src="js/vendor/supabase-js-2.119.0.js"></script> <!-- 3. Bibliothek für die Datenbank -->
<script src="js/supabase-config.js"></script>          <!-- 4. Adresse und öffentlicher Schlüssel -->
<script src="js/datenbank.js"></script>                <!-- 5. aktuelle Produktdaten aus der Datenbank -->
<script src="js/konto.js"></script>                    <!-- 6. Anmelden / Mein Konto -->
<script src="js/tracking.js"></script>                 <!-- 7. Statistik (nur mit Einwilligung) -->
<script src="js/produktuebersicht.js"></script>        <!-- 8. Seitenskript dieser Seite -->
<script src="js/chat.js"></script>                     <!-- 9. Chatfenster -->
<script src="js/app.js"></script>                      <!-- 10. Allgemeines, immer zuletzt -->
```

**Zwei Skripte stehen seit dem PageSpeed-Check ([Kapitel 25](25_cms.md)) weiter oben:**
`js/kopfzeile.js` direkt nach der Kopfzeile und `js/einwilligung.js` direkt vor `<main>`. Beide
verändern, was ganz oben zu sehen ist (Menü zu, Banner da). Stünden sie unten, würde der schon
gezeichnete Inhalt nachträglich springen.

Seiten ohne Produkte (z. B. das Impressum) lassen `produkte.js` und `datenbank.js` weg und haben kein
Seitenskript. Zwei bewusste Ausnahmen: `verwaltung.html` lädt kein `chat.js`, und `404.html` lädt
weder `tracking.js` noch `chat.js` (ein vertippter Pfad soll nicht gezählt werden).

**Warum die Reihenfolge?** Der Browser liest die Skripte von oben nach unten. Ein Skript kann nur
Funktionen benutzen, die vorher geladen wurden. Darum steht `app.js` immer am Ende, und die
Seitenskripte stehen immer **nach** `tracking.js`: Sonst könnte beim ersten Besuch ein Ereignis
verloren gehen (siehe [Kapitel 18](18_statistik.md)).

**Grundidee „jede Information nur an einer Stelle“:** Am Anfang standen Name, Preis und Bild eines
Produkts nur in `js/produkte.js`. Seit [Kapitel 13](13_datenbank_anbindung.md) kommen Name, Preis
und Kurztext aus der **Datenbank**; `produkte.js` liefert Bilder und Texte und dient als gespeicherter
Stand. Startseite, Übersicht, Produktseite und Warenkorb holen sich die Angaben von dort. Ändert sich
ein Preis, ändert man ihn an einer Stelle.

## Die Vorschau starten

Die Seiten lassen sich zwar per Doppelklick öffnen, besser ist aber ein kleiner Webserver auf dem
eigenen Rechner. Dann verhält sich alles wie im Internet.

**In Claude Code (Desktop-App):** Die Vorschau „website“ ist in `.claude/launch.json` eingetragen.
Claude startet sie und öffnet die Seite im eingebauten Browser.

**Von Hand in PowerShell** (im Projektordner):

```powershell
cd C:\Users\arian\Projekte\alma_pure_shop
```

```powershell
python -m http.server 8010 --directory website
```

Dann im Browser öffnen: http://localhost:8010
(`localhost` = der eigene Rechner, `8010` = die „Tür“, an der der Server wartet.)
Beenden mit **Strg + C** im PowerShell-Fenster.

> **Warum 8010 und nicht 8000?** Port 8000 ist von einem anderen Projekt belegt. Außerdem erlaubt
> der Chat-Assistent Anfragen nur von `http://localhost:8010`, `http://127.0.0.1:8010` und der
> Live-Seite (siehe [Kapitel 22](22_chatbot.md)). Mit einem
> anderen Port funktioniert der Chat in der Vorschau nicht.

## Die Handyansicht prüfen

Im Browser **F12** drücken (Entwicklerwerkzeuge), dann das Symbol mit Handy und Tablet anklicken
(oder **Strg + Umschalt + M**). Oben eine Gerätegröße wählen, z. B. 375 Pixel Breite.

[← Idee und Konzept](01_idee_und_konzept.md) · [Übersicht](README.md) · [Weiter: Startseite und Gestaltung →](03_startseite_und_gestaltung.md)
