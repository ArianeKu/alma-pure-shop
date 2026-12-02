# 13. Die Website spricht mit der Datenbank (Tag 48)

[← Die Datenbank in Supabase](12_supabase_sql.md) · [Übersicht](README.md)

## Die Idee

In Kapitel 12 ist die Datenbank in Supabase entstanden. Jetzt holt die Website ihre
Produktdaten von dort. Ändert der Admin in Supabase einen Preis, zeigt der Shop ihn beim
nächsten Laden der Seite an, ohne dass jemand den Code ändern muss.

| Kommt aus der Datenbank (Tabelle `produkte`) | Bleibt in `js/produkte.js` |
|---|---|
| Name, Preis, Kurztext | Bild und Bildtext |
| technische Daten: Kategorie, Inhalt in ml, Hauttyp, vegan, duftfrei | Beschreibung, Anwendung, Inhaltsstoffe |
| nur **aktive** Produkte | welche Produkte im Set stecken |

Die Werte in `produkte.js` sind zusätzlich der **gespeicherte Stand**. Er wird angezeigt, wenn die
Datenbank nicht antwortet.

## So ist es entstanden

1. **Auftrag an Claude Code:** Datenbank anbinden, supabase-js als Datei im Projekt (kein CDN),
   Project URL und Publishable Key in `js/supabase-config.js`, nur aktive Produkte. Antwortet die
   Datenbank nicht: Hinweis zeigen und „In den Warenkorb“ sperren. Content-Security-Policy ergänzen,
   CLAUDE.md anpassen.
2. **Drei Rückfragen von Claude, drei Entscheidungen von mir:**
   - Version von supabase-js: **2.119.0** (fest, mit Lizenz)
   - Sicherheitsregel: **streng**, also alle Skripte aus dem HTML in eigene Dateien
   - Warenkorb und Kasse: **ja, gleich mit**, also auch dort Preise aus der Datenbank und Sperre bei Ausfall
3. **Umsetzung** in kleinen Schritten: Bibliothek, Konfiguration, `datenbank.js`, Seiten-Skripte,
   Sicherheitsregel, CSS für Hinweis und gesperrte Buttons, CLAUDE.md.
4. **Test im Browser:** alle Seiten mit Datenbank, danach ein **simulierter Ausfall** (siehe unten).

## Die neuen Dateien

| Datei | Aufgabe |
|---|---|
| `js/vendor/supabase-js-2.119.0.js` | die Bibliothek von Supabase, die mit der Datenbank spricht |
| `js/vendor/LICENSE-supabase-js.txt` | Lizenztext (MIT), muss beiliegen |
| `js/vendor/QUELLEN.txt` | Herkunft, Version, Prüfsumme, Abrufdatum, Anleitung für ein Update |
| `js/supabase-config.js` | Project URL und Publishable Key |
| `js/datenbank.js` | fragt die Datenbank, übernimmt die Werte, zeigt bei Ausfall den Hinweis |
| `js/produktuebersicht.js`, `js/produktseite.js`, `js/warenkorbseite.js`, `js/kasse.js`, `js/kontakt.js` | die Skripte der einzelnen Seiten, die vorher direkt im HTML standen |

**Warum die Bibliothek als Datei und nicht vom CDN?** Ein CDN ist ein fremder Server. Würde er
gehackt oder geändert, liefe fremder Code in unserem Shop. Mit einer festen Datei im Projekt
wissen wir genau, was läuft. Die Prüfsumme in `QUELLEN.txt` zeigt, dass die Datei unverändert
vom offiziellen Paket stammt.

## Welcher Schlüssel darf in die Website?

| Schlüssel | Darf in die Website? | Warum |
|---|---|---|
| Project URL | ja | Sie ist nur die Adresse der Datenbank. |
| **Publishable Key** (`sb_publishable_…`) | **ja** | Er ist für den Browser gedacht. Er öffnet nur das, was die Regeln (RLS) erlauben. |
| **Secret Key** (`sb_secret_…`), alter `service_role`-Schlüssel | **nie** | Er umgeht alle Regeln. Wer ihn hat, kann alles lesen, ändern und löschen. |
| Datenbank-Passwort | **nie** | voller Zugriff auf die Datenbank |

Vergleich: Der Publishable Key ist wie die **Hausnummer mit Klingel**. Jeder darf klingeln, aber
hinein kommt nur, wen die Regeln hereinlassen. Der Secret Key ist der **Generalschlüssel**.

`datenbank.js` hat zusätzlich eine **Sicherheitsbremse**: Beginnt der Schlüssel in
`supabase-config.js` mit `sb_secret_`, bricht das Skript ab und fragt die Datenbank gar nicht erst.

## Wie die Daten auf die Seite kommen

Die Reihenfolge der Skripte am Ende jeder Shop-Seite ist wichtig:

```html
<script src="js/produkte.js"></script>              <!-- gespeicherter Stand, Karten -->
<script src="js/warenkorb.js"></script>             <!-- Warenkorb-Logik -->
<script src="js/vendor/supabase-js-2.119.0.js"></script>
<script src="js/supabase-config.js"></script>       <!-- Adresse und Schlüssel -->
<script src="js/datenbank.js"></script>             <!-- fragt die Datenbank -->
<script src="js/produktuebersicht.js"></script>     <!-- Skript dieser Seite -->
<script src="js/app.js"></script>                   <!-- immer zuletzt -->
```

Ablauf beim Öffnen einer Seite:

```
Seite lädt → datenbank.js fragt Supabase: „Gib mir alle aktiven Produkte“
   ├─ Antwort kommt   → Name, Preis usw. in die Produktliste schreiben → Seite zeigt Produkte
   └─ keine Antwort   → gespeicherter Stand + gelber Hinweis + Bestellen gesperrt
      (Fehler oder nach 8 Sekunden)
```

**Das „Versprechen“ `produkteBereit`:** Die Antwort der Datenbank braucht einen Moment (im Test
etwa 0,2 Sekunden). Damit die Seite nicht einfriert, gibt es ein **Promise** (Versprechen). Die
Seiten-Skripte warten darauf und zeigen bis dahin „Produkte werden geladen …“:

```js
produkteBereit.then(function () {
  // erst jetzt sind die Preise aus der Datenbank da
  zeigeKarten("bestseller-grid", bestsellerIds.map(findeProdukt).filter(Boolean));
});
```

`filter(Boolean)` lässt Produkte weg, die in der Datenbank nicht mehr aktiv sind.

**Preise in Cent:** In der Datenbank steht `4490` (Cent), damit beim Rechnen keine Rundungsfehler
entstehen. `datenbank.js` teilt durch 100, auf der Seite steht dann 44,90 €.

**Set-Preis:** Der Vergleichspreis „statt …“ beim Set wird aus den aktuellen Einzelpreisen
berechnet. Ist ein Teil des Sets nicht mehr erhältlich, fällt der Vergleichspreis weg.

## Wenn die Datenbank nicht antwortet

| Seite | Was passiert |
|---|---|
| alle Shop-Seiten | gelber Hinweis oben: „Die aktuellen Produktdaten konnten gerade nicht geladen werden …“ |
| Startseite, Produkte, Produktseite | alle Buttons „In den Warenkorb“ sind grau und gesperrt |
| Warenkorb | „Zur Kasse“ ist gesperrt, darunter „Bestellen ist im Moment nicht möglich.“ |
| Kasse | „Demo-Bestellung abschicken“ ist gesperrt, mit Erklärung |

**Warum sperren?** Ohne Datenbank sind die Preise vielleicht veraltet. Niemand soll zu einem
falschen Preis bestellen. Anschauen geht trotzdem.

**So habe ich den Ausfall getestet:** In `supabase-config.js` die Adresse kurz auf
`https://ausfall-test.invalid` geändert, alle Seiten neu geladen, Hinweis und gesperrte Buttons
geprüft. Danach die echte Adresse wieder eingetragen und noch einmal geprüft.

## Die Sicherheitsregel (Content-Security-Policy)

Jede Seite hat im `<head>` dieselbe Zeile. Sie sagt dem Browser, was er laden darf:

```html
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self';
  style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self';
  connect-src 'self' https://yxcaqhcbugavmklsafku.supabase.co; object-src 'none';
  base-uri 'self'; form-action 'self'">
```

| Teil | Bedeutung |
|---|---|
| `'self'` | nur Dateien von unserer eigenen Website |
| `script-src 'self'` | Skripte nur aus eigenen Dateien, **keine** `<script>`-Blöcke und kein `onclick` im HTML |
| `connect-src … supabase.co` | Verbindungen nur zu uns selbst und zu **unserer** Supabase-Datenbank |
| `object-src 'none'` | keine Plugins wie Flash |
| `form-action 'self'` | Formulare dürfen nur an die eigene Seite gehen |

**Warum hilft das?** Schmuggelt jemand fremden Code in die Seite, zum Beispiel über einen
Produkttext, führt der Browser ihn nicht aus. Und selbst wenn Code liefe, dürfte er keine Daten an
fremde Server schicken.

**Beim Ausfalltest gleich mitbewiesen:** Die Verbindung zur Test-Adresse hat der Browser sofort
blockiert. In der Konsole stand: Die Verbindung *„violates the following Content Security Policy
directive“*.

**Darum sind alle Skripte umgezogen:** Mit `script-src 'self'` laufen keine Skripte mehr, die direkt im
HTML stehen. Deshalb hat jede Seite jetzt ihr eigenes Skript in `js/`.

**Grenzen:**
- `style-src` erlaubt noch `'unsafe-inline'`, weil etwa 20 `style="…"`-Angaben im HTML stehen.
  Man kann sie später in `style.css` verschieben.
- `frame-ancestors` (verbietet das Einbetten in fremde Seiten) geht nur als Einstellung am
  Webserver, nicht im HTML. GitHub Pages bietet das nicht an.
- Ändert sich die Supabase-Adresse, muss sie in **allen** HTML-Seiten bei `connect-src` geändert werden.

## Was sich in CLAUDE.md geändert hat

- Fremde Bibliotheken nur in `js/vendor/`, mit Versionsnummer im Dateinamen, Lizenz und Eintrag in `QUELLEN.txt`.
- Jede Seite bekommt dieselbe CSP-Zeile. Skripte nur in eigenen Dateien, neue Server in `connect-src`.
- Der Publishable Key und die Project URL dürfen in die Website. Secret Key, `service_role` und
  Datenbank-Passwort nie. Taucht einer auf, hält Claude an und warnt.
- Die neuen Dateien stehen in der Strukturliste.

## Noch offen

- Produkte, die **nur** in der Datenbank stehen, zeigt der Shop noch nicht an: Für sie fehlen Bild,
  Beschreibung und Inhaltsstoffe in `produkte.js`. Der nächste Schritt wäre, auch diese Angaben aus
  der Datenbank zu holen (Tabellen `produkte` und `produkt_inhaltsstoffe`).
- Bestellungen landen noch nicht in der Datenbank (siehe Kapitel 12: eigene Bestell-Funktion).

## Fragen zum Üben

1. Warum darf der Publishable Key öffentlich in der Website stehen, der Secret Key aber nie?
2. Was passiert, wenn ein Produkt in Supabase auf `aktiv = false` gesetzt wird?
3. Warum wird „In den Warenkorb“ gesperrt, wenn die Datenbank nicht antwortet?
4. Wozu dient `produkteBereit`, und was würde ohne das Warten passieren?
5. Was müssen Sie ändern, wenn die Website mit einem weiteren Server sprechen soll?
6. Warum liegt supabase-js als Datei im Projekt und wird nicht von einem CDN geladen?

[← Die Datenbank in Supabase](12_supabase_sql.md) · [Übersicht](README.md) · [Kundenkonto →](14_kundenkonto.md)
