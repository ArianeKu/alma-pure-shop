# Plan: Sprachfunktion im Chat

Stand: 15.12.2026 · Status: **freigegeben am 15.12.2026** (Entscheidungen E1 bis E4 in Abschnitt 10)
Grundlage: Aufgabe Tag 57 „Sprachfunktion für den Chat“, Präsentation Tag 57 (Block 6 Voice Agents, Folien 31, 33, 34, 38)

---

## 1. Auftrag

Die Geschäftsführung wünscht sich:

- Kundinnen und Kunden sollen ihre Frage im Chat **einsprechen** können, statt sie zu tippen.
- Das Gesprochene kommt **als Text** im Chat an und wird **ganz normal** beantwortet.
- **Kostenlos:** kein neuer kostenpflichtiger Dienst, keine Kosten. Kein Schlüssel und kein Passwort im Code.
- Prüfen, ob im Chat oder in der Datenschutzerklärung etwas ergänzt werden muss.
- Technische Dokumentation, damit andere die Funktion verstehen.

## 2. Ausgangslage im Shop

- Der Chat (`website/js/chat.js`) hat ein Textfeld (höchstens 500 Zeichen) und einen Knopf „Senden“.
- Weg einer Frage heute: Browser → Supabase-Funktion `chat` → Claude (Haiku 5.5) → zurück.
- **Claude kann kein Audio verarbeiten.** Aus Sprache muss also Text werden, **bevor** die Frage an die Funktion `chat` geht.
- In der Präsentation (Folie 31) heißt das die **„Kette“**: Sprache → Text → Sprachmodell → (Stimme).
  Wir brauchen nur das **erste Glied** (Sprache → Text, Fachwort: Speech-to-Text). Den Rest kann der Chat schon.
  Eine Vorlese-Stimme (Text-to-Speech) ist nicht verlangt.

## 3. Mögliche Wege und Entscheidung

| Weg | Kosten | Wohin geht die Aufnahme? | Aufwand | Bewertung |
|---|---|---|---|---|
| **A: Spracherkennung des Browsers** („Web Speech API“) | 0 € | je nach Browser an dessen Hersteller (Chrome: Google, Edge: Microsoft, Safari: Apple); in neueren Chrome/Edge auch **auf dem Gerät** möglich | klein | **gewählt** |
| B: Erkennungsmodell im Browser (z. B. Whisper als WebAssembly) | 0 € | nirgendwohin, bleibt auf dem Gerät | groß: Modell über 40 MB im Repository, Bibliothek in `js/vendor/`, CSP müsste `'wasm-unsafe-eval'` erlauben, langsam auf dem Handy | verworfen |
| C: Bezahlte Dienste aus der Präsentation (OpenAI, Google, ElevenLabs) | Cent je Minute | an den Anbieter | mittel, Schlüssel nötig | verworfen (nicht kostenlos) |
| D: Diktierfunktion des Geräts (Handy-Tastatur, Windows + H) | 0 € | an Apple, Google oder Microsoft | keiner | nur als Hinweis in der Doku, kein eigener Bau |

**Begründung für Weg A:**

1. **Kostenlos und ohne Schlüssel:** Die Erkennung ist im Browser eingebaut. Kein Konto, kein Vertrag, nichts in Supabase-Secrets.
2. **Passt zur Architektur:** Der erkannte Text läuft danach genau den bekannten Weg über die Funktion `chat`. An Supabase, an der Systemanweisung und an der Kostenbremse ändert sich nichts.
3. **CSP bleibt, wie sie ist:** Nicht unsere Seite schickt die Aufnahme weg, sondern der Browser selbst. Darum muss `connect-src` nicht ergänzt werden. (Wird beim Bau geprüft.)
4. **Klein und erklärbar:** ein Knopf und ein überschaubarer Abschnitt JavaScript, keine fremde Bibliothek.

**Nachteil, offen benannt:** In vielen Browsern verlässt die Aufnahme das Gerät und geht an den Browser-Hersteller, zum Teil in die USA. Das regeln wir über einen Hinweis vorher und die Datenschutzerklärung (Abschnitt 6).

## 4. Ablauf aus Sicht der Kundin

1. Kundin öffnet den Chat. Neben „Senden“ steht ein Knopf **„Sprechen“** mit Mikrofon-Zeichen.
   Kann der Browser keine Spracherkennung (z. B. Firefox), **fehlt der Knopf einfach**. Tippen geht immer.
2. Beim **ersten Klick** im Besuch erscheint im Chat ein kurzer Hinweis, wohin die Aufnahme geht,
   mit zwei gleichwertigen Knöpfen: **„Verstanden, Mikrofon starten“** und **„Lieber tippen“**.
   (Die Entscheidung gilt nur, bis die Seite neu geladen wird. Nichts wird im Browser gespeichert.)
3. Der Browser fragt selbst nach der **Erlaubnis fürs Mikrofon**. Das ist Sache des Browsers, nicht unsere.
4. Während der Aufnahme: Knopf zeigt **„Stopp“**, darüber der Text **„Ich höre zu …“**.
   Der erkannte Text erscheint schon beim Sprechen im Textfeld.
5. Die Aufnahme endet bei einer Sprechpause, bei Klick auf „Stopp“ oder mit der Escape-Taste.
6. Der Text **steht im Textfeld und wird nicht sofort abgeschickt.** Die Kundin liest ihn, korrigiert ihn bei Bedarf
   und klickt **„Senden“**. Ab hier läuft alles wie beim Tippen.
7. Fehler (kein Mikrofon, Erlaubnis verweigert, nichts verstanden, keine Verbindung) zeigen eine ruhige
   Meldung im Chat, z. B. „Ich konnte dich leider nicht verstehen. Versuch es noch einmal oder tippe deine Frage.“

**Warum erst ins Textfeld?** Spracherkennung macht Fehler (Produktnamen, Fachwörter wie „Hyaluron“).
Die Kundin behält die Kontrolle, und es geht nichts an Claude, was sie nicht gesehen hat. Das spart außerdem
Fragen aus dem gemeinsamen Guthaben.

## 5. Technische Umsetzung

**Geänderte Dateien:**

| Datei | Änderung |
|---|---|
| `website/js/chat.js` | neuer Abschnitt „Sprachfunktion“: prüfen, ob der Browser es kann; Knopf; Hinweis vor dem ersten Start; Aufnahme starten und stoppen; Text ins Feld; Fehlermeldungen |
| `website/css/style.css` | Abschnitt 27 (Chat) ergänzen: Knopf „Sprechen“, Zustand „hört zu“, Hinweis-Kasten |
| `website/datenschutz.html` | Abschnitt 9 ergänzen, Überblick-Tabelle, Stand-Datum oben und in Abschnitt 15 |
| `handbuch/26_sprachfunktion.md` | neue technische Dokumentation (Aufgabe Schritt 4) |
| `CLAUDE.md` | Beschreibung des Chat-Assistenten um die Sprachfunktion ergänzen |

**Nicht geändert:** Supabase-Funktion `chat`, Systemanweisung, Datenbank, CSP-Zeile, keine neue Seite,
keine fremde Bibliothek, kein neuer Eintrag im Browser-Speicher, keine neuen Statistik-Ereignisse.

**Technische Eckpunkte:**

- Erkennung: `SpeechRecognition` (in Chrome, Edge und Safari unter dem Namen `webkitSpeechRecognition`).
  Sprache `de-DE`, Zwischenergebnisse anzeigen, eine Aufnahme je Klick.
- **Auf dem Gerät, wenn möglich:** Neuere Chrome- und Edge-Versionen (ab etwa 139) können mit
  `processLocally` auf dem Gerät erkennen. Die Eigenschaft ist noch „experimentell“. Beim Bau prüfen wir,
  ob sie zuverlässig funktioniert; wenn ja, nutzen wir sie und passen den Hinweis an. Siehe Entscheidung E2.
- Höchstens 500 Zeichen: längerer Text wird abgeschnitten, der Zähler läuft wie beim Tippen mit.
- Anzeige nur mit `textContent` (wie überall im Chat).
- Mikrofon nur über **HTTPS** oder `localhost`: GitHub Pages und die lokale Vorschau (Port 8010) passen.
- Barrierefreiheit: echter `<button>`, `aria-pressed` während der Aufnahme, Statusmeldung für Vorleseprogramme,
  per Tastatur bedienbar, Schrift mindestens 16 px, Mikrofon-Zeichen als selbst gezeichnetes SVG im Skript
  (keine Bilddatei, darum kein Eintrag in der Bildliste nötig).

## 6. Datenschutz-Bewertung (Vorschlag, keine Rechtsberatung)

| Frage | Bewertung |
|---|---|
| Bekommt der Shop die Aufnahme? | **Nein.** Weder Supabase noch Anthropic bekommen Audio. Bei uns kommt nur der fertige Text an, wie beim Tippen. |
| Wer bekommt die Aufnahme? | Der **Hersteller des Browsers** für die Erkennung (Chrome: Google, Edge: Microsoft, Safari: Apple), teils in den USA. Bei Erkennung auf dem Gerät: niemand. |
| Ist ein Hinweis im Chat nötig? | **Ja.** Die Kundin muss vorher wissen, wohin ihre Stimme geht (Art. 13 DSGVO, Folie 38 „Information“). Darum der Hinweis vor dem ersten Start mit zwei gleichwertigen Knöpfen. |
| Ist eine Ergänzung der Datenschutzerklärung nötig? | **Ja.** Abschnitt 9 bekommt einen Absatz „Spracheingabe“: was, wozu, Rechtsgrundlage, Empfänger, Drittland, Speicherdauer. Dazu eine Zeile in der Überblick-Tabelle. |
| Rechtsgrundlage | Vorschlag: **Einwilligung** (Art. 6 Abs. 1 lit. a DSGVO) durch den Klick auf „Verstanden, Mikrofon starten“. Freiwillig, Tippen geht immer. |
| Wird etwas gespeichert? | Vom Shop: die Aufnahme nicht. Der erkannte Text wird nach dem Senden wie jede getippte Frage behandelt (Platzhalter für E-Mail/Telefon/IBAN, 30 Tage). Was der Browser-Hersteller speichert, regeln dessen Bedingungen; darauf verweisen wir. |
| Biometrie (Art. 9 DSGVO)? | **Nein.** Die Stimme wird nicht genutzt, um eine Person zu erkennen, nur um Wörter zu erkennen. |
| Aufnahme von Gesprächen (§ 201 StGB)? | Trifft nicht zu: Es wird kein Gespräch aufgezeichnet, die Kundin spricht selbst und bewusst. |
| Browser-Speicher? | Nichts Neues. Die Tabelle „Was dein Browser speichert“ bleibt unverändert. Die Mikrofon-Erlaubnis verwaltet der Browser selbst. |
| KI-Hinweis (Art. 50 KI-VO) | Besteht schon im Chat und bleibt. |

## 7. Grenzen (gehören später in die Doku)

- **Firefox:** keine Spracherkennung, der Knopf wird ausgeblendet.
- Ohne Internet funktioniert die Erkennung im Server-Modus nicht.
- Erkennung kann Wörter falsch verstehen, besonders Produktnamen. Deshalb erst ins Textfeld.
- Die Qualität hängt von Mikrofon und Umgebung ab.
- Wir haben keinen Einfluss darauf, was der Browser-Hersteller mit der Aufnahme macht.
- Die Spracherkennung ist ein Standard, den noch nicht alle Browser gleich umsetzen. Bei neuen Browser-Versionen erneut testen.
- Keine Antwort als Stimme (Vorlesen). Wäre ein eigener späterer Schritt.

## 8. Test (vor der Übernahme nach main)

| Nr. | Test | Erwartung |
|---|---|---|
| T1 | Chrome oder Edge, Frage einsprechen | Hinweis erscheint, nach Erlaubnis steht der Text im Feld, nach „Senden“ kommt eine Antwort |
| T2 | „Lieber tippen“ wählen | kein Mikrofon, Textfeld bekommt den Fokus |
| T3 | Mikrofon-Erlaubnis verweigern | ruhige Fehlermeldung, Tippen geht weiter |
| T4 | Firefox | kein Knopf „Sprechen“, Chat funktioniert |
| T5 | Handy (Chrome Android oder Safari iOS) | Knopf gut erreichbar, Aufnahme funktioniert |
| T6 | Nur Tastatur | Knopf erreichbar, Escape beendet die Aufnahme |
| T7 | Sehr lange Aufnahme | Text endet bei 500 Zeichen |
| T8 | Netzwerk im Browser prüfen (Entwicklerwerkzeuge) | keine neue Verbindung von unserer Seite außer zu Supabase |
| T9 | Seite neu laden | Hinweis erscheint wieder, nichts im Browser-Speicher |

Hinweis: Die Tests mit echtem Mikrofon machst **du** in deinem Chrome oder Edge. Das eingebaute Vorschau-Fenster
von Claude hat kein Mikrofon. Eine echte Antwort von Claude (T1) kostet etwas aus dem gemeinsamen Guthaben:
vorher absprechen, eine Testfrage reicht.

## 9. Reihenfolge der Arbeitsschritte

1. Diesen Plan freigeben (offene Entscheidungen unten klären) und auf `develop` sichern.
2. Knopf und Spracherkennung in `chat.js` und `style.css` bauen, in der lokalen Vorschau prüfen.
3. Datenschutz: Hinweis im Chat und Absatz in `datenschutz.html`.
4. Tests T1 bis T9, Ergebnisse in diese Datei eintragen.
5. Doku `handbuch/26_sprachfunktion.md` schreiben, `CLAUDE.md` nachziehen.
6. Auf `develop` sichern, danach Übernahme nach `main` (= live auf GitHub Pages).

## 10. Entscheidungen (freigegeben am 15.12.2026)

| Nr. | Frage | Entscheidung |
|---|---|---|
| E1 | Text erst ins Textfeld oder sofort senden? | **Erst ins Textfeld** (Kontrolle, weniger Fehlfragen, spart Guthaben) |
| E2 | Erkennung auf dem Gerät (`processLocally`) nutzen, wo der Browser es kann? | **Ja, wenn es beim Test zuverlässig klappt**; sonst überall Server-Erkennung mit Hinweis |
| E3 | Hinweis vor jedem Start oder einmal je Besuch? | **Einmal je Besuch** (bis zum Neuladen), ohne Speicherung |
| E4 | Beschriftung des Knopfs | **„Sprechen“** mit Mikrofon-Zeichen (Text ist für alle verständlich, nicht nur das Zeichen) |

## 11. Testergebnisse

**Umsetzung:** Code und Datenschutz am 15.12.2026 auf `develop` (Commit 4897684),
Dokumentation in `handbuch/26_sprachfunktion.md`.

**Test 1, 15.12.2026, Vorschau in Claude Code (ohne Mikrofon):** Die Erkennung wurde nur für den Test
ersetzt, damit sie eine Frage „hört“. Der Vorschau-Browser (Chromium) meldet für die Erkennung auf dem
Gerät `unavailable`, deshalb lief der Server-Modus.

| Nr. | Ergebnis |
|---|---|
| T1 | Teilweise: „Was kostet der Versand“ stand im Feld, Zähler 22 / 500, nichts gesendet. **Offen:** echtes Mikrofon und Antwort von Claude |
| T2 | ok: Hinweis verschwindet, Fokus im Textfeld |
| T3 | ok: Meldung „Das Mikrofon ist nicht freigegeben …“ (simuliert) |
| T4 | offen: in Firefox prüfen, dass kein Knopf erscheint |
| T5 | Teilweise: Handy-Breite 375 px passt, alles in einer Zeile. **Offen:** echtes Handy |
| T6 | ok: Escape beendet die Aufnahme, das Fenster bleibt offen; Knopf zeigt „Stopp“ mit `aria-pressed="true"` |
| T7 | ok: 700 Zeichen werden auf 500 gekürzt |
| T8 | ok: keine neue Verbindung, keine Fehler in der Konsole |
| T9 | ok: nur der bekannte Eintrag „alma-pure-einwilligung“ im Browser-Speicher |
| Zusatz | ok: zweiter Klick ohne Hinweis; Meldung „Ich habe nichts gehört“; Link `datenschutz.html#spracheingabe` springt zum Absatz |

**Test 2, 15.12.2026, echtes Mikrofon in Microsoft Edge (Computer, lokale Vorschau Port 8010):**

| Nr. | Ergebnis |
|---|---|
| T1 | **ok:** Hinweis erschien, Mikrofon freigegeben, gesprochene Frage stand als Text im Feld, nach „Senden“ kam eine Antwort des Chat-Assistenten |

Nicht festgehalten wurde, ob der Hinweis „auf dem Gerät“ oder den Server-Modus anzeigte.
**Noch offen (optional):** T4 (Firefox ohne Knopf) und T5 (echtes Handy), nach dem Veröffentlichen auch im Live-Shop.
