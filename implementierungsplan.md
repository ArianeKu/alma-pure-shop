# Implementierungsplan: Statistik für Alma Pure (DemoShop)

Stand: 04.12.2026 · Status: abgestimmt, umgesetzt (Bonus: begin_checkout) · Grundlage: Kursunterlagen Tag 49 (Webanalyse im Shop), CLAUDE.md des Projekts

> Hinweis: Dies ist ein Demo-Shop mit erfundenen Testdaten. Rechtliche Angaben sind keine Rechtsberatung und müssten für einen echten Shop geprüft werden.

## 1. Ziele und Fragen

Ziel: Verstehen, wie Besucherinnen den Demo-Shop nutzen, und erkennen, wo sie vor oder nach dem Warenkorb aussteigen.

| Nr. | Frage | Beantwortet durch |
|---|---|---|
| F1 | Welche Produkte werden am häufigsten angesehen? | view_item |
| F2 | Wie viele Besuche legen etwas in den Warenkorb, wie viele bestellen? | add_to_cart, purchase |
| F3 | Wo steigen Besucherinnen aus? | Trichter aus view_item, add_to_cart, view_cart, begin_checkout (Bonus), purchase |
| F4 | Welche Produkte werden aus dem Warenkorb wieder entfernt? | remove_from_cart |

(Die Fragen sind ein Vorschlag. Bitte in eigenen Worten anpassen.)

## 2. Kennzahlen

Jede Quote braucht ihre Grundlage: Anteil wovon? Gezählt wird je Sitzung.

| Kennzahl | Rechnung |
|---|---|
| Warenkorb-Quote | Sitzungen mit add_to_cart ÷ alle Sitzungen |
| Bestellquote | Sitzungen mit purchase ÷ alle Sitzungen |
| Abbruch im Warenkorb | Sitzungen mit add_to_cart, aber ohne purchase ÷ Sitzungen mit add_to_cart |
| Trichter | Sitzungen insgesamt → mit view_item → mit add_to_cart → mit view_cart → mit begin_checkout → mit purchase (jeweils Anzahl und Anteil) |
| Zahlen je Produkt | je Produkt: wie oft angesehen (view_item), in den Warenkorb gelegt (add_to_cart), wieder entfernt (remove_from_cart) |

Testrechnung (Folie 11): 50 Sitzungen, 12 mit Warenkorb, 3 mit Bestellung ergibt Warenkorb-Quote 24 %, Bestellquote 6 %, Abbruch 9 von 12 = 75 %.

## 3. Messplan

| Ereignis | Auslöser | Details | Frage |
|---|---|---|---|
| page_view | jede Seite ist geladen | Seite (nur Pfad, ohne Adresszusatz nach ?) | Grundlage für Sitzungen |
| view_item | Produktseite zeigt ein Produkt | Produkt, Preis | F1 |
| add_to_cart | Artikel liegt wirklich im Warenkorb | Produkt, Menge, Wert | F2 |
| remove_from_cart | Artikel wurde aus dem Warenkorb genommen | Produkt, Menge | F4 |
| view_cart | Warenkorbseite ist geladen | Anzahl Artikel, Summe (Warenwert ohne Versand) | F3 |
| begin_checkout (Bonus, Schritt 12) | Kasse ist geladen, der Warenkorb ist nicht leer | Anzahl Artikel, Summe (Warenwert ohne Versand); keine Formulareingaben | F3 |
| purchase | Demo-Bestellung wurde von der Datenbank bestätigt | Summe (Warenwert ohne Versand), Anzahl Artikel (**ohne Bestellnummer**, entschieden am 04.12.2026, siehe Abschnitt 9) | F2 |

- Zu jedem Ereignis: Zeitpunkt (mit Zeitzone), Seite, Sitzungsnummer.
- **Neu (07.12.2026, abgestimmt), A/B-Test:** Während des Tests trägt jedes Ereignis zusätzlich die Fassung der Produktseite (`variante`: `a` oder `b`, je Besuch ausgelost). Kein neues Ereignis. Konzept, Rolle der Ereignisse im Test und Kennzahlen in `ab-test.md`, Spalte in `datenmodell.md`.
- Namen: Standardnamen wie bei Google Analytics, damit ein späterer Werkzeugwechsel möglich bleibt. Gezählt wird erst, wenn die Handlung passiert ist.
- Nicht erfasst werden: Namen, E-Mail-Adressen, IP-Adresse, Adressen, Eingaben in Formulare, Konto-ID, Besucherkennung, Bestellnummer. (Der Datenbank-Anbieter verarbeitet IP-Adressen ohnehin technisch für die Sicherheit, z. B. um Anmeldungen je IP-Adresse zu begrenzen. Das ist erlaubt, in die Statistik gehört sie nicht.) Es gibt keine Wiedererkennung über mehrere Besuche.
- Nicht Teil des Plans (bewusst): Herkunft der Besucher, Geräteberichte, Scrolltiefe, Heatmaps, Kampagnen (Grenzen des Eigenbaus, Folie 18).

## 4. Einwilligung und Datenschutz

Grundlage: § 25 TDDDG. Auch localStorage und sessionStorage brauchen für Statistik eine Einwilligung, selbst wenn nichts den Browser verlässt.

**Ohne Einwilligung** (bleibt wie bisher): Warenkorb (erst, wenn etwas hineingelegt wird), Anmeldung, die Banner-Entscheidung selbst (ohne Kennung).
**Erst nach dem „Ja“:** Sitzungsnummer, alle Ereignisse, jede Übertragung an die Datenbank.

Banner:

- erscheint beim ersten Besuch, bis zur Entscheidung wird nichts gezählt
- „Alles ablehnen“ und „Alle akzeptieren“ auf der ersten Ebene, gleich groß, gleich gestaltet
- nichts vorausgewählt, kein Schließen-Kreuz, das als Zustimmung zählt
- Information: Zweck (Statistik zur Shop-Verbesserung), Speicherdauer (30 Tage), wer Zugriff hat (nur Betreiber; Datenbank-Anbieter als Auftragsverarbeiter), Link zur Datenschutzseite
- Barrierefrei: Kontrast, mindestens 16 px, per Tastatur bedienbar, auch bei 320 px Breite nutzbar
- Ton: ruhig, respektvoll, Ansprache mit „du“ (bis 08.12.2026 mit „Sie“; der Bannertext wird
  mit der Umstellung geändert, dann EINWILLIGUNG_VERSION erhöhen und Nachweis in Abschnitt 12)

- **Entscheidung speichern:** im localStorage, nur Wert und Zeitpunkt, ohne Kennung (Schlüssel z. B. `alma-pure-einwilligung`).
- **Widerruf:** Link „Datenschutz-Einstellungen“ in der Fußzeile jeder Seite öffnet den Banner wieder. Nach Widerruf oder Ablehnen wird nichts mehr gezählt und die Sitzungsnummer gelöscht.
- **Nachweis:** Ablauf und Banner-Text (mit Version und Datum) im Plan festhalten.

**Datenschutzseite** (Platzhalter bleibt, Statistik-Teil muss zur Technik passen): Verantwortlicher (Platzhalter), Zweck, Rechtsgrundlage (Einwilligung), welche Daten, wo (Irland, EU; Supabase-Region eu-west-1) und wie lange (30 Tage), Empfänger (Datenbank-Anbieter), Rechte inkl. Widerruf und Beschwerde. Dazu ein Hinweis, dass der Datenbank-Anbieter IP-Adressen technisch für die Sicherheit verarbeitet, diese aber nicht in der Statistik stehen.

## 5. Datenfluss und Speicherort

- **Mit „Ja“:** Browser → Supabase-Tabelle `ereignisse` (Region eu-west-1, Irland) → Statistik-Tab nur für den Admin
- **Mit „Nein“:** keine Ereignisse, nichts gesendet, gespeichert bleibt nur die Entscheidung
- **Speicherdauer:** 30 Tage, danach automatisch löschen (Pflicht laut Aufgabe; geplanter Datenbank-Job, Claude Code prüft, ob der Tarif das erlaubt, sonst Alternative besprechen)
- **Erlaubte Ereignisse:** zunächst nur die sechs aus dem Messplan (Prüfregel in der Tabelle); Erweiterungen nur über den Bonus-Schritt
- **Sitzung:** eigene Zufallsnummer im sessionStorage, endet nach 30 Minuten ohne Aktivität, dann neue Nummer
- **Zeit und Währung:** Zeit mit Zeitzone, Beträge in Cent

Tabelle `ereignisse` (Entwurf, wird zuerst in datenmodell.md abgestimmt):

| Spalte | Inhalt |
|---|---|
| id | automatische Nummer |
| zeitpunkt | Zeit mit Zeitzone, Standard: jetzt |
| ereignis | nur die erlaubten Namen (Prüfregel; sechs, seit dem Bonus sieben) |
| seite | Pfad, begrenzte Länge |
| sitzung | zufällige Sitzungsnummer, begrenzte Länge |
| produkt_id | optional, Verweis auf produkte |
| menge | optional, ganze Zahl |
| wert_cent | optional, ganze Zahl |
| anzahl_artikel | optional, ganze Zahl |
| ~~bestellnummer~~ | entfällt (entschieden am 04.12.2026, siehe Abschnitt 9) |
| variante | optional, `a` oder `b` (neu 07.12.2026, A/B-Test, siehe `ab-test.md`) |

## 6. Rollen und Rechte

| Rolle | darf | darf nicht |
|---|---|---|
| Besucher (nicht angemeldet) | Ereignis eintragen (nur nach „Ja“) | lesen, ändern, löschen |
| Kunde (angemeldet) | Ereignis eintragen (nur nach „Ja“) | Statistik sehen, lesen, ändern, löschen |
| Admin | Statistik lesen, Ereignisse löschen (auch die Testdaten) | ändern |

- **Technik:** grant nur das Nötigste, Row Level Security mit Regel „einfügen für alle, lesen und löschen nur Admin (profiles.rolle = 'admin')“. Beim Eintragen die Antwort nicht anfordern (kein Lesen nötig).
- **Admin zählt sich nicht selbst:** Ereignisse werden nicht gesendet, wenn die angemeldete Person Admin ist. Testdaten vor dem „Start“ löschen.
- **Geheimnisse:** Es wird kein neuer Schlüssel gebraucht. Nur der Publishable Key ist in der Website. Secret Key, service_role und Datenbank-Passwort kommen nie in Code oder auf GitHub. Taucht einer auf: sofort anhalten.

## 7. Umsetzung in Schritten

Arbeitsweise: ein Schritt, danach testen, danach Stand sichern. Planen und Texte hier im Projektchat, Dateien ändern im Claude-Code-Tab (erst Plan-Modus, Plan zeigen lassen).

| Schritt | Inhalt | Wo | Test | Commit-Vorschlag |
|---|---|---|---|---|
| 0 | Plan abstimmen, als implementierungsplan.md speichern | Chat, dann Code | Offene Entscheidungen sind geklärt | „Implementierungsplan Statistik angelegt“ |
| 1 | Tabelle ereignisse in datenmodell.md und dokumentation/datenmodell.html eintragen | Code | Sie können jede Spalte erklären | „Datenmodell um Ereignisse erweitert“ |
| 2 | schema.sql: Tabelle, Prüfregeln, grant, RLS, Löschung nach 30 Tagen; Test-SQL; SQL von Claude wie ein Angreifer prüfen lassen (falsche Namen, zu lange Texte, Lesen, Ändern und Löschen als Besucher und Kunde); SQL im SQL Editor ausführen (macht Sie) | Code, dann SQL Editor | Test-SQL läuft, Rechte wie in Abschnitt 6, Angreifer-Prüfung ohne offenen Befund | „Statistik-Tabelle mit Rechten in schema.sql“ |
| 3 | js/einwilligung.js: Banner, Entscheidung speichern, Widerruf; Fußzeilen-Link auf allen Seiten; CSS | Code | Test 1, 2, 4 | „Einwilligungsbanner mit Widerruf“ |
| 4 | js/tracking.js: Einwilligung prüfen, Sitzung, Admin ausnehmen, Senden an Supabase | Code | Ein Testereignis erscheint im Table Editor, nur nach „Ja“ | „Tracking-Grundgerüst mit Einwilligungsprüfung“ |
| 5 | Ereignisse einzeln einbauen: page_view, view_item, add_to_cart, remove_from_cart, view_cart, purchase | Code | Jedes Ereignis genau einmal im Table Editor | „Ereignisse nach Messplan eingebaut“ |
| 6 | Datenschutzseite: Abschnitt Statistik | Chat (Text), Code (Einbau) | Text passt zu Banner und Technik | „Datenschutzseite: Angaben zur Statistik“ |
| 7 | Statistik-Tab in verwaltung.html mit Kennzahlen, Trichter vom Besuch bis zur Bestellung und Zahlen je Produkt; die Datenbank rechnet (SQL-Ansicht oder Funktion), nicht JavaScript | Code | Test 3, 5, 6 | „Statistik-Tab für Admins“ |
| 8 | Regeln in CLAUDE.md, Kapitel im handbuch/ ergänzen | Code | CLAUDE.md nennt neue Dateien und Regeln | „Dokumentation zur Statistik ergänzt“ |
| 9 | Lokale Gesamtprüfung: Tests 1 bis 6 und 8 aus Abschnitt 8, Rechte mit beiden Testkonten | Chat und Browser | alle Erwartungen erfüllt | „Statistik lokal geprüft“ |
| 10 | Testdaten löschen (als Admin), Shop veröffentlichen (GitHub Pages) | Code und Sie | Tabelle leer, Shop online erreichbar | „Statistik veröffentlicht“ |
| 11 | Online testen: Test 7 mit Webbkoll, beide Testkonten noch einmal; danach nur die Shop-Adresse in die Kursgruppe geben und prüfen, ob das Dashboard die Besuche zeigt | Chat und Browser | Besuche der Gruppe erscheinen im Dashboard | – |
| 12 | Bonus: eigene zusätzliche Zählung, erst in den Plan, dann in Tabelle (Prüfregel erweitern), dann in Code | Chat und Code | wie Schritte 1 bis 5 | „Bonus-Ereignis ergänzt“ |

Regeln aus der CLAUDE.md, die dabei gelten: keine Skript-Blöcke im HTML, nur eigene Dateien in js/; neue Seiten und neue Dateien bekommen dieselbe CSP-Zeile und Fußzeile; neue Server nur mit Eintrag in connect-src (Supabase ist bereits der einzige Gesprächspartner); nichts von fremden Servern laden; Änderungen am Datenmodell zuerst in datenmodell.md; Commit und Push nur auf ausdrückliche Bitte, vorher Prüfung auf Geheimnisse und echte Personendaten.

## 8. Testplan

| Nr. | Prüfung | Erwartung |
|---|---|---|
| 1 | Erster Besuch (neues privates Fenster) | Banner sichtbar, in der Datenbank kein neues Ereignis |
| 2 | „Alles ablehnen“ | Shop funktioniert, nichts wird gezählt, im Browser-Speicher nur die Entscheidung |
| 3 | „Alle akzeptieren“, jedes Ereignis einmal auslösen | jedes Ereignis steht genau einmal in der Tabelle, ohne Personendaten |
| 4 | Widerruf über den Fuß | erreichbar von jeder Seite, danach wird nichts mehr gezählt, Sitzungsnummer gelöscht |
| 5 | Nachrechnen | Kennzahlen im Statistik-Tab stimmen mit der Handrechnung überein (z. B. Testrechnung aus Abschnitt 2) |
| 6 | Rechte | ohne Login und als Kunde: kein Statistik-Tab, keine Daten, auch nicht über die Adresse; als Admin: sichtbar, Admin-Besuche zählen nicht |
| 7 | Online | alles noch einmal, auch bei 320 Pixel Breite und mit Tastatur; Webbkoll zeigt nur Supabase und die eigene Seite; keine Fehler in der Konsole (CSP) |
| 8 | Angreifer-Test: mit dem öffentlichen Schlüssel direkt versuchen, ein unbekanntes Ereignis oder einen sehr langen Text einzutragen und als Besucher oder Kunde zu lesen, zu ändern und zu löschen | alles wird abgelehnt |

## 9. Entscheidungen

**Entschieden:**

- Die Auswertung rechnet die Datenbank (SQL-Ansicht oder Funktion), nicht JavaScript.
- Ereignisse werden nach 30 Tagen automatisch gelöscht.
- Der Admin darf lesen und löschen, nicht ändern.
- Die IP-Adresse gehört nicht in die Statistik. Der Datenbank-Anbieter verarbeitet sie technisch für die Sicherheit; das steht als Hinweis im Datenschutz-Platzhalter.
- begin_checkout ist kein Muss. Zusätzliche Zählungen kommen als Bonus am Ende (Schritt 12).
- **Neu (04.12.2026): Keine Bestellnummer im purchase-Ereignis.** Begründung: Die Bestellnummer führt zu einer Bestellung mit Name, Adresse und E-Mail (auch bei Gästen). Mit ihr ließe sich die ganze Sitzung einer Person zuordnen, und die Statistik wäre nicht mehr ohne Personenbezug. purchase speichert deshalb nur Summe und Anzahl der Artikel; die Einzelartikel stehen in der Bestellung.
- **Neu (04.12.2026): Alle Beträge in der Statistik ohne Versand.** Begründung: Die Versandkosten stehen erst fest, wenn der Warenkorb vollständig ist (ab 79,00 € entfallen sie). Ohne Versand bedeutet der Betrag bei jedem Ereignis dasselbe (Wert der Produkte), und Warenkorb und Bestellung lassen sich vergleichen. So zählt auch Google Analytics.

- **Neu (04.12.2026), nach der Angreifer-Prüfung in Schritt 2:**
  - **Erlaubte Zeichen:** `seite` nur Buchstaben ohne Umlaute, Ziffern, `.`, `_`, `-`, `/` (kein `//`); `sitzung` nur im Format von `crypto.randomUUID()`. So passen dort keine Namen, E-Mail-Adressen oder Schadcode hinein.
  - **Zeit nur auf die volle Stunde:** Sonst ließe sich ein purchase über Uhrzeit und Warenwert einer Bestellung zuordnen. Die Statistik heißt deshalb ehrlich **„pseudonym“** (schwer zuzuordnen) statt „ohne Personenbezug“; Banner und Datenschutzseite sagen das genauso.
  - **Tagesgrenze:** höchstens 10 000 Ereignisse pro Tag, damit niemand die Datenbank vollschreiben und so das Bestellen lahmlegen kann. Mehr Schutz ginge nur mit eigenem Server.

- **Neu (04.12.2026): Bonus-Ereignis `begin_checkout` („Kasse geöffnet“).** Begründung: Im Trichter fehlte eine Stufe zwischen Warenkorb und Bestellung. Erst damit sieht man, ob Besucher schon im Warenkorb aufhören oder erst im Formular der Kasse. Gezählt nur bei gefülltem Warenkorb, mit denselben Angaben wie `view_cart` (Anzahl Artikel, Warenwert ohne Versand), keine Formulareingaben. Standardname wie bei Google Analytics.
  - **Banner-Text bleibt (Version 1).** Er nennt schon „welche Seiten … angesehen“ werden; die Kasse ist eine Seite, und im Browser-Speicher kommt nichts dazu. Die Datenschutzseite nennt die Kasse ausdrücklich. (Abwägung; in einem echten Shop mit der Datenschutzberatung klären.)

**Noch offen:** nichts.

## 10. Abgleich mit dem Projekt (04.12.2026)

Beim Speichern des Plans wurden die Namen mit dem bestehenden Stand verglichen:

- **`profiles.rolle = 'admin'`** passt. In `supabase/schema.sql` gibt es dafür schon die Funktion `public.ist_admin()`. Die RLS-Regeln für `ereignisse` nutzen sie, wie die übrigen Tabellen.
- **`verwaltung.html`** gibt es, sie hat aber **keine Reiter (Tabs)**, sondern drei Karten untereinander (Kundenkonten, Produkte, Bestellungen). „Statistik-Tab“ heißt deshalb: eine vierte Karte oder neu gebaute Reiter. Entscheidung in Schritt 7.
- **Verwaltung „nur lesen“:** So steht es in der CLAUDE.md. Weil der Admin Ereignisse löschen darf, wird die CLAUDE.md in Schritt 8 angepasst.
- **`produkt_id`** passt zu `produkte.id` (ganze Zahl). Löschregel „verhindern“ wie bei den anderen Tabellen (Produkte werden nie gelöscht, nur ausgeblendet).
- **Speicher-Schlüssel `alma-pure-einwilligung`** passt zu `alma-pure-anmeldung`. Der Warenkorb heißt anders (`almaPureWarenkorb`); das bleibt so.
- **Region:** Der ursprüngliche Plan nannte Frankfurt. Im Supabase-Dashboard (*Project Settings* → *General*) steht aber **eu-west-1 = Irland (Dublin)**, geprüft am 04.12.2026. Frankfurt wäre eu-central-1. Irland liegt ebenfalls in der EU, die DSGVO gilt dort genauso. Ein Umzug ist nicht nötig (in Supabase ginge das ohnehin nur über ein neues Projekt). Wichtig ist nur, dass Datenschutzseite und Banner später „Irland“ nennen.

## 11. Hinweise aus der Angreifer-Prüfung für spätere Schritte (04.12.2026)

- **Schritt 4 (tracking.js):**
  - Sitzungsnummer mit `crypto.randomUUID()` erzeugen; die Datenbank nimmt nur dieses Format an.
  - Als `seite` nur den Pfad schicken (`location.pathname`), ohne `?` und `#`. **Achtung lokal:** Wird der Shop als Datei geöffnet (`file://`), enthält der Pfad den Windows-Benutzernamen und einen Doppelpunkt (`/C:/Users/…`). Die Datenbank lehnt das ab; das Skript soll dann nur den Dateinamen schicken (z. B. `/produkt.html`).
  - Beim Eintragen **keine Antwort anfordern** (kein `.select()` nach `.insert()`), sonst scheitert es am fehlenden Leserecht.
  - Lehnt die Datenbank ab (z. B. Tagesgrenze), still weitermachen: Der Shop muss ohne Statistik genauso funktionieren.
- **Schritt 6 (Datenschutzseite) und Banner:** „pseudonym“, Zeit auf die volle Stunde, Region Irland, 30 Tage, Tagesgrenze erwähnen.
- **Schritt 6, Speicher im Browser (geprüft am 04.12.2026):**
  - Der Shop setzt **keine Cookies**. Er nutzt nur localStorage und sessionStorage. § 25 TDDDG gilt dafür genauso wie für Cookies.
  - **Satz korrigieren:** In `datenschutz.html` (Abschnitt „Keine fremden Dienste“) steht, es würden „keine Analyse-Werkzeuge“ geladen. Mit der Statistik ab Schritt 4 stimmt das nicht mehr.
  - **Alle vier Einträge erklären**, je mit Zweck, Speicherdauer und ob eine Zustimmung nötig ist:

    | Eintrag | Ablage | Zweck | Zustimmung nötig? |
    |---|---|---|---|
    | `almaPureWarenkorb` | localStorage | Warenkorb (js/warenkorb.js) | Nein, die Besucherin möchte den Warenkorb nutzen |
    | `alma-pure-anmeldung` | localStorage | Anmeldung am Kundenkonto (js/konto.js) | Nein, die Besucherin meldet sich selbst an |
    | `alma-pure-einwilligung` | localStorage | Die Entscheidung im Banner (js/einwilligung.js) | Nein, sonst müsste der Banner jedes Mal neu fragen |
    | `alma-pure-sitzung` | sessionStorage | Zufallsnummer der Statistik, bis der Tab geschlossen wird (js/tracking.js, Schritt 4) | **Ja**, wird nur nach „Alle akzeptieren“ angelegt |
- **Schritt 7 (Auswertung), wichtig:** In Supabase bekommen neue Ansichten und Funktionen im Schema `public` automatisch Rechte für Besucher (`anon`). Eine einfache Ansicht über `ereignisse` umginge den Zeilen-Schutz und wäre für jeden lesbar. Darum: Ansicht nur mit `security_invoker = true` **oder** Funktion mit `security definer`, Admin-Prüfung über `ist_admin()` und `revoke … from public, anon` (wie bei den übrigen Funktionen). Werte im Statistik-Tab nur mit `textContent` anzeigen, nie als Link.
- **Bewusst hingenommen:** Wer den öffentlichen Schlüssel hat, kann gültige, erfundene Ereignisse eintragen und so die Statistik verfälschen. Über die Produktnummer lässt sich herausfinden, welche Nummern es gibt (harmlos). Ein Admin, der vor dem Anmelden surft, wird mitgezählt; deshalb vor dem Start die Testdaten löschen (Schritt 10).

## 12. Nachweis: Einwilligungsbanner (Version 1, gültig ab 04.12.2026; Version 2 und 3 siehe unten)

**Ablauf:** Beim ersten Besuch erscheint der Banner unter der Kopfzeile. Bis zur Entscheidung wird nichts gezählt. „Alles ablehnen“ und „Alle akzeptieren“ sind gleich groß und gleich gestaltet, nichts ist vorausgewählt, es gibt kein Schließen-Kreuz. Gespeichert wird nur die Entscheidung (localStorage `alma-pure-einwilligung`: `statistik`, `zeitpunkt`, `version`), ohne Kennung. Ablehnen oder Widerrufen löscht die Sitzungsnummer (sessionStorage `alma-pure-sitzung`). Der Link „Datenschutz-Einstellungen“ im Fuß jeder Seite öffnet den Banner wieder und zeigt die aktuelle Wahl. Umgesetzt in `website/js/einwilligung.js` (Konstante `EINWILLIGUNG_VERSION = 1`).

**Banner-Text (wörtlich):**

> **Ihre Zustimmung zur Statistik**
>
> Wir möchten verstehen, wie unser Demo-Shop genutzt wird, um ihn zu verbessern. Dafür würden wir zählen, welche Seiten und Produkte angesehen, in den Warenkorb gelegt und bestellt werden. Ihren Namen, Ihre E-Mail-Adresse oder Ihr Kundenkonto speichern wir dabei nicht. Ihr Browser merkt sich dafür nur für die Dauer des Besuchs eine Zufallsnummer.
>
> Die Angaben liegen bei unserem Datenbank-Anbieter Supabase in Irland (EU), der in unserem Auftrag arbeitet. Einsehen können sie nur wir als Betreiber. Nach 30 Tagen werden sie gelöscht. Ihre Wahl können Sie jederzeit unter „Datenschutz-Einstellungen“ im Fuß jeder Seite ändern. Mehr dazu in der Datenschutzerklärung.
>
> [Alles ablehnen] [Alle akzeptieren]

**Bei Änderungen:** Text in `einwilligung.js` ändern, `EINWILLIGUNG_VERSION` um 1 erhöhen (dann fragt der Banner alle noch einmal) und hier eine neue Version mit Datum ergänzen. Die alte Fassung bleibt als Nachweis stehen.

### Version 2 (Text vom 07.12.2026, gültig ab 07.12.2026)

**Anlass:** A/B-Test „Versandvorteil am Button“ (`ab-test.md`). Wer zustimmt, soll wissen, dass zufällig eine von zwei Fassungen gezeigt und die Fassung mitgezählt wird. Abgewogen gegen „Text bleibt“ (der Zweck „um ihn zu verbessern“ stand schon da); entschieden für den ehrlicheren Weg (07.12.2026).

**Ablauf:** wie Version 1. Neu: Alle, die Version 1 beantwortet haben, sehen den Banner noch einmal (die alte Entscheidung gilt nicht mehr, bis dahin wird nichts gezählt). Im sessionStorage `alma-pure-sitzung` steht nach „Alle akzeptieren“ zusätzlich die Fassung (`a` oder `b`); es kommt kein neuer Speicher-Eintrag dazu. Ohne Einwilligung wird keine Fassung ausgelost, alle sehen A. Umgesetzt in `website/js/einwilligung.js` (Konstante `EINWILLIGUNG_VERSION = 2`).

**Banner-Text (wörtlich), geändert ist nur der erste Absatz:**

> **Ihre Zustimmung zur Statistik**
>
> Wir möchten verstehen, wie unser Demo-Shop genutzt wird, um ihn zu verbessern. Dafür würden wir zählen, welche Seiten und Produkte angesehen, in den Warenkorb gelegt und bestellt werden. Außerdem zeigen wir manchmal zufällig eine von zwei Fassungen einer Seite, um zu vergleichen, welche verständlicher ist. Ihren Namen, Ihre E-Mail-Adresse oder Ihr Kundenkonto speichern wir dabei nicht. Ihr Browser merkt sich dafür nur für die Dauer des Besuchs eine Zufallsnummer und die Fassung, die Sie sehen.
>
> Die Angaben liegen bei unserem Datenbank-Anbieter Supabase in Irland (EU), der in unserem Auftrag arbeitet. Einsehen können sie nur wir als Betreiber. Nach 30 Tagen werden sie gelöscht. Ihre Wahl können Sie jederzeit unter „Datenschutz-Einstellungen“ im Fuß jeder Seite ändern. Mehr dazu in der Datenschutzerklärung.
>
> [Alles ablehnen] [Alle akzeptieren]

**Datenschutzseite** passend ergänzt: Absatz „Vergleich zweier Fassungen (A/B-Test)“, Punkt „Fassung“ in der Liste, Fassung beim Sitzungsspeicher und in der Tabelle „Was Ihr Browser speichert“.

**Gültig ab:** 07.12.2026 (Veröffentlichung auf GitHub Pages, A/B-Test Schritt 9). Wer vorher nach Version 1 zugestimmt oder abgelehnt hat, wird beim nächsten Besuch einmal neu gefragt.

### Version 3 (Text vom 09.12.2026, gültig ab 09.12.2026)

**Anlass:** Der ganze Shop spricht die Kundschaft jetzt mit „du“ an statt mit „Sie“ (Recherche 09.12.2026: fast alle vergleichbaren Pflegemarken duzen). Geändert ist nur die Anrede, Zweck, Daten, Speicherdauer und Ablauf sind gleich wie in Version 2. Trotzdem neue Version: Wer zugestimmt hat, soll genau diesem Text zugestimmt haben.

**Ablauf:** wie Version 2. Alle, die Version 2 beantwortet haben, sehen den Banner einmal neu (die alte Entscheidung gilt nicht mehr, bis dahin wird nichts gezählt). Kein neuer Speicher-Eintrag. Umgesetzt in `website/js/einwilligung.js` (Konstante `EINWILLIGUNG_VERSION = 3`).

**Banner-Text (wörtlich), geändert ist nur die Anrede:**

> **Deine Zustimmung zur Statistik**
>
> Wir möchten verstehen, wie unser Demo-Shop genutzt wird, um ihn zu verbessern. Dafür würden wir zählen, welche Seiten und Produkte angesehen, in den Warenkorb gelegt und bestellt werden. Außerdem zeigen wir manchmal zufällig eine von zwei Fassungen einer Seite, um zu vergleichen, welche verständlicher ist. Deinen Namen, deine E-Mail-Adresse oder dein Kundenkonto speichern wir dabei nicht. Dein Browser merkt sich dafür nur für die Dauer des Besuchs eine Zufallsnummer und die Fassung, die du siehst.
>
> Die Angaben liegen bei unserem Datenbank-Anbieter Supabase in Irland (EU), der in unserem Auftrag arbeitet. Einsehen können sie nur wir als Betreiber. Nach 30 Tagen werden sie gelöscht. Deine Wahl kannst du jederzeit unter „Datenschutz-Einstellungen“ im Fuß jeder Seite ändern. Mehr dazu in der Datenschutzerklärung.
>
> [Alles ablehnen] [Alle akzeptieren]

**Gültig ab:** 09.12.2026 (Merge von develop nach main, Commit `313fd95`, Veröffentlichung auf GitHub Pages erfolgreich, Banner-Version 3 auf der Live-Seite geprüft). Wer vorher nach Version 2 zugestimmt oder abgelehnt hat, wird beim nächsten Besuch einmal neu gefragt.

## 13. Ergebnis der Gesamtprüfung (Schritt 9, 04.12.2026)

Geprüft im Browser-Bereich von Claude Code mit zwei Adressen: `127.0.0.1:8000` als „neues privates Fenster“ (erst Besucherin, dann Kundinnen-Testkonto), `localhost:8000` als Admin. Datenbank: das echte Supabase-Projekt.

| Nr. | Prüfung | Ergebnis |
|---|---|---|
| 1 | Erster Besuch | ✅ Banner sichtbar, Browser-Speicher leer, keine Cookies, keine Anfrage an `ereignisse` |
| 2 | „Alles ablehnen“ | ✅ Warenkorb funktioniert; gespeichert nur `alma-pure-einwilligung` (statistik: false) und `almaPureWarenkorb`; keine Sitzungsnummer, nichts gesendet |
| 3 | „Alle akzeptieren“, jedes Ereignis einmal | ✅ Sitzung `9c23281e…`: 4 × page_view (Start, Produkt, Warenkorb, Kasse), je 1 × view_item, add_to_cart, view_cart, remove_from_cart, purchase. Beträge in Cent ohne Versand (view_cart 7480 = 29,90 € + 44,90 €; purchase 4490, obwohl die Bestellung mit Versand 49,80 € kostete). Keine Namen, E-Mail-Adressen oder Bestellnummer. Uhrzeit bei allen 58 Einträgen auf der vollen Stunde |
| 4 | Widerruf über den Fuß | ✅ Banner zeigt die aktuelle Wahl; nach „Alle akzeptieren“ sofort page_view; nach „Alles ablehnen“ Sitzungsnummer gelöscht, danach nichts mehr gesendet |
| 5 | Nachrechnen | ✅ Eigene Rechnung aus allen Einträgen = Ergebnis von `statistik_auswerten` = Anzeige auf der Karte (58 Einträge, 10 Besuche, Warenkorb-Quote 40,0 %, Bestellquote 40,0 %, Abbruch 50,0 %, Trichter 10 / 2 / 4 / 4 / 4, Zahlen je Produkt gleich) |
| 6 | Rechte | ✅ Besucherin: `verwaltung.html` leitet zur Anmeldung. Kundin: kein Link „Verwaltung“, Seite zeigt „Kein Zugriff“, keine Statistik-Abfrage. Admin: Karte sichtbar; trotz Einwilligung keine Anfrage an `ereignisse`, keine Sitzungsnummer |
| 8 | Angreifer-Test mit dem öffentlichen Schlüssel | ✅ Besucherin: Statistik abrufen, lesen, ändern, löschen, eigene Uhrzeit → „permission denied“; unbekanntes Ereignis, 300 Zeichen langer Pfad, E-Mail-Adresse als Seite, Name als Sitzung → Prüfregel greift. Kundin: Statistik → „Nur für Admins.“, lesen → leer, löschen → 0 Zeilen (RLS), ändern und eigene Uhrzeit → „permission denied“, unbekanntes Ereignis und langer Text → Prüfregel |
| – | Konsole | ✅ Keine Meldung zur Content-Security-Policy. Die roten 400/401/403-Meldungen stammen von den absichtlich abgelehnten Angriffsversuchen und von älteren Tests |

**Beobachtung (kein Fehler):** Im Trichter stehen „In den Warenkorb gelegt: 4“ und „Bestellt: 4“, der Abbruch ist aber 2 von 4. Zwei Besuche auf der Online-Seite haben bestellt, ohne in **diesem** Besuch etwas in den Warenkorb zu legen: Der Warenkorb war schon von einem früheren Besuch gefüllt (er bleibt im Browser gespeichert, die Sitzungsnummer nicht). Gezählt wird je Besuch, deshalb muss der Trichter nicht immer schmaler werden. Das gehört in die Präsentation als Grenze der Kennzahlen.

**Testdaten, die für Schritt 10 übrig sind:** 58 Einträge in `ereignisse` (darunter Besuche auf der Online-Seite) und Testbestellungen, zuletzt Nr. 1008 (Gast, erfundene Angaben).

## 14. Start der Statistik (Schritt 10, 04.12.2026, 13:19 Uhr)

- **Gelöscht:** alle 72 Einträge in `ereignisse` (als Admin über die Website-Bibliothek, Recht laut RLS). Danach: 0 Einträge, die Verwaltung zeigt „Noch keine Einträge“. Ab diesem Zeitpunkt zählt die Statistik von null.
- **Gelöscht:** die eigenen Testbestellungen 1003, 1004, 1005 und 1008 samt Positionen (im SQL Editor, denn der Admin darf Bestellungen nur lesen).
- **Bewusst behalten (offener Punkt):** Kundenkonten und Bestellungen anderer Testpersonen (1006, 1007 und die danach eingegangenen ab 1009). Darin können echte Angaben stehen. Vor der Präsentation klären, ob sie gelöscht werden (Konten: Dashboard → Authentication → Users).
- **Online:** Die Seite ist erreichbar (HTTP 200), und die Dateien online stimmen mit `website/` überein. Die beiden letzten Läufe von „Website veröffentlichen“ (nur Dokumentation) sind auf GitHub fehlgeschlagen: Beim Schritt „Veröffentlichen“ hat GitHub das gerade hochgeladene Paket nicht gefunden. Das ist eine Störung bei GitHub, kein Fehler im Shop, denn in `website/` hatte sich nichts geändert. Beim nächsten Push prüfen; schlägt es wieder fehl, den Lauf im Reiter **Actions** mit **Re-run jobs** neu starten.
- **Ab jetzt:** Online nur als angemeldete Admin surfen oder „Alles ablehnen“ wählen, sonst zählt man sich selbst mit.

## 15. Ergebnis des Online-Tests (Schritt 11, 04.12.2026)

Geprüft im Browser-Bereich von Claude Code auf https://arianeku.github.io/alma-pure-shop/ (Test 7 und beide Testkonten).

| Prüfung | Ergebnis |
|---|---|
| Banner und „Alles ablehnen“ | ✅ Banner erscheint; nach dem Ablehnen nur die Entscheidung gespeichert, keine Sitzungsnummer, nichts gesendet; Produkte laden trotzdem |
| Zählen online | ✅ page_view, view_item, add_to_cart, view_cart, remove_from_cart kommen an; Seite als `/alma-pure-shop/…`, Beträge in Cent. Siehe Beobachtung unten |
| Widerruf | ✅ danach nichts mehr gesendet |
| Konsole | ✅ keine Meldung zur Content-Security-Policy; rote 401/403 nur von absichtlich abgelehnten Abfragen |
| 320 Pixel | ✅ Startseite, Produkte, Produktseite, Warenkorb, Datenschutz: nichts ragt seitlich heraus, kleinste Schrift 16 px, Tabelle seitlich verschiebbar, Banner-Buttons vollständig sichtbar |
| Tastatur | ✅ „Datenschutz-Einstellungen“ per Tab erreichbar, Enter öffnet den Banner (Fokus auf der Überschrift), Tab erreicht Link und beide Buttons mit sichtbarem Rahmen (3 px), nach der Wahl springt der Fokus zurück zum Link |
| Webbkoll (webbkoll.5july.net, 04.12.2026 12:43 UTC) | ✅ 0 Cookies, kein localStorage beim ersten Besuch, HTTPS mit HSTS, CSP „Gute Richtlinie“, einziger fremder Server `yxcaqhcbugavmklsafku.supabase.co` (2 Anfragen = Produktdaten) |
| Kundin | ✅ Rolle „kunde“, kein Link „Verwaltung“, `verwaltung.html` zeigt „Kein Zugriff“, Statistik → „Nur für Admins.“, Lesen → leer |
| Admin | ✅ Statistik-Karte sichtbar; trotz Einwilligung keine Anfrage an `ereignisse`, keine Sitzungsnummer |
| Aufräumen | ✅ die eigene Test-Sitzung gezielt gelöscht (8 Einträge, 13:48 Uhr); 2 Einträge einer anderen Testperson bleiben. Einwilligung im Test-Browser wieder auf „abgelehnt“ |

Ändern und Löschen als Kundin wurden online bewusst **nicht** noch einmal versucht: Auf der echten Datenbank wäre das bei einer Verwechslung mit dem Admin-Konto gefährlich. Geprüft ist es in Schritt 9 auf derselben Datenbank.

**Gefundener Fehler (behoben am 04.12.2026):** Beim ersten Öffnen des Warenkorbs kam online nur `page_view` an, `view_cart` fehlte. Beim erneuten Laden kamen beide. Lokal (Schritt 9) fehlte nichts. **Ursache:** Auf `warenkorb.html` und `produkt.html` stand das Seitenskript vor `tracking.js`. Beim ersten Besuch kamen die Produktdaten aus der Datenbank an, bevor der Browser `tracking.js` geladen hatte; die Zählfunktion fehlte noch, und die Sicherung `typeof zaehleEreignis …` ließ den Eintrag still ausfallen (betroffen: `view_cart`, möglich auch `view_item`). Lokal kommen die Dateien so schnell, dass es nicht auffiel. **Lösung:** Auf allen Seiten steht das Seitenskript jetzt hinter `tracking.js`, direkt vor `app.js` (`warenkorb.html`, `produkt.html`, `produkte.html`, `kontakt.html` umgestellt; Regel in CLAUDE.md genauer gefasst).

**Hinweise von Webbkoll (keine Fehler, mögliche Verbesserung):** `style-src 'unsafe-inline'` in der CSP, kein Schutz gegen Einbetten in fremde Seiten (`frame-ancestors` geht nur als HTTP-Kopfzeile, die GitHub Pages nicht setzen lässt) und keine eigene Referrer-Regel.
