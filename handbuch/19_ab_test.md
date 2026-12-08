# 19. A/B-Test: Versandvorteil am Button

[← Statistik mit Einwilligung](18_statistik.md) · [Übersicht](README.md) · [Sicherheitsregeln →](20_sicherheitsregeln_claude_code.md)

## Die Idee

Bei einem **A/B-Test** sehen Besucher zufällig eine von zwei Fassungen einer Seite. Danach vergleicht
man, ob sich das Verhalten unterscheidet. So entscheidet man nicht nach Bauchgefühl, sondern nach
Zahlen.

Getestet wird **eine einzige Änderung** auf der Produktseite (`produkt.html`):

| Fassung | Was steht unter dem Button „In den Warenkorb“? |
|---|---|
| **A** (Kontrolle) | wie bisher: nichts Zusätzliches |
| **B** (Test) | „Ab 79,00 € versandkostenfrei · Lieferung in 2–4 Werktagen“ |

**Hypothese** (Aufbau *wenn – dann – weil*):

> Wenn wir den Versandvorteil direkt unter dem Button zeigen, legen mehr Besucher, die ein Produkt
> ansehen, es in den Warenkorb, weil unklare Zusatzkosten ein häufiger Grund zum Zögern sind.

Das ganze Konzept steht in **`ab-test.md`** (Projektordner): Hypothese, Zielgruppe, Kennzahlen,
Stichprobe, Prüfungen, Entscheidungsregel, Testprotokoll und später das Ergebnis. Es wurde **vor**
dem Programmieren geschrieben und freigegeben.

## Wer ist im Test?

- **Im Test:** Besuche mit Einwilligung „Alle akzeptieren“, die mindestens ein Produkt ansehen.
- **Nicht im Test:** Besuche ohne Einwilligung (sehen immer A, nichts wird gespeichert), der Admin
  (wird nie gezählt), Besuche ohne Produktseite.
- **Zuteilung:** zufällig 50 : 50, **je Besuch**. Die Fassung bleibt während des ganzen Besuchs
  gleich. Bei einem neuen Besuch wird neu ausgelost: Der Shop erkennt niemanden wieder, das ist
  aus Datenschutzgründen gewollt.

## Messplan und Kennzahlen

Es kommt **kein neues Ereignis** dazu. Jedes Ereignis aus Kapitel 18 bekommt nur ein zusätzliches
Merkmal: `variante` (`a` oder `b`).

| Art | Kennzahl | Rechnung | Testrechnung |
|---|---|---|---|
| **Hauptkennzahl** | Warenkorb-Quote der Produktbesuche | Besuche mit Produkt **und** Warenkorb ÷ Besuche mit Produkt | A: 8 von 40 = 20 % · B: 11 von 40 = 27,5 % |
| **Leitplanke 1** | Bestellquote der Produktbesuche | Besuche mit Produkt und Bestellung ÷ Besuche mit Produkt | darf in B nicht deutlich sinken |
| **Leitplanke 2** | Entfernen-Quote | Besuche mit „entfernt“ ÷ Besuche mit Warenkorb | darf in B nicht deutlich steigen |
| Nebenkennzahl | Ø Warenwert je Bestellung | nur beobachten | |

**Warum Leitplanken?** Mehr Warenkörbe nützen nichts, wenn danach weniger bestellt oder mehr wieder
herausgenommen wird. Die Leitplanken passen auf, dass die Änderung nicht an anderer Stelle schadet.

## Stichprobe und Laufzeit

- **Rechnung vorab:** Um einen Unterschied von 20 % auf 25 % sicher zu erkennen (Irrtum 5 %,
  Teststärke 80 %), braucht man **rund 1 100 Produktbesuche je Fassung**.
- **Ehrlich:** So viele Besuche hat der Demo-Shop nicht. Er ist deshalb ein **Lern-Test**: Ablauf,
  Messung und Auswertung sind echt, das Ergebnis ist nur ein Hinweis.
- **Laufzeit fest 14 Tage** (jeder Wochentag kommt zweimal vor). Start und Ende werden vorher
  eingetragen.
- **Nicht früher stoppen** und nicht zwischendurch auf die Hauptkennzahl schauen, um zu entscheiden
  („kein Peeking“). Bei kleinen Zahlen wechselt die Führung oft zufällig.
- Ereignisse werden nach 30 Tagen gelöscht. Darum endet der Test vorher, und das Ergebnis kommt
  sofort in `ab-test.md`.

## Prüfungen während des Tests

| Wann | Was wird geprüft? |
|---|---|
| Tag 1 | Technik: Beide Fassungen kommen an, B zeigt die Zeile, A ist unverändert, keine Fehler in der Konsole, Handy 320 px |
| Tag 3, 7, 10 | **Zuteilung:** etwa 50 : 50? Ab 100 Besuchen ist alles unter 40 % oder über 60 % ein Warnzeichen (meist ein Fehler, der nur in einer Fassung auftritt) |
| Tag 3, 7, 10 | Leitplanken: nur bei grobem Ausreißer anhalten |
| ganze Zeit | keine anderen Änderungen am Shop (Preise, Texte, Versandgrenze) |

## Die Entscheidungsregel (vorab festgelegt)

**B übernehmen**, wenn das **95-%-Vertrauensintervall** für den Unterschied ganz **über 0** liegt
**und** keine Leitplanke in B mehr als 2 Prozentpunkte schlechter ist. **Sonst A behalten.**

*Vertrauensintervall in einfachen Worten:* der Bereich, in dem der echte Unterschied mit hoher
Wahrscheinlichkeit liegt. In der Testrechnung ist B um **+7,5 Prozentpunkte** besser, aber das
Intervall reicht von **−11,1 bis +26,1**. Es schließt die 0 ein. B kann also besser, gleich oder
schlechter sein: „kein Nachweis eines Unterschieds“ (nicht: „kein Unterschied“).

## Wie die Fassung entsteht (`js/tracking.js`)

```
Besucherin öffnet eine Produktseite
   ↓
produktseite.js fragt holeTestVariante()
   ↓
tracking.js:
  1. Test eingeschaltet (AB_TEST_AKTIV)?   nein → "a"
  2. Einwilligung da?                       nein → "a" (nichts gespeichert)
  3. Admin angemeldet?                      ja   → "a"
  4. Besuch holen (sessionStorage "alma-pure-sitzung"):
       Nummer und Fassung schon da?         ja   → dieselbe Fassung
                                            nein → auslosen: "a" oder "b"
   ↓
Fassung "b" → Zeile unter dem Button einsetzen
Jedes Ereignis dieses Besuchs schickt variante: "a" oder "b" mit
```

Ausgelost wird mit `crypto.getRandomValues`, dem Zufall des Browsers für Sicherheitszwecke:

```js
function neueTestVariante() {
  return crypto.getRandomValues(new Uint8Array(1))[0] < 128 ? "a" : "b";
}
```

Eine Zufallszahl von 0 bis 255: unter 128 heißt „a“, sonst „b“. Das ist genau halbe-halbe.
Bei 2 000 Probeläufen kamen 1 002 × A und 998 × B heraus.

**Fehler stören nie:** Klappt irgendetwas nicht, gibt `holeTestVariante()` einfach „a“ zurück. Der
Shop sieht dann aus wie immer.

## Fassung B anzeigen (`js/produktseite.js`, `css/style.css`)

Die Produktseite wartet auf zwei Dinge gleichzeitig: die Produktdaten **und** die Fassung. Erst dann
baut sie die Seite. So ist die Zeile von Anfang an da, nichts springt oder flackert.

```js
Promise.all([produkteBereit, testVariante]).then(function (antworten) { … });
```

- Der Betrag kommt aus `VERSANDKOSTENFREI_AB` in `warenkorb.js`. Ändert sich die Grenze, stimmt die
  Zeile automatisch.
- CSS-Klasse `versand-vorteil`: 16 px, dunkles Salbei, Kontrast 5,8 : 1.
- Die kleine Handy-Leiste oben ist in beiden Fassungen gleich (dort ist kein Platz für eine zweite
  Zeile).

## Die Datenbank

**Neue Spalte `variante`** in der Tabelle `ereignisse` (erst in `datenmodell.md` geplant und
abgestimmt, dann in `schema.sql`):

| Regel | Warum? |
|---|---|
| darf leer sein | Ereignisse vor dem Test und nach dem Test haben keine Fassung |
| nur `a` oder `b` (Prüfregel `ereignisse_variante_pruefen`) | kein Unsinn, kein Text, kein Name passt hinein |
| Besucher dürfen sie nur beim Eintragen füllen (`grant insert (… variante)`) | ändern oder lesen geht nicht |

**Funktion `ab_test_auswerten()`** (`schema.sql`, Teil 9c) rechnet alles je Fassung: Besuche,
Zuteilung, uneinheitliche Besuche, Quoten, Warenwert, Unterschied und Vertrauensintervall. Sie ist
genauso geschützt wie `statistik_auswerten()`:

1. Prüfung am Anfang mit `ist_admin()`, sonst „Nur für Admins.“
2. `security invoker`: Es gelten die Rechte der aufrufenden Person (RLS).
3. `revoke all … from public, anon, authenticated`, danach nur `grant execute … to authenticated`.

**Teil 9d:** `notify pgrst, 'reload schema';` sagt der Supabase-Schnittstelle, dass sich die Tabellen
geändert haben (siehe Stolperfallen).

**Test im SQL Editor:** `supabase/test_ab_test.sql` prüft in 11 Punkten Rechte, Prüfregel und
Rechnung (z. B. 20,0 % gegen 27,5 %, Intervall −11,1 bis +26,1). Wie die anderen Tests nimmt er am
Ende alles zurück; die **rote Meldung ist gewollt**.

## Die Verwaltung (`verwaltung.html`, `js/verwaltung.js`)

Unter der Karte „Statistik“ steht die neue Karte **„A/B-Test“**:

- Zeitraum und **Zuteilung** (z. B. „50 Besuche mit Fassung A, 50 Besuche mit Fassung B
  (Anteil B: 50 %)“), mit Warnzeichen, wenn sie außerhalb von 40 bis
  60 % liegt oder ein Besuch beide Fassungen hatte („uneinheitlich“)
- Tabelle mit Fassung A und B: Produktbesuche, Warenkorb-Quote, Bestellquote, Entfernen-Quote,
  Ø Warenwert
- **Ergebnis der Hauptkennzahl:** Unterschied und Intervall in Prozentpunkten, dazu ein Satz wie
  „Das Intervall schließt 0 ein: kein Nachweis eines Unterschieds.“

Wie immer: Die Datenbank rechnet, JavaScript schreibt nur mit `textContent`.

## Datenschutz

- **Banner Version 2:** Ein Satz zum Vergleich zweier Fassungen kam dazu. Darum steigt
  `EINWILLIGUNG_VERSION` in `einwilligung.js` auf 2, und alle werden einmal neu gefragt. Der genaue
  Text steht als Nachweis in `implementierungsplan.md` (Abschnitt 12), Version 1 bleibt daneben
  stehen.
- **Datenschutzseite:** neuer Absatz „Vergleich zweier Fassungen (A/B-Test)“.
- **Kein neuer Speicher-Eintrag**, keine Cookies. Die Fassung steht mit der Zufallsnummer in
  `alma-pure-sitzung`:

| Eintrag | Ablage | Wofür | Zustimmung nötig? |
|---|---|---|---|
| `alma-pure-sitzung` | sessionStorage | Zufallsnummer der Statistik und, während eines Vergleichs, die Fassung (A oder B) | **ja** |

## So testen Sie es selbst

1. **Vorschau starten:** Eintrag „website“ in `.claude/launch.json`, Adresse
   `http://localhost:8010` (Port 8000 ist von einem anderen Projekt belegt).
2. **SQL Editor:** `schema.sql` ausführen. Die Kontrolle am Ende zeigt 22 × „ok“. Danach
   `test_ab_test.sql` in einem neuen Fenster: in der roten Meldung 11 × „ok“.
3. **Neues privates Fenster:** Banner erscheint. „Alles ablehnen“ → Produktseite zeigt immer A.
4. **„Alle akzeptieren“:** Produktseite öffnen. Im Browser unter *Entwicklertools → Anwendung →
   Sitzungsspeicher* steht bei `alma-pure-sitzung` die Fassung. Privates Fenster schließen und ein
   neues öffnen und wieder zustimmen: Das ist ein neuer Besuch, die Fassung wird neu ausgelost.
5. **Table Editor:** Jedes neue Ereignis hat in der Spalte `variante` ein „a“ oder „b“.
6. **Als Admin** unter „Mein Konto“ → „Verwaltung“: Die Karte „A/B-Test“ zeigt die Zahlen.

**Stolperfallen aus unseren Tests:**

| Was passiert? | Warum? | Was tun? |
|---|---|---|
| Ereignisse werden mit Fehler 400 abgelehnt: „Could not find the 'variante' column … in the schema cache“. Im Shop merkt man nichts | Zuerst vermutet: Die Schnittstelle kannte die neue Spalte noch nicht (Zwischenspeicher). Die **eigentliche Ursache** zeigte erst eine Prüfabfrage: Spalte, Regel und Funktion fehlten ganz, `schema.sql` war nie angekommen | Nach **jedem** SQL-Lauf eine Prüfabfrage machen. Keine Fehlermeldung heißt nicht, dass alles da ist. Teil 9d lädt den Zwischenspeicher zusätzlich neu |
| Ohne die Prüfung wäre der ganze Test ohne Daten gelaufen | Die Statistik übergeht Fehler absichtlich still, damit der Shop nie gestört wird | Tag-1-Prüfung im Table Editor ernst nehmen |
| Ein Test meldet „FEHLER“, obwohl die Funktion stimmt | Die Erwartung im Test war falsch gezählt (103 statt 102 Besuche) | Erst nachrechnen, dann den Code ändern. Auch Tests können Fehler haben |
| Die Verwaltung zeigt 1 „uneinheitlichen“ Besuch | Beim Testen wurde die Fassung von Hand von B auf A umgestellt | richtig erkannt; Testdaten vor dem Start löschen |
| Die neue Zeile erscheint nicht | Der Browser zeigt noch die alte JavaScript-Datei | **Strg + F5** |
| Vorschau startet nicht | Port 8000 ist belegt | Port 8010 nutzen |

## Grenzen (ehrlich gesagt)

- **Zu wenig Besuche** für ein sicheres Ergebnis (Lern-Test).
- **Kein Wiedererkennen:** Dieselbe Person kann bei verschiedenen Besuchen beide Fassungen sehen.
  Das verwischt den Unterschied eher, als dass es ihn vergrößert.
- **Wer ablehnt, fehlt** und sieht immer A.
- Der Test zeigt nur, **ob** sich etwas ändert, nicht **warum**.
- Die Grenzen aus Kapitel 18 (erfundene Ereignisse, kleine Zahlen) gelten weiter.

## Fragen zum Üben

- Was ist der Unterschied zwischen Hauptkennzahl und Leitplanke? Nennen Sie je ein Beispiel.
- Warum wird nur **eine** Sache auf einmal geändert?
- Warum wird je **Besuch** ausgelost und nicht bei jedem Seitenaufruf neu?
- Warum sehen Besucher ohne Einwilligung immer Fassung A?
- Warum braucht der Banner wegen des A/B-Tests eine neue Version?
- Warum darf man nicht früher aufhören, wenn B nach drei Tagen vorne liegt?
- Was bedeutet ein Intervall von −11,1 bis +26,1 Prozentpunkten für die Entscheidung?
- Was sagt eine Zuteilung von 65 : 35 nach 200 Besuchen aus, und was tun Sie dann?
- Warum hätte der Fehler mit der fehlenden Spalte im Shop niemand bemerkt, und wie haben wir ihn
  trotzdem gefunden?

[← Statistik mit Einwilligung](18_statistik.md) · [Übersicht](README.md) · [Sicherheitsregeln →](20_sicherheitsregeln_claude_code.md)
