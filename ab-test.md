# A/B-Test: Versandvorteil am Button (Alma Pure, DemoShop)

Stand: 08.12.2026 · Status: gestartet am 07.12.2026, geplant bis 20.12.2026, **vorzeitig beendet am 08.12.2026 um 15:40 Uhr** (Präsentationstermin, siehe Testprotokoll) · Grundlage: Kursunterlagen (Folien 8 bis 18), implementierungsplan.md (Statistik mit Einwilligung), CLAUDE.md des Projekts

> Hinweis: Dies ist ein Demo-Shop mit erfundenen Testdaten. Die Besucherzahlen reichen für ein belastbares Ergebnis nicht aus (siehe Abschnitt 6). Der Test zeigt den vollständigen Ablauf, die Aussagekraft ist begrenzt.

## 1. Ausgangslage und Hypothese

**Beobachtung:** Auf der Produktseite (`produkt.html`) steht unter dem Preis nur „inkl. MwSt., zzgl. Versand“. Dass ab 79,00 € keine Versandkosten anfallen und die Lieferung 2–4 Werktage dauert, steht erst weiter unten in der Box „Versand und Rückgabe“. Wer kurz vor dem Klick auf „In den Warenkorb“ zögert, sieht diese Angaben nicht.

**Hypothese:**

> Wenn wir den Versandvorteil direkt unter dem Button „In den Warenkorb“ zeigen, legen mehr Besucher, die ein Produkt ansehen, es in den Warenkorb, weil unklare Zusatzkosten ein häufiger Grund zum Zögern sind.

Aufbau: *Wenn* (Änderung) – *dann* (messbare Wirkung) – *weil* (Begründung).

**Was der Test nicht zeigt:** Er sagt nur, *ob* sich das Verhalten ändert, nicht *warum*. Die Begründung bleibt eine Vermutung.

## 2. Zielgruppe und Zuteilung

| | Wer? |
|---|---|
| **Im Test** | Besuche (Sitzungen) mit Einwilligung „Alle akzeptieren“, die mindestens eine Produktseite ansehen (`view_item`). Nur sie sehen den Unterschied überhaupt. |
| **Nicht im Test** | Besuche ohne Einwilligung (sehen immer A und werden nicht gezählt), der Admin (wird nie gezählt), Besuche ohne Produktseite |

- **Zuteilung:** zufällig, 50 : 50, **je Besuch**. Die Fassung wird ausgelost, wenn die Sitzungsnummer entsteht, und zusammen mit ihr im sessionStorage gemerkt (`alma-pure-sitzung`). So sieht ein Besuch durchgehend dieselbe Fassung.
- **Warum je Besuch?** Alle Kennzahlen der Statistik werden je Sitzung gezählt. Zuteilung und Zählung passen so zusammen.
- **Bewusste Grenze:** Der Shop erkennt Besucher über mehrere Besuche nicht wieder (Datenschutz, keine Besucherkennung). Dieselbe Person kann bei einem späteren Besuch die andere Fassung sehen. Das verwischt den Unterschied eher, als dass es ihn vergrößert.

## 3. Varianten

| Variante | Was steht unter dem Button „In den Warenkorb“? |
|---|---|
| **A (Kontrolle)** | wie heute: nichts Zusätzliches |
| **B (Test)** | eine ruhige Zeile: „Ab 79,00 € versandkostenfrei · Lieferung in 2–4 Werktagen“ |

- **Nur eine Änderung.** Alles andere (Preise, Bilder, Texte, Versandgrenze) bleibt gleich. Sonst weiß man am Ende nicht, was gewirkt hat.
- Der Betrag kommt aus derselben Stelle wie im Warenkorb (`VERSANDKOSTENFREI_AB` in `js/warenkorb.js`). Ändert sich die Grenze, stimmt die Zeile automatisch.
- Gestaltung nach CLAUDE.md: Salbei-Ton, mindestens 16 px, ausreichender Kontrast, kein Druck („Nur heute!“ o. Ä.).
- Die Zeile wird beim Aufbau der Seite gleich mit eingesetzt. So springt und flackert nichts.
- **Bewusst gleich in beiden Fassungen:** die kleine Leiste mit Button, die auf dem Handy beim Scrollen oben erscheint. Dort ist kein Platz für eine zweite Zeile; der Unterschied liegt nur am großen Button.
- Umgesetzt in `js/produktseite.js` (Zeile mit der CSS-Klasse `versand-vorteil`, Aussehen in `css/style.css`, Abschnitt 11).

## 4. Messplan für den Test

Es kommt **kein neues Ereignis** dazu. Neu ist nur ein Merkmal an **jedem** Ereignis: `variante` (`a` oder `b`).

| Ereignis | Rolle im Test | Gezählt je |
|---|---|---|
| view_item | **Eintritt in den Test:** Der Besuch hat die Fassung gesehen | Sitzung |
| add_to_cart | **Hauptkennzahl** | Sitzung |
| purchase | **Leitplanke 1** und Nebenkennzahl Warenwert | Sitzung |
| remove_from_cart | **Leitplanke 2** | Sitzung |
| page_view, view_cart, begin_checkout | **Kontrolle:** Trichter je Variante, Zuteilung prüfen | Sitzung |

Weiter gilt alles aus `implementierungsplan.md` Abschnitt 3: nur nach Einwilligung, keine Personendaten, Seite nur als Pfad, Zeit auf die volle Stunde, Beträge in Cent ohne Versand, Löschung nach 30 Tagen.

## 5. Hauptkennzahl, Leitplanken, Nebenkennzahl

Grundlage jeder Quote: **Sitzungen mit view_item** in der jeweiligen Variante (außer bei Leitplanke 2).

| Art | Kennzahl | Rechnung | Bedeutung |
|---|---|---|---|
| **Hauptkennzahl** | Warenkorb-Quote der Produktbesuche | Sitzungen mit view_item und add_to_cart ÷ Sitzungen mit view_item | Daran wird entschieden. |
| **Leitplanke 1** | Bestellquote der Produktbesuche | Sitzungen mit view_item und purchase ÷ Sitzungen mit view_item | Darf in B nicht deutlich sinken. Mehr Warenkorb nützt nichts, wenn weniger bestellt wird. |
| **Leitplanke 2** | Entfernen-Quote | Sitzungen mit add_to_cart und remove_from_cart ÷ Sitzungen mit add_to_cart | Darf in B nicht deutlich steigen. Der Hinweis soll nicht zu „hineinlegen und wieder raus“ führen. |
| Nebenkennzahl | Ø Warenwert je Bestellung | Summe wert_cent der purchase ÷ Anzahl purchase (nur Besuche mit view_item) | Nur beobachten. Vielleicht legen Besucher in B mehr hinein, um die 79 € zu erreichen. |

**Testrechnung zum Nachprüfen:** Variante A: 40 Sitzungen mit view_item, davon 8 mit add_to_cart → 20 %. Variante B: 40 Sitzungen mit view_item, davon 11 mit add_to_cart → 27,5 %. Unterschied: +7,5 Prozentpunkte.

## 6. Stichprobe und Laufzeit

**Rechnung (vorab festgelegt):**

| Annahme | Wert |
|---|---|
| Ausgangsquote (Variante A) | 20 % (Schätzung, echte Zahlen gibt es noch zu wenige) |
| kleinster Unterschied, der erkannt werden soll | +5 Prozentpunkte (20 % → 25 %) |
| Irrtumswahrscheinlichkeit | 5 % (Zufall wird höchstens in 1 von 20 Fällen für einen echten Unterschied gehalten) |
| Teststärke | 80 % (ein echter Unterschied dieser Größe wird in 4 von 5 Fällen gefunden) |
| **nötige Stichprobe** | **rund 1 100 Produktbesuche je Variante, zusammen etwa 2 200** |

**Ehrlich:** So viele Besuche hat der Demo-Shop nicht. Realistisch sind in zwei Wochen eher 100 Produktbesuche je Variante. Damit würde der Test nur sehr große Unterschiede sicher erkennen (etwa 20 % → 36 %).

**Laufzeit:**

- **fest 14 Tage**, zwei volle Wochen, damit jeder Wochentag zweimal vorkommt (am Wochenende kaufen Menschen anders ein als montags).
- Start- und Enddatum werden **vor dem Start** in Abschnitt 10 eingetragen.
- **Nicht früher stoppen**, nur weil eine Variante vorne liegt. Bei kleinen Zahlen wechselt die Führung oft zufällig.
- **Wichtig:** Ereignisse werden nach 30 Tagen automatisch gelöscht. Der Test endet deshalb sicher vorher, und das Ergebnis wird am letzten Tag sofort hier festgehalten.

**Einordnung für die Präsentation:** ein **Lern-Test**. Ablauf, Messung und Auswertung sind echt, das Ergebnis ist wegen der kleinen Zahlen nur ein Hinweis, kein Beweis.

## 7. Prüfungen während des Tests

| Wann | Prüfung | Wenn nicht in Ordnung |
|---|---|---|
| Tag 1 | **Technik:** Beide Varianten kommen in `ereignisse` an, kein neues Ereignis ohne `variante`, B zeigt die Zeile, A ist unverändert, keine Fehler in der Konsole (Content-Security-Policy), Handy mit 320 px Breite | Test anhalten, Fehler beheben, Testdaten löschen, neu starten (neues Startdatum) |
| Tag 3, 7, 10 | **Zuteilung:** Sitzungen A zu B etwa 50 : 50. Ab 100 Sitzungen gilt eine Abweichung von mehr als 10 Prozentpunkten (also unter 40 % oder über 60 %) als Warnzeichen | Ursache suchen, z. B. ein Fehler, der nur in einer Variante auftritt. Nicht einfach weiterlaufen lassen |
| Tag 3, 7, 10 | **Leitplanken:** Bestellquote und Entfernen-Quote je Variante | Nur bei grobem Ausreißer (z. B. B ohne jede Bestellung, A mit mehreren) anhalten und die Technik prüfen |
| ganze Laufzeit | **Kein Entscheiden zwischendurch:** Die Hauptkennzahl wird erst am Ende bewertet (kein „Peeking“) | – |
| ganze Laufzeit | **Keine anderen Änderungen am Shop** (Preise, Texte, Bilder, Versandgrenze) | Änderung mit Datum im Testprotokoll (Abschnitt 10) vermerken |
| ganze Laufzeit | Tagesgrenze von 10 000 Ereignissen nicht erreicht; eigene Besuche nur als Admin oder mit „Alles ablehnen“ | – |

## 8. Entscheidungsregel (vorab festgelegt)

- **B übernehmen**, wenn
  1. das 95-%-Vertrauensintervall für den Unterschied der Hauptkennzahl (B minus A) **ganz über 0** liegt, **und**
  2. keine Leitplanke in B um mehr als **2 Prozentpunkte schlechter** ist als in A.
- **Sonst A behalten** und festhalten: „kein Nachweis eines Unterschieds“. Das heißt nicht „kein Unterschied“, sondern: Mit diesen Zahlen lässt sich keiner zeigen.
- Ergebnis, Zahlen und Entscheidung mit Datum in Abschnitt 11.

*Vertrauensintervall in einfachen Worten:* der Bereich, in dem der echte Unterschied mit hoher Wahrscheinlichkeit liegt. Reicht er von –3 bis +12 Prozentpunkten, kann B besser, gleich oder sogar schlechter sein. Erst wenn der ganze Bereich über 0 liegt, ist B nachweislich besser.

## 9. Datenschutz

- **Einwilligung:** Der Banner bekommt Version 2 mit einem zusätzlichen Satz (Vorschlag): „Dabei zeigen wir manchmal zufällig eine von zwei Fassungen einer Seite, um zu vergleichen, welche verständlicher ist.“ `EINWILLIGUNG_VERSION` steigt auf 2, alle werden einmal neu gefragt. Nachweis in `implementierungsplan.md` Abschnitt 12, die alte Fassung bleibt stehen.
- **Datenschutzseite:** ein Satz zum Vergleich zweier Fassungen; in der Tabelle „Was Ihr Browser speichert“ beim Eintrag `alma-pure-sitzung`: „Zufallsnummer und Testfassung (A oder B)“.
- **Kein neuer Speicher-Eintrag**, keine Cookies. Ohne Einwilligung wird keine Fassung ausgelost oder gespeichert, alle sehen A.
- `variante` ist kein Personendatum. Die Statistik bleibt „pseudonym“.

## 10. Testprotokoll

| Datum | Eintrag |
|---|---|
| 07.12.2026 | Konzept angelegt |
| 07.12.2026 | Spalte `variante`, Funktion `ab_test_auswerten()`, Banner Version 2 umgesetzt (lokal, noch nicht online) |
| 07.12.2026 | **Fund beim Technik-Test:** Ereignisse mit Fassung wurden abgelehnt (Fehler 400, „Could not find the 'variante' column … in the schema cache“). Die Spalte gab es, aber die Supabase-Schnittstelle kannte sie noch nicht. Weil die Statistik Fehler still übergeht, wäre das im Shop nicht aufgefallen; der ganze Test hätte keine Daten gesammelt. Lösung: `notify pgrst, 'reload schema';` (jetzt auch am Ende von `schema.sql`, Teil 9d) |
| 07.12.2026 | **Eigentliche Ursache:** Eine Prüfabfrage zeigte, dass Spalte, Prüfregel und Funktion in der Datenbank ganz fehlten; die Änderungen aus `schema.sql` waren nie angekommen (Grund unklar: Abbruch oder nur ein markierter Teil ausgeführt). Nachgeholt mit einem kurzen Nachtrag (nur die A/B-Teile aus `schema.sql`). Danach: page_view, view_item und add_to_cart kommen mit Fassung an (Status 201), Fassung `c` wird abgelehnt. **Lehre:** Nach jedem SQL-Lauf mit einer Prüfabfrage nachsehen, ob die Änderung wirklich da ist. **Offen:** In der Gesamtprüfung `schema.sql` einmal komplett laufen lassen und prüfen, ob sie ohne Fehler durchläuft. |
| 07.12.2026 | `test_ab_test.sql`: Punkte 1 bis 10 ok; Punkt 11 war ein Zählfehler im Test selbst (102 statt 103 Besuche erwartet), Erwartung korrigiert |
| 07.12.2026 | Fassung B auf der Produktseite umgesetzt und lokal geprüft: Zeile nur bei B, direkt unter dem Button, 16 px, Kontrast 5,76 : 1, bei 320 px ohne seitliches Überstehen; A und „ohne Einwilligung“ unverändert, ohne Einwilligung nichts gespeichert oder gesendet |
| 07.12.2026 | Karte „A/B-Test“ in `verwaltung.html` umgesetzt und als Admin lokal geprüft: lädt fehlerfrei, meldet zu Recht 1 „uneinheitlichen“ Besuch (beim Test von Hand von B auf A umgestellt); mit den Zahlen aus `test_ab_test.sql` gleiche Werte wie die Handrechnung; Texte für „B besser“, „B schlechter“, „kein Nachweis“, „leer“ und das Warnzeichen zur Zuteilung geprüft; 320 px ohne seitliches Überstehen, Tabelle verschiebbar, Schrift mindestens 16 px; Admin ohne Sitzungsnummer (wird nicht gezählt) |
| 07.12.2026 | **Gesamtprüfung im Browser** (als Besucherin ohne Anmeldung): Banner Version 2, ohne Einwilligung Fassung A und nichts gespeichert, mit Einwilligung beide Fassungen, Fassung bleibt im Besuch gleich, alle Ereignisse mit richtiger Fassung in der Datenbank, Handrechnung = `ab_test_auswerten()` = Karte, 320 px, keine neuen Konsolenfehler. **Fund:** Bei 3 und 2 Produktbesuchen zeigte das Intervall „−19,3 bis +119,3“; mehr als +100 ist unmöglich. Grenzen in `schema.sql` jetzt auf −100 bis +100 begrenzt |
| 07.12.2026 | `schema.sql` komplett im SQL Editor ausgeführt: ohne Fehlermeldung, Kontrolle 22 × „ok“. Prüfung danach: Die Karte zeigt die begrenzte Grenze (+100,0), die neue Funktion ist also angekommen. Damit ist der offene Punkt vom Schema-Cache-Fund erledigt: `schema.sql` läuft vollständig durch |
| 07.12.2026 | `test_ab_test.sql` nach dem kompletten Lauf von `schema.sql`: 11 × „ok“ (auch Punkt 6 „leere Tabelle ergibt leere Quoten“ mit der neuen Begrenzung des Intervalls) |
| 07.12.2026 | `test_statistik.sql`: 7 × „ok“, die bisherige Statistik rechnet unverändert |
| 07.12.2026 | `test_ereignisse.sql`: 23 × „ok“ (Rechte, Prüfregeln, volle Stunde, Tagesgrenze, Lösch-Job). **Lokale Gesamtprüfung (Schritt 8) bestanden.** Die Testeinträge in `ereignisse` werden vor dem Start gelöscht |
| 07.12.2026 | **Start:** Veröffentlichung auf GitHub Pages, danach Tag-1-Prüfung online, danach alle Testeinträge in `ereignisse` gelöscht. Erst die Ereignisse nach dem Löschen zählen |
| 07.12.2026 | **Tag-1-Prüfung online bestanden** (GitHub Pages, als Besucherin ohne Anmeldung): Veröffentlichung erfolgreich, Banner Version 2 erscheint, nach „Alle akzeptieren“ beide Fassungen ausgelost (A und B), B zeigt die Zeile direkt unter dem Button, page_view, view_item und add_to_cart kommen mit der richtigen Fassung in `ereignisse` an, keine Fehler in der Konsole. Test-Browser danach auf „Alles ablehnen“ gestellt |
| 08.12.2026 | **Änderung am Shop während des Tests:** freiwilliges Feld „Geburtsdatum“ aus der Kasse entfernt (Datenminimierung), Satz dazu in `datenschutz.html` gestrichen, Hinweis über dem Kassenformular lautet jetzt „Bitte füllen Sie alle Felder aus.“ (es gibt dort kein freiwilliges Feld mehr). Betrifft nur die Kasse, also erst den Schritt **nach** der Messung auf der Produktseite, und gilt für A und B gleich. Produktseite, Preise, Texte am Button und Versandgrenze unverändert. Erwartete Wirkung auf die Hauptkennzahl: keine |
| 07.12.2026, ca. 15:40 Uhr | **Testdaten gelöscht, Test läuft.** Alle 64 Einträge in `ereignisse` im SQL Editor gelöscht (`delete from public.ereignisse;`), Prüfung danach: 0 Einträge, beide Karten in der Verwaltung leer. Gezählt wird ab jetzt |
| 08.12.2026, 15:40 Uhr | **Test vorzeitig beendet.** Grund: Termin der Abschlusspräsentation; die Website soll vorher mit allen Änderungen auf main veröffentlicht und an andere weitergegeben werden. Die Entscheidung fiel **ohne Blick auf die Ergebnisse** (Karte „A/B-Test“ seit dem Start nicht geöffnet, am 08.12.2026 von der Projektverantwortlichen bestätigt), also nicht, weil eine Fassung vorne lag. Gezählt wird für die Auswertung nur bis zu diesem Zeitpunkt. Die Entscheidungsregel (Abschnitt 8) bleibt **unverändert**. **Folgen:** Laufzeit nur gut 1 Tag statt 14 Tagen, nicht jeder Wochentag kommt vor, sehr kleine Stichprobe. Erwartet wird deshalb „kein Nachweis eines Unterschieds“; das Ergebnis ist ein Lern-Ergebnis, kein Beweis |
| ~~09.12., 13.12., 16.12.2026~~ | Prüfungen Tag 3, 7 und 10: _entfallen (Test vorzeitig beendet)_ |
| ~~20.12.2026~~ | ~~Letzter Testtag (14 Tage: 07.12. bis 20.12.2026)~~: _ersetzt durch das vorzeitige Ende am 08.12.2026_ |
| 08.12.2026 | **Auswertung** in Abschnitt 11 eingetragen: kein Nachweis eines Unterschieds (je Fassung nur 1 Besuch mit Produktseite), Fassung A bleibt. `AB_TEST_AKTIV = false` gesetzt |

## 11. Ergebnis

Abgelesen am 08.12.2026 kurz nach dem Testende (15:40 Uhr) in `verwaltung.html`, Karte „A/B-Test“ (rechnet mit `ab_test_auswerten()`). Laufzeit: 07.12.2026, ca. 15:40 Uhr, bis 08.12.2026, 15:40 Uhr (vorzeitig beendet, siehe Testprotokoll).

**Zuteilung:** 3 Besuche mit Fassung A, 3 Besuche mit Fassung B (Anteil B 50,0 %, Soll etwa 50 %). In Ordnung.

| Kennzahl | Fassung A (wie bisher) | Fassung B (mit Versandvorteil) |
|---|---|---|
| Besuche mit Produktseite (Grundlage) | 1 | 1 |
| **Warenkorb-Quote (Hauptkennzahl)** | 100,0 % (1 von 1) | 0,0 % (0 von 1) |
| Bestellquote (Leitplanke 1) | 100,0 % (1 von 1) | 0,0 % (0 von 1) |
| Wieder entfernt (Leitplanke 2) | 33,3 % (1 von 3) | – (kein Besuch mit Warenkorb) |
| Ø Warenwert je Bestellung (nur beobachten) | 174,79 € (1 Bestellung) | – |

*Hinweis zu Leitplanke 2:* Grundlage sind alle Besuche mit „In den Warenkorb“, auch über die Produktkarten auf der Übersichtsseite ohne Besuch der Produktseite. Deshalb 3 Besuche, obwohl nur 1 Besuch die Produktseite sah.

**Hauptkennzahl:** Unterschied B minus A: −100,0 Prozentpunkte. Die Karte zeigt als 95-%-Vertrauensintervall −100,0 bis −100,0 Prozentpunkte und den Text „B nachweislich schlechter“.

**Einordnung (wichtig):** Diese Aussage ist **nicht belastbar**. Je Fassung gab es nur **einen** Besuch mit Produktseite. Die Rechenformel für das Intervall (Normalverteilungs-Näherung) setzt viele Besuche voraus. Bei 1 von 1 und 0 von 1 ist die geschätzte Streuung null, das Intervall schrumpft auf einen Punkt und täuscht Sicherheit vor. Die Karte warnt selbst: „Unter 30 Produktbesuchen je Fassung ist das Intervall nur grob.“ Nötig gewesen wären rund 1 100 Produktbesuche je Fassung (Abschnitt 6). Zwei Besuche sagen nichts darüber, ob der Hinweis wirkt.

**Entscheidung (nach der vorab festgelegten Regel, Abschnitt 8):** Das Intervall liegt nicht ganz über 0, also wird B **nicht** übernommen. **Fassung A bleibt.** Festgehalten wird: **„kein Nachweis eines Unterschieds“**, weil die Stichprobe viel zu klein ist. Ausdrücklich **nicht** „B ist schlechter“.

**Umsetzung:** `AB_TEST_AKTIV = false` in `js/tracking.js` (08.12.2026). Ab der Veröffentlichung sehen alle Fassung A, neue Ereignisse haben keine Fassung mehr. Ereignisse zwischen Testende und Veröffentlichung tragen noch eine Fassung. Die Karte in der Verwaltung kann deshalb später leicht andere Zahlen zeigen; gültig ist das Ergebnis hier. Die Ereignisse werden nach 30 Tagen automatisch gelöscht.

**Lehren für die Präsentation:**
1. Der ganze Ablauf funktioniert: Hypothese, Zuteilung, Messung, Auswertung in der Datenbank, Entscheidungsregel, Protokoll.
2. Ohne genug Besuche ist jedes Ergebnis Zufall. Eine Zahl wie „−100 Prozentpunkte“ wirkt eindeutig, beruht hier aber auf zwei Besuchen.
3. Verbesserung für einen nächsten Test: Bei kleinen Zahlen sollte die Karte statt „nachweislich“ nur „zu wenige Daten“ anzeigen, oder eine Rechenformel nutzen, die auch bei kleinen Zahlen funktioniert (z. B. Wilson-Intervall).
