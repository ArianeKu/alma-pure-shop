# 25. Ein CMS für die häufigen Fragen und SEO (Tag 56)

[← Rechtstexte](24_rechtstexte.md) · [Übersicht](README.md)

## Worum ging es?

Aufgabe von Tag 56: ein **CMS** (Content-Management-System) im Admin-Bereich, damit sich Inhalte
**ohne Code** pflegen lassen: anlegen, bearbeiten, veröffentlichen. Der Shop muss dabei weiter
funktionieren, gearbeitet wird auf `develop`.

## Schritt 1: Planen – welche Inhalte, wer pflegt?

| Frage | Entscheidung (14.12.2026) | Warum |
|---|---|---|
| Welche Inhalte? | Nur die **häufigen Fragen** (FAQ) | Sie standen **doppelt**: fest in `fragen.html` und in der Tabelle `faq` für den Chat. Jede Änderung musste an zwei Stellen gemacht werden. |
| Wer pflegt? | Der **Admin** in `verwaltung.html` | Im echten Shop wäre das der Kundenservice. Die Rolle `admin` gibt es schon. |
| Was zeigt `fragen.html`? | Nur die Fassung aus der Datenbank | Eine einzige Quelle. Antwortet die Datenbank nicht: Hinweis mit Link zum Kontaktformular. |
| Links in Antworten? | Optional „Mehr dazu: …“ aus einer **festen Liste eigener Seiten** | Kein HTML im Text, keine fremden Adressen. |
| Löschen? | Nein, nur **Ausblenden** | Wie bei den Produkten: nichts geht aus Versehen verloren. |

**Was heißt „veröffentlichen“?** Die Tabelle hatte schon die Spalte `aktiv`. Sie bekommt eine neue
Bedeutung: `true` = veröffentlicht (Seite und Chat), `false` = Entwurf oder ausgeblendet.
Neue Fragen starten immer als Entwurf.

Abgelehnt wurde für dieses Mal ein **Aktionsbanner mit Zeitraum** (mehr Arbeit: neue Tabelle,
Startseite). Das wäre ein guter nächster Schritt.

## Schritt 2: Datenmodell und Datenbank

Erst `datenmodell.md` (Abschnitt `faq`, offene Frage 19), dann die SQL-Datei – wie immer.

**`supabase/faq.sql`** (darf mehrfach laufen):

- **Teil 1b:** neue Spalten `link_ziel` und `link_text` mit drei Prüfregeln:
  nur `produkte.html`, `philosophie.html`, `kontakt.html`, `datenschutz.html` oder
  `produkt.html?id=` mit Zahl; Linktext 1 bis 60 Zeichen; **beide leer oder beide gefüllt**.
- **Teil 2b:** Rechte für den Admin, nach demselben Muster wie bei den Kontaktanfragen:
  - `grant insert (…)` und `grant update (…)` auf genau diese Spalten für alle Angemeldeten,
  - drei RLS-Regeln mit `ist_admin()`: `faq_admin_lesen` (auch Entwürfe), `faq_admin_anlegen`,
    `faq_admin_aendern`. Für Kundinnen bleibt so nur „aktive lesen“.
  - **Kein** `delete`, auch nicht für den Admin. `id` und `erstellt_am` setzt die Datenbank.
- **Teil 3:** Die 11 Startfragen werden nur noch eingetragen, wenn ihr Platz frei ist
  (`on conflict do nothing`). **Sonst würde ein erneuter Lauf alle CMS-Änderungen überschreiben.**

**Test `supabase/test_faq_cms.sql`:** 15 Prüfungen als Besucher, Kundin und Admin, am Ende wird
alles zurückgenommen (rote Meldung ist gewollt). Ergebnis am 14.12.2026: 15 von 15 ok.

> **Lehre aus dem ersten Testlauf:** Der Test meldete *column "link_ziel" does not exist*. Grund:
> `faq.sql` war noch nicht gelaufen. Darum gilt: erst die Datei, dann die Prüfabfrage ansehen,
> dann den Test. Eine fehlende Fehlermeldung allein ist kein Beweis.

## Schritt 3: Die Pflege in der Verwaltung

Neue Karte **„Inhalte: Häufige Fragen“** in `verwaltung.html`, eigene Datei
`js/verwaltung-faq.js` (gestartet von `js/verwaltung.js` erst nach der Admin-Prüfung):

- Liste aller Fragen mit Bereich, Nummer, Status und den Knöpfen **Bearbeiten** und
  **Veröffentlichen** / **Ausblenden**.
- Formular: Bereich, Nummer (schlägt die nächste freie vor), Frage (200 Zeichen), Antwort
  (1000 Zeichen, Leerzeile = neuer Absatz), Link „Mehr dazu“, Status. Zeichenzähler unter den Feldern.
- Prüfung vor dem Speichern (leere Felder, halber Link) und verständliche Meldungen, wenn die
  Datenbank etwas ablehnt, z. B. Code `23505` → „Diese Nummer ist in diesem Bereich schon vergeben.“
- Anzeige nur mit `textContent`, nie als HTML.

## Schritt 4: Die Seite im Shop

`fragen.html` enthält keinen festen Fragen-Text mehr, nur „Fragen werden geladen …“.
`js/fragen.js` holt die Fragen und baut daraus die gewohnten `<details>`-Kästen.

**Wichtig:** `fragen.js` fragt **ohne Anmeldung** und ausdrücklich nur `aktiv = true`. Sonst würde
ein angemeldeter Admin auf der Shop-Seite auch seine Entwürfe sehen (er darf ja alle Zeilen lesen).

Am Datenschutz ändert sich nichts: kein neuer Dienst, kein neuer Browser-Speicher, keine Personendaten.

## Schritt 5: Prüfen

| Test | Ergebnis |
|---|---|
| Ohne Anmeldung `verwaltung.html` öffnen | weiter zur Anmeldung |
| Leeres Formular speichern | Meldung, Cursor im ersten leeren Feld |
| Neue Frage als Entwurf | Besucher sehen sie nicht |
| Veröffentlichen | erscheint auf `fragen.html` (zwei Absätze) – und im Chat |
| Doppelte Nummer | abgelehnt mit verständlicher Meldung |
| Ausblenden | für Besucher wieder weg |

**Stolperstein:** Der Browser zeigte zweimal **alte Dateien aus dem Zwischenspeicher** (die Seite mit
festem Text bzw. das alte `verwaltung.js`). Lösung: **Strg + F5**.

Die Testfrage „Testfrage CMS (bitte ignorieren)?“ blieb als Entwurf stehen (Löschen geht nur im
Supabase-Dashboard, Table Editor → `faq`).

## Was gilt jetzt?

- Häufige Fragen nur noch in der Verwaltung ändern. Sie wirken **sofort** auf `fragen.html` und im Chat.
- Ändern sich Versandkosten, Versandgrenze, Lieferzeit oder Rückgabe im Code, die passende Antwort
  im CMS mit anpassen.
- Erst nach dem Merge von `develop` in `main` zeigt auch die Live-Seite die Fragen aus der Datenbank.
  Der Chat liest sie schon vorher von dort.

## Fragen zum Üben (Präsentation)

1. Warum kommen die häufigen Fragen ins CMS und nicht z. B. die Produktpreise?
2. Warum sieht eine Besucherin keinen Entwurf, auch wenn sie das JavaScript der Seite verändert?
   *(Tipp: Wer entscheidet, welche Zeilen herauskommen?)*
3. Was passiert, wenn die Datenbank nicht antwortet?
4. Warum gibt es keinen Knopf „Löschen“?
5. Warum darf der Link „Mehr dazu“ nur auf eigene Seiten zeigen?

## Bonus: SEO (Schritt 7, 14.12.2026)

**Ausgangslage:** Das Erfolgskriterium „jede Seite hat einen eigenen Titel und eine Beschreibung“
war schon erfüllt. Ebenso: genau eine `<h1>` je Seite, Alternativtexte für alle Bilder, `lang="de"`.

**Entschieden:** Der Shop darf in Suchmaschinen erscheinen (Demo-Hinweis steht in jedem Titel und
jeder Beschreibung). Kein Open Graph (bringt nichts fürs Ranking).

| Was | Wo | Warum |
|---|---|---|
| Beschreibung je Produkt | `js/produktseite.js` (Name, Größe, Kurztext) | Vorher hatten alle 7 Produkte dieselbe Beschreibung |
| canonical je Produkt | `js/produktseite.js`, `SHOP_ADRESSE` | Sagt Suchmaschinen, welche Adresse die „echte“ ist |
| `noindex` bei „Produkt nicht gefunden“ | `js/produktseite.js` | Eine leere Seite gehört nicht in die Suche |
| `noindex` | Warenkorb, Kasse, Anmelden, Registrieren (dazu wie bisher Konto, Verwaltung, 404) | Interne Seiten ohne Nutzen in Suchergebnissen |
| `<link rel="canonical">` | 8 öffentliche Seiten | Eine feste Adresse je Seite, z. B. ohne `?…` am Ende |
| `sitemap.xml` | `website/sitemap.xml`, 15 Adressen | Liste aller öffentlichen Seiten und der 7 Produkte |

**Bewusst nicht gemacht:**

- **`robots.txt`:** Suchmaschinen lesen sie nur ganz oben auf der Adresse
  (`arianeku.github.io/robots.txt`). Der Shop liegt im Unterordner `/alma-pure-shop/`, dort würde
  sie ignoriert. Wirksam ist `noindex` auf der Seite selbst.
- **Strukturierte Daten (Produkt mit Preis):** Die CSP verbietet Skript-Blöcke im HTML, und Google
  würde erfundene Produkte wie echte Angebote zeigen.

**Grenze (GEO):** Produktseiten und Fragen-Seite entstehen erst durch JavaScript. Google führt es
aus, viele KI-Suchdienste lesen aber nur das rohe HTML. Abhilfe wären fertige HTML-Seiten je
Produkt – ein größerer Umbau.

**Regeln ab jetzt:** Neue öffentliche Seite → canonical-Zeile und Eintrag in `sitemap.xml`.
Neue interne Seite → `noindex`. Produkt dazu oder weg → `sitemap.xml` anpassen.

Die Sitemap wirkt erst, wenn man sie bei Google meldet (Google Search Console → „Sitemaps“).
Das ist freiwillig und braucht ein Google-Konto.

## Wie geht es weiter?

- **PageSpeed-Check** (Schritt 8) auf pagespeed.web.dev für Handy und Desktop, nach dem Merge nach
  `main` (der Check kann nur die Live-Seite testen). Sinnvolle Hinweise umsetzen.
