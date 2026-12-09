# 2. Aufbau und Dateien

[← Idee und Konzept](01_idee_und_konzept.md) · [Übersicht](README.md) · [Weiter: Startseite und Gestaltung →](03_startseite_und_gestaltung.md)

## Der Projektordner

```
alma_pure_shop/
├── website/                ← nur dieser Ordner wird veröffentlicht
│   ├── index.html          Startseite
│   ├── produkte.html       Produktübersicht
│   ├── produkt.html        Produktseite (eine für alle Produkte)
│   ├── warenkorb.html      Warenkorb
│   ├── kasse.html          Kasse: Kundenangaben und Demo-Bestellung
│   ├── kontakt.html        Kontaktformular
│   ├── fragen.html         Häufige Fragen (aufklappbar)
│   ├── philosophie.html    Unsere Philosophie
│   ├── impressum.html      Platzhalter
│   ├── datenschutz.html    Platzhalter
│   ├── bildnachweis.html   Herkunft der Bilder
│   ├── 404.html            Fehlerseite „Seite nicht gefunden“ (ohne Statistik)
│   ├── css/style.css       das gesamte Aussehen aller Seiten
│   ├── js/produkte.js      Produktdaten und Produktkarten
│   ├── js/warenkorb.js     Warenkorb-Logik
│   ├── js/formular.js      Hilfen für Formulare (Eingaben prüfen, Fehlermeldungen)
│   ├── js/app.js           Menü-Button, Bestseller, Klick auf „In den Warenkorb“
│   ├── bilder/             fertige Bilder (WebP, SVG)
│   └── fonts/              lokale Ersatzschriften
├── bilder-original/        Originalbilder und Lizenz-PDFs (NICHT bei Git/GitHub)
├── handbuch/               dieses Handbuch
├── sicherung/              erster Entwurf der Startseite (nicht verändern)
├── .github/workflows/      Anleitung für GitHub Pages
├── .claude/launch.json     Einstellung für die Vorschau
├── bildliste.md            interne Liste: woher stammt jedes Bild?
├── Konzept_Alma_Pure_1.md  das Konzept
├── CLAUDE.md               Regeln für Claude Code
└── .gitignore              was Git nicht sichern soll
```

## Wie die Dateien zusammenspielen

Jede Seite ist eine eigene HTML-Datei. Alle Seiten binden **dieselbe** CSS-Datei ein.
So sieht der ganze Shop einheitlich aus, und eine Änderung an Farben wirkt überall.

```html
<link rel="stylesheet" href="css/style.css">
```

Am Ende der Seiten mit Produkten (Startseite, Übersicht, Produktseite, Warenkorb) stehen die
Skripte **in dieser Reihenfolge**. Einfache Seiten wie das Impressum brauchen nur `warenkorb.js`
(für den Zähler in der Kopfzeile) und `app.js` (für den Menü-Button).

```html
<script src="js/produkte.js"></script>   <!-- 1. Daten: die Produktliste -->
<script src="js/warenkorb.js"></script>  <!-- 2. Warenkorb, braucht die Produktdaten -->
<script src="js/app.js"></script>        <!-- 3. Allgemeines, braucht beides -->
```

**Warum die Reihenfolge?** Der Browser liest die Skripte von oben nach unten. `app.js` benutzt
Funktionen aus `produkte.js` und `warenkorb.js`. Die müssen also vorher geladen sein.

**Grundidee „jede Information nur an einer Stelle“:** Name, Preis und Bild eines Produkts stehen
nur in `js/produkte.js`. Startseite, Übersicht, Produktseite und Warenkorb holen sich die Angaben
von dort. Ändert sich ein Preis, ändert man ihn an einer Stelle.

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
python -m http.server 8000 --directory website
```

Dann im Browser öffnen: http://localhost:8000
(`localhost` = der eigene Rechner, `8000` = die „Tür“, an der der Server wartet.)
Beenden mit **Strg + C** im PowerShell-Fenster.

## Die Handyansicht prüfen

Im Browser **F12** drücken (Entwicklerwerkzeuge), dann das Symbol mit Handy und Tablet anklicken
(oder **Strg + Umschalt + M**). Oben eine Gerätegröße wählen, z. B. 375 Pixel Breite.

[← Idee und Konzept](01_idee_und_konzept.md) · [Übersicht](README.md) · [Weiter: Startseite und Gestaltung →](03_startseite_und_gestaltung.md)
