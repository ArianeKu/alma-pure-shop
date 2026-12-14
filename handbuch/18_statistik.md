# 18. Statistik mit Einwilligung (Tag 50)

[← Bestellen als Gast](17_bestellen_als_gast.md) · [Übersicht](README.md) · [A/B-Test →](19_ab_test.md)

## Die Idee

Als Betreiberin möchte ich wissen, **wo Besucher aussteigen**: Sehen sie sich Produkte an? Legen sie
etwas in den Warenkorb? Bestellen sie? Dafür zählt der Shop einzelne Handlungen (**Ereignisse**),
aber **nur, wenn die Besucherin zugestimmt hat**, und **ohne Namen, E-Mail-Adresse oder
Bestellnummer**.

Gebaut ist alles selbst, ohne Google Analytics oder andere fremde Dienste. Die Daten liegen in
derselben Supabase-Datenbank wie die Produkte (Region Irland, EU). Der ganze Plan mit allen
Entscheidungen steht in `implementierungsplan.md`.

**Die drei Kennzahlen** (gezählt wird je Besuch, also je Sitzung):

| Kennzahl | Rechnung | Testrechnung |
|---|---|---|
| Warenkorb-Quote | Besuche mit „in den Warenkorb“ ÷ alle Besuche | 12 von 50 = 24 % |
| Bestellquote | Besuche mit Bestellung ÷ alle Besuche | 3 von 50 = 6 % |
| Abbruch im Warenkorb | Besuche mit Warenkorb, aber ohne Bestellung ÷ Besuche mit Warenkorb | 9 von 12 = 75 % |

Dazu kommt der **Trichter**: Wie viele Besuche schaffen jeden Schritt?
50 Besuche → 20 sehen ein Produkt an → 12 legen etwas in den Warenkorb → 10 öffnen den Warenkorb →
5 öffnen die Kasse (seit dem Bonus, siehe unten) → 3 bestellen. Jeder Schritt ist schmaler als der vorige, deshalb heißt das Bild „Trichter“.

## Der Weg eines Ereignisses

```
Browser                                              Datenbank (Supabase, Irland)
───────                                              ────────────────────────────
Besucherin legt Creme in den Warenkorb
   ↓
warenkorb.js ruft zaehleEreignis("add_to_cart", …)
   ↓
tracking.js:
  1. Einwilligung da?        nein → nichts tun
  2. Admin angemeldet?       ja   → nichts tun
  3. Sitzungsnummer holen (Zufallszahl)
  4. senden  ─────────────────────────────────────→  Tabelle "ereignisse"
                                                       - nur 6 erlaubte Namen
                                                       - Seite nur als Pfad
                                                       - Uhrzeit: volle Stunde
                                                       - höchstens 10 000 pro Tag
                                                       - nach 30 Tagen gelöscht
                                                             ↓
Admin öffnet Verwaltung  ←── fertige Zahlen ───────  Funktion statistik_auswerten()
Karte „Statistik“                                     (rechnet, nur für Admins)
```

Klappt das Senden nicht, merkt die Besucherin nichts: Der Shop läuft einfach weiter.

## Die sieben Ereignisse (sechs aus dem Plan, eines als Bonus)

Die Namen sind dieselben wie bei Google Analytics. So bliebe später ein Wechsel möglich.

| Ereignis | Wann? | Was wird mitgeschickt? | Welche Datei zählt? |
|---|---|---|---|
| `page_view` | jede Seite ist geladen | Seite (nur Pfad) | `tracking.js` (und `einwilligung.js` direkt nach „Alle akzeptieren“) |
| `view_item` | Produktseite zeigt ein Produkt | Produkt, Preis | `produktseite.js` |
| `add_to_cart` | Artikel liegt wirklich im Warenkorb | Produkt, Menge, Wert | `warenkorb.js` |
| `remove_from_cart` | Artikel wurde herausgenommen | Produkt, Menge | `warenkorb.js` |
| `view_cart` | Warenkorbseite mit Inhalt | Anzahl Artikel, Summe | `warenkorbseite.js` |
| `begin_checkout` (Bonus) | Kasse ist geladen, Warenkorb nicht leer | Anzahl Artikel, Summe | `kasse.js` |
| `purchase` | Datenbank hat die Bestellung bestätigt | Anzahl Artikel, Summe | `kasse.js` |

- **Beträge in Cent und ohne Versand.** So bedeutet der Wert überall dasselbe (Wert der Produkte).
- **Keine Bestellnummer** bei `purchase`. Über die Nummer käme man zur Bestellung mit Name und
  Adresse.
- **Warum zählt `warenkorb.js` und nicht jeder Button?** Alle Buttons („In den Warenkorb“, Plus,
  Minus, Entfernen) laufen durch dieselben Funktionen in `warenkorb.js`. Dort wird nur einmal
  gezählt, und zwar erst, wenn die Änderung wirklich gespeichert ist.
- Seitenskripte rufen `zaehleEreignis` nur mit der Prüfung `typeof zaehleEreignis === "function"`
  auf. Fehlt `tracking.js` einmal, gibt es keinen Fehler.

## Die Einwilligung (`js/einwilligung.js`)

Nach dem Gesetz (§ 25 TDDDG) braucht auch eine Zufallsnummer im Browser-Speicher eine
Zustimmung, wenn sie für Statistik da ist. Deshalb erscheint beim ersten Besuch ein **Banner**:

- „Alles ablehnen“ und „Alle akzeptieren“ sind **gleich groß und gleich gestaltet**, nichts ist
  vorausgewählt, und es gibt kein Schließen-Kreuz.
- Bis zur Entscheidung wird **nichts** gezählt.
- Gespeichert wird nur die Entscheidung: `statistik` (ja/nein), `zeitpunkt` und `version`.
  Die **Version** zeigt, welchem Banner-Text zugestimmt wurde. Ändert sich der Text, wird die
  Version erhöht, und der Banner fragt neu. Den Text jeder Version hält `implementierungsplan.md`
  (Abschnitt 12) als Nachweis fest.
- **Widerruf:** Der Link „Datenschutz-Einstellungen“ im Fuß jeder Seite öffnet den Banner wieder.
  Nach „Alles ablehnen“ wird die Sitzungsnummer sofort gelöscht.
- **Wo der Banner steht** (seit 14.12.2026): Das Skript `einwilligung.js` steht direkt vor `<main>`
  und baut den Banner genau dort ein, bevor der Inhalt gezeichnet wird. Vorher stand es am Ende der
  Seite: Der Banner kam dann nachträglich und schob den ganzen Inhalt nach unten. PageSpeed hat das
  als „Layout Shift“ gemessen (siehe [Kapitel 25](25_cms.md)). Der Banner bleibt im Seitenfluss,
  nicht schwebend, damit er nichts verdeckt.

**Was der Browser speichert** (der Shop setzt **keine Cookies**):

| Eintrag | Ablage | Wofür | Zustimmung nötig? |
|---|---|---|---|
| `almaPureWarenkorb` | localStorage | Warenkorb | nein |
| `alma-pure-anmeldung` | localStorage | Anmeldung am Kundenkonto | nein |
| `alma-pure-einwilligung` | localStorage | die Entscheidung im Banner | nein |
| `alma-pure-sitzung` | sessionStorage | Zufallsnummer der Statistik, bis der Tab geschlossen wird (seit Kapitel 19 auch die Fassung des A/B-Tests) | **ja** |

**localStorage** bleibt auch nach dem Schließen des Browsers erhalten. **sessionStorage** wird
gelöscht, wenn der Tab geschlossen wird. Nach 30 Minuten ohne Klick beginnt außerdem ein neuer
Besuch mit neuer Nummer.

## Die Datenbank

**Tabelle `ereignisse`** (`supabase/schema.sql`, erst in `datenmodell.md` geplant): Spalten
`ereignis`, `seite`, `sitzung`, `produkt_id`, `menge`, `wert_cent`, `anzahl_artikel` und
`zeitpunkt`. Schutzregeln:

| Regel | Warum? |
|---|---|
| nur die 6 Namen aus dem Messplan | kein Unsinn, kein Schadcode |
| `seite` nur Buchstaben ohne Umlaute, Ziffern, `.`, `_`, `-`, `/` | keine E-Mail-Adresse (`@`), kein Adresszusatz (`?`), kein fremder Link |
| `sitzung` nur im Format einer Zufallsnummer | kein Name passt hinein |
| Uhrzeit setzt die Datenbank, gerundet auf die volle Stunde | sonst ließe sich ein Kauf über Uhrzeit und Betrag einer Bestellung zuordnen |
| höchstens 10 000 Einträge pro Tag | niemand kann die Datenbank vollschreiben und so das Bestellen lahmlegen |
| Lösch-Job (pg_cron) jede volle Stunde: alles älter als 30 Tage | Daten nur so lange wie nötig |
| RLS: alle dürfen eintragen, nur der Admin darf lesen und löschen | Besucher und Kunden sehen keine Statistik |

Wegen der vollen Stunde und der Zufallsnummer heißt die Statistik ehrlich **„pseudonym“** (schwer
zuzuordnen) und nicht „anonym“.

**Funktion `statistik_auswerten()`:** Die Datenbank rechnet alle Kennzahlen, den Trichter und die
Zahlen je Produkt und gibt nur **Summen** zurück, keine einzelnen Einträge. Sie ist doppelt
geschützt:

1. **Prüfung am Anfang:** Ist die Person kein Admin (`ist_admin()`), bricht sie mit „Nur für
   Admins.“ ab. Besucher ohne Login dürfen sie gar nicht erst aufrufen (`revoke … from anon`).
2. **`security invoker`:** Die Funktion liest mit den Rechten der aufrufenden Person. Fehlte die
   Prüfung einmal, sähe eine Kundin trotzdem nur Nullen, weil die Zeilen-Regeln (RLS) weiter gelten.

> **Achtung, Falle in Supabase:** Neue Funktionen und Ansichten im Schema `public` bekommen
> automatisch Rechte für Besucher. Darum steht bei jeder neuen Funktion
> `revoke all … from public, anon, authenticated` und danach nur das nötige `grant`.

## Die Verwaltung (`verwaltung.html`, `js/verwaltung.js`)

Ganz oben steht die neue Karte **„Statistik“**:
- Zeitraum und Anzahl der Einträge
- drei Kennzahlen als große Zahlen, darunter ein Satz wie „Bei 12 von 50 Besuchen kam etwas in
  den Warenkorb.“
- der Trichter als Tabelle mit schmalem Balken je Schritt
- die Zahlen je Produkt (angesehen, hineingelegt, entfernt)

```js
const antwort = await verbindung.rpc("statistik_auswerten");
```

JavaScript **rechnet nichts**, es formatiert nur (24 → „24,0 %“) und schreibt mit `textContent`.
Die Statistik lädt getrennt von den anderen Übersichten: Klappt sie nicht, erscheinen Kunden,
Produkte und Bestellungen trotzdem.

## Die Datenschutzseite

`datenschutz.html` (weiter ein Platzhalter) hat drei neue Abschnitte:
- **„Statistik (nur mit deiner Einwilligung)“:** Zweck, Rechtsgrundlage, was gezählt wird und was
  nicht, Irland, 30 Tage, Tagesgrenze, Widerruf. Dazu ein Button, der den Banner öffnet.
- **„Was dein Browser speichert“:** die Tabelle mit den vier Einträgen
- **„Deine Rechte“**

Der alte Satz „keine Analyse-Werkzeuge“ wurde richtiggestellt: „keine **fremden**
Analyse-Werkzeuge“.

## Bonus: „Kasse geöffnet“ (`begin_checkout`)

Im Trichter fehlte eine Stufe zwischen Warenkorb und Bestellung. Man sah nicht, ob jemand schon im
Warenkorb aufhört oder erst im Formular der Kasse. Darum zählt die Kasse jetzt einmal, sobald sie
mit gefülltem Warenkorb geladen ist. Mitgeschickt werden nur Anzahl Artikel und Warenwert, keine
Formulareingaben.

Eine neue Zählung braucht vier Schritte, **in dieser Reihenfolge**:

| Nr. | Wo | Was |
|---|---|---|
| 1 | `implementierungsplan.md` | Messplan und Trichter ergänzen, Entscheidung mit Begründung |
| 2 | `datenmodell.md` (+ Übersichtsseite) | erlaubter Name und welche Spalten gefüllt sind; mit der Betreiberin abstimmen |
| 3 | `supabase/schema.sql` | Prüfregeln für Name und Spalten, Trichter in `statistik_auswerten()`; Tests anpassen; im SQL Editor ausführen |
| 4 | `js/kasse.js`, `js/verwaltung.js` | zählen (mit `typeof zaehleEreignis === "function"`) und den Namen der Stufe anzeigen |

Der Banner-Text blieb gleich (keine neue Version): Er sagt schon, dass gezählt wird, welche
**Seiten** angesehen werden, und die Kasse ist eine Seite. Die Datenschutzseite nennt die Kasse
jetzt ausdrücklich. Das ist eine Abwägung; in einem echten Shop würde man sie mit der
Datenschutzberatung klären.

## So testen Sie es selbst

1. **SQL Editor:** `schema.sql` ausführen. Die Kontrolle am Ende zeigt 21 × „ok“ (seit dem
   A/B-Test in Kapitel 19: 22 × „ok“).
2. **`test_ereignisse.sql`** (Rechte der Tabelle, Test 23 = Bonus) und **`test_statistik.sql`** (Rechnung mit 50 /
   20 / 12 / 10 / 5 / 3 Besuchen) je in einem neuen Fenster („New query“) ausführen. Die **rote Meldung
   ist gewollt**: Die Tests nehmen am Ende alles zurück. In der Meldung steht bei jedem Punkt „ok“.
3. **Browser, abgemeldet:** Banner erscheint. „Alle akzeptieren“ → Produkt ansehen, in den Warenkorb,
   Warenkorb öffnen, bestellen. Im *Table Editor* stehen die Ereignisse, ohne Namen.
4. **„Datenschutz-Einstellungen“ → „Alles ablehnen“:** Nichts kommt mehr dazu.
5. **Als Admin** unter „Mein Konto“ → „Verwaltung“: Die Karte „Statistik“ zeigt die Zahlen. Ihre
   eigenen Klicks als Admin zählen nicht.

**Stolperfallen aus unseren Tests:**

| Was passiert? | Warum? | Was tun? |
|---|---|---|
| Ein Ereignis kommt nicht an | Der Browser zeigt noch die alte JavaScript-Datei | **Strg + F5** |
| Verwaltung schickt zur Anmeldung, obwohl angemeldet | Die Anmeldung gilt nur für **eine Adresse in einem Browser** (Datei, `localhost:8010` und GitHub Pages sind getrennt) | auf genau dieser Adresse anmelden |
| Ein Besuch mehr als erwartet | Eigener Besuch, **bevor** Sie sich als Admin angemeldet haben | bewusst hingenommen; vor dem Start Testdaten löschen |
| Online fehlt beim **ersten** Öffnen des Warenkorbs „view_cart“, beim Neuladen klappt es (gefunden im Online-Test) | Das Seitenskript stand **vor** `tracking.js`. Beim ersten Besuch kamen die Produktdaten an, bevor `tracking.js` geladen war; die Zählfunktion gab es noch nicht, und die Sicherung `typeof …` ließ den Eintrag still ausfallen. Lokal sind die Dateien zu schnell, um es zu bemerken | Seitenskripte stehen jetzt auf allen Seiten **hinter** `tracking.js`, direkt vor `app.js` |

## Grenzen (ehrlich gesagt)

- **Erfundene Ereignisse:** Wer den öffentlichen Schlüssel aus der Website nimmt, kann gültige,
  aber ausgedachte Ereignisse eintragen und die Zahlen verfälschen. Dagegen hilft nur ein eigener
  Server.
- **Wer ablehnt, fehlt.** Die Zahlen zeigen nur Besuche mit Einwilligung.
- **Kleine Zahlen schwanken stark.** Bei 10 Besuchen macht eine Bestellung schon 10 % aus.
- **Kein Wiedererkennen:** Kommt jemand morgen wieder, ist das ein neuer Besuch. Das ist gewollt.
- Herkunft der Besucher, Geräte, Scrolltiefe oder Werbekampagnen werden bewusst nicht erfasst.

## Fragen zum Üben

- Warum speichert die Datenbank die Uhrzeit nur auf die volle Stunde?
- Warum speichert die Einwilligung neben „ja/nein“ auch Zeitpunkt und **Version**?
- Warum prüft `tracking.js` selbst, ob ein Admin angemeldet ist?
- Warum werden „in den Warenkorb“ und „entfernt“ in `warenkorb.js` gezählt und nicht bei jedem
  Button?
- Was sähe eine Kundin, wenn in `statistik_auswerten()` die Admin-Prüfung fehlte? (Tipp: RLS und
  `security invoker`)
- Warum heißt die Statistik „pseudonym“ und nicht „anonym“?
- Warum ging „view_cart“ nur online und nur beim ersten Besuch verloren, und warum fiel das auf
  dem eigenen Rechner nicht auf?
- Warum musste beim Bonus die Datenbank **vor** dem Code geändert werden? (Tipp: Was hätte die
  Prüfregel mit einem `begin_checkout` gemacht, das schon online gesendet wird?)

[← Bestellen als Gast](17_bestellen_als_gast.md) · [Übersicht](README.md) · [A/B-Test →](19_ab_test.md)
