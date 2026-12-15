# 26. Spracheingabe im Chat (Tag 57)

[← CMS und SEO](25_cms.md) · [Übersicht](README.md)

## Worum ging es?

Auftrag der Geschäftsführung (Aufgabe Tag 57): Kundinnen und Kunden sollen ihre Frage im Chat
**einsprechen** können. Das Gesprochene kommt **als Text** im Chat an und wird **ganz normal**
beantwortet. Bedingungen: **kostenlos**, kein neuer kostenpflichtiger Dienst, kein Schlüssel im Code.
Außerdem prüfen, ob Chat oder Datenschutzerklärung etwas brauchen, und die Funktion technisch
dokumentieren (dieses Kapitel).

Der Plan mit allen Entscheidungen steht in **`sprachfunktion-plan.md`** im Projektordner.
Er wurde am 15.12.2026 freigegeben und gesichert, **bevor** Code geschrieben wurde.

## Die Grundidee in einem Satz

**Der Browser macht aus Sprache Text, der Chat macht alles andere wie bisher.**

Claude kann kein Audio verarbeiten. Deshalb muss aus der Sprache Text werden, bevor die Frage an
unsere Supabase-Funktion `chat` geht. In der Präsentation (Folie 31) heißt das die **„Kette“**:
Sprache → Text → Sprachmodell → (Stimme). Wir bauen nur das **erste Glied** (Speech-to-Text).
Eine Vorlese-Stimme war nicht verlangt.

## Schritt 1: Welcher Weg?

| Weg | Kosten | Wohin geht die Aufnahme? | Ergebnis |
|---|---|---|---|
| **A: Spracherkennung des Browsers** („Web Speech API“) | 0 € | zum Hersteller des Browsers, oder sie bleibt auf dem Gerät | **gewählt** |
| B: Erkennungsmodell im Browser (z. B. Whisper) | 0 € | bleibt auf dem Gerät | verworfen: Modell über 40 MB, CSP müsste gelockert werden |
| C: Bezahlte Dienste (OpenAI, Google, ElevenLabs) | Cent je Minute | an den Anbieter | verworfen: nicht kostenlos, Schlüssel nötig |
| D: Diktierfunktion des Geräts (Handy-Tastatur, Windows + H) | 0 € | an Apple, Google oder Microsoft | funktioniert ohnehin, ist aber nichts Eigenes |

**Warum Weg A?** Kostenlos und ohne Schlüssel. Passt zur bestehenden Architektur, weil der Text
danach den bekannten Weg nimmt. Keine fremde Bibliothek. Die CSP bleibt unverändert, weil nicht
unsere Seite die Aufnahme verschickt, sondern der Browser selbst.

**Freigegebene Entscheidungen (E1 bis E4):**

| Nr. | Entscheidung | Warum |
|---|---|---|
| E1 | Erkannter Text kommt **ins Textfeld**, nicht sofort an Claude | Erkennung macht Fehler; die Person behält die Kontrolle; spart Guthaben |
| E2 | Erkennung **auf dem Gerät**, wenn der Browser sie fertig anbietet | Datenschutzfreundlicher: Die Aufnahme verlässt das Gerät nicht |
| E3 | Hinweis **einmal je Besuch**, nichts gespeichert | Information vor dem Start (Art. 13 DSGVO), ohne zu nerven |
| E4 | Knopf mit dem Wort **„Sprechen“** und Mikrofon-Zeichen | Ein Wort versteht jede Person, ein Zeichen allein nicht unbedingt |

## Ablauf aus Sicht der Kundin

```
Chat öffnen → Knopf „Sprechen“
   → beim ersten Mal im Besuch: Hinweis „Spracheingabe“
        [Lieber tippen]  [Verstanden, Mikrofon starten]
   → Browser fragt nach der Mikrofon-Erlaubnis (macht der Browser, nicht wir)
   → Knopf wird rot und heißt „Stopp“, darüber „Ich höre zu …“
   → Text erscheint schon beim Sprechen im Textfeld
   → Ende nach einer Sprechpause, mit „Stopp“ oder Escape
   → „Bitte prüfe den Text und klicke dann auf ‚Senden‘.“
   → Senden: ab hier genau wie eine getippte Frage
```

## Wohin geht das Audio? (Datenfluss)

```
                ┌──────────────── Browser der Kundin ────────────────┐
Stimme ─► Mikrofon ─► Spracherkennung des Browsers ─► Text im Textfeld │
                │            │                                       │
                │            ├─ auf dem Gerät (wenn verfügbar): Audio bleibt hier
                │            └─ sonst: Audio ─► Hersteller des Browsers
                │                              (Chrome: Google, Edge: Microsoft,
                │                               Safari: Apple; auch USA)
                └──────────────────────────┬──────────────────────────┘
                                           │ nur TEXT, erst nach Klick auf „Senden“
                                           ▼
                        Supabase-Funktion „chat“ (Irland) ─► Claude (Anthropic, USA)
```

**Wichtig:** Weder der Shop noch Supabase noch Anthropic bekommen jemals eine Aufnahme.
Bei uns kommt nur Text an, und zwar erst, wenn die Person ihn selbst absendet.

## Beteiligte Dateien

| Datei | Was sich geändert hat |
|---|---|
| `website/js/chat.js` | Knopf „Sprechen“, Statuszeile, Abschnitt „Spracheingabe (Tag 57)“ mit der ganzen Logik |
| `website/css/style.css` | Abschnitt 27: Aussehen von Knopf, rotem Aufnahme-Zustand und Statuszeile |
| `website/datenschutz.html` | Abschnitt 9 „Spracheingabe (freiwillig)“ mit Anker `#spracheingabe`, Zeile im Überblick, Stand 15.12.2026 |
| `sprachfunktion-plan.md` | Plan, Entscheidungen, Tests und Testergebnisse |

**Nicht geändert:** Supabase-Funktion `chat`, Systemanweisung, Datenbank, CSP-Zeile, Statistik,
Browser-Speicher. Keine neue Bibliothek, keine Bilddatei (das Mikrofon-Zeichen zeichnet das Skript
selbst als SVG).

## So arbeitet der Code in `chat.js`

Die wichtigsten Bausteine, in der Reihenfolge, in der sie wirken:

1. **Kann der Browser das?**
   `const Erkennung = window.SpeechRecognition || window.webkitSpeechRecognition`
   Chrome, Edge und Safari kennen die Schnittstelle unter dem Namen mit `webkit`, Firefox gar nicht.
   Zusätzlich muss die Seite sicher sein (`isSecureContext`: https oder localhost), sonst gibt es
   kein Mikrofon. Fehlt etwas, wird der Knopf **gar nicht erst gebaut**.

2. **Auf dem Gerät oder über den Server? (`modusErmittelt`)**
   Beim Laden fragt das Skript einmal:
   `Erkennung.available({ langs: ["de-DE"], processLocally: true })`.
   Nur wenn die Antwort `"available"` lautet, also die deutsche Erkennung schon fertig auf dem Gerät liegt,
   wird später `processLocally = true` gesetzt. In allen anderen Fällen, auch bei Fehlern, gilt
   der Server-Modus. Diese Schnittstelle ist noch „experimentell“ und lädt bewusst **kein** Modell
   nach.

3. **Hinweis vor dem ersten Start (`sprachHinweisZeigen`)**
   Ein Kasten im Verlauf mit Text je nach Modus und zwei Knöpfen mit **gleichem Aussehen**.
   Die Zustimmung steht nur in der Variablen `hinweisBestaetigt`, also im Arbeitsspeicher.
   Nach dem Neuladen ist sie weg.

4. **Aufnahme (`aufnahmeStarten`)**
   Neue Erkennung mit `lang = "de-DE"`, `interimResults = true` (Text schon beim Sprechen) und
   `continuous = false` (Ende nach einer Pause). Vier Ereignisse steuern alles:
   - `onstart`: Knopf wird „Stopp“ (`aria-pressed="true"`), Statuszeile „Ich höre zu …“.
   - `onresult`: Alle erkannten Stücke zusammensetzen und mit `textInsFeld` ins Feld schreiben.
     Höchstens 500 Zeichen, der Zähler läuft mit. Schon Getipptes bleibt davor stehen.
   - `onerror`: Fehlercode in einen ruhigen Satz übersetzen (Liste `SPRACH_FEHLER`), zum Beispiel
     `not-allowed` → „Das Mikrofon ist nicht freigegeben …“.
   - `onend`: Knopf zurück auf „Sprechen“, Hinweis „Bitte prüfe den Text …“, Fokus ins Textfeld.

5. **Beenden und Abbrechen**
   - `aufnahmeBeenden()` (Knopf „Stopp“ oder Escape): Das bis dahin Erkannte bleibt.
   - `aufnahmeAbbrechen()` (Fenster schließen oder Frage senden): sofort aus, ohne Meldung.
   Escape beendet während einer Aufnahme **nur** die Aufnahme, nicht das Fenster.

6. **Senden** bleibt unverändert: `senden()` bricht nur vorher eine laufende Aufnahme ab und leert
   die Statuszeile. Danach gelten alle bekannten Regeln: Maskierung, Kostenbremse, Protokoll.

**Sicherheit:** Alles wird mit `createElement` und `textContent` gebaut, nie als HTML. Erkannter Text
ist für den Code dasselbe wie getippter Text.

**Barrierefreiheit:** Echter `<button>`, `aria-pressed` während der Aufnahme, Statuszeile mit
`role="status"` (Vorleseprogramme sagen sie an), per Tastatur bedienbar, Schrift 16 px.
Rot mit Weiß hat ein Kontrastverhältnis von etwa 5,7 : 1.

## Datenschutz: Bewertung und Umsetzung

| Frage | Ergebnis |
|---|---|
| Bekommt der Shop Audio? | Nein, nur den abgesendeten Text |
| Hinweis im Chat nötig? | **Ja**, umgesetzt: Kasten vor dem ersten Start mit Link `datenschutz.html#spracheingabe` |
| Datenschutzerklärung ergänzen? | **Ja**, umgesetzt: Abschnitt 9, Überblick-Tabelle, Stand-Datum |
| Rechtsgrundlage | Einwilligung (Art. 6 Abs. 1 lit. a) über „Verstanden, Mikrofon starten“; Widerruf: Knopf nicht mehr nutzen oder die Mikrofon-Erlaubnis im Browser zurücknehmen |
| Drittland | Möglich (USA) beim Browser-Hersteller, abgesichert nach dessen Angaben (Data Privacy Framework, Standardvertragsklauseln) |
| Biometrie (Art. 9) | Nein: Die Stimme dient nur dazu, Wörter zu erkennen, nicht die Person |
| Browser-Speicher | Nichts Neues, die Tabelle „Was dein Browser speichert“ bleibt gleich |
| Kasten „Widerspruchsrecht“ | Unverändert, weil er nur für berechtigtes Interesse (lit. f) gilt |
| Offen für einen echten Shop | Prüfen lassen, ob eine gemeinsame Verantwortung mit dem Browser-Hersteller besteht (Art. 26) |

## Grenzen

- **Firefox:** keine Spracherkennung, deshalb kein Knopf. Tippen geht immer.
- **Ohne Internet** funktioniert der Server-Modus nicht. Dann erscheint eine Meldung.
- **Erkennungsfehler** bei Produktnamen und Fachwörtern (z. B. „Hyaluron“), deshalb erst ins Textfeld.
- Die **Qualität** hängt von Mikrofon und Umgebung ab.
- **Kein Einfluss** darauf, was der Browser-Hersteller mit der Aufnahme macht.
- Die Erkennung auf dem Gerät nutzen wir nur, wenn das Modell **schon installiert** ist. Ein Download
  wird nicht angestoßen.
- Die Schnittstelle ist noch nicht überall gleich umgesetzt. Nach neuen Browser-Versionen erneut testen.
- **Keine Sprachausgabe:** Antworten werden nicht vorgelesen.

## Tests

Die Vorschau in Claude Code hat **kein Mikrofon**. Deshalb gab es zwei Testarten:

1. **Vorgespielte Sprache (15.12.2026):** Im Vorschau-Browser wurde die Erkennung nur für den Test
   ersetzt, damit sie eine Frage „hört“. Geprüft wurden: Hinweis, „Lieber tippen“, Text im Feld ohne
   Senden, kein zweiter Hinweis, Meldungen bei „nichts gehört“ und „Mikrofon verweigert“, Stopp-Zustand,
   Escape, Grenze bei 500 Zeichen, Handy-Breite 375 px, keine Fehler in der Konsole, kein neuer Eintrag
   im Browser-Speicher. Alles in Ordnung.
2. **Echtes Mikrofon:** im eigenen Chrome oder Edge. Ergebnisse stehen in `sprachfunktion-plan.md`,
   Abschnitt 11.

## Fragen zum Üben (für die Präsentation)

1. Warum schicken wir das Audio nicht einfach an Claude?
2. Warum muss die CSP-Zeile für die Spracheingabe nicht geändert werden?
3. Warum landet der erkannte Text erst im Textfeld?
4. Wohin geht die Aufnahme in Chrome, und wann bleibt sie auf dem Gerät?
5. Warum ist hier eine Einwilligung die Rechtsgrundlage und nicht das berechtigte Interesse?
6. Was passiert in Firefox?
