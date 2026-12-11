# 14. Kundenkonto: Registrieren, Anmelden, Mein Konto (Tag 48)

[← Die Website spricht mit der Datenbank](13_datenbank_anbindung.md) · [Übersicht](README.md)

## Die Idee

Kundinnen können jetzt ein **Kundenkonto** anlegen. Den Login übernimmt **Supabase Auth**, der
Login-Dienst von Supabase. Er speichert E-Mail-Adresse und Passwort (das Passwort nur als
Hashwert, also unlesbar verschlüsselt). Wir sehen das Passwort nie.

| Seite | Was man dort tut |
|---|---|
| `registrieren.html` | Konto anlegen mit Vorname, Nachname, E-Mail-Adresse und Passwort (mindestens 8 Zeichen); seit Tag 49 auf Wunsch auch mit Adresse (freiwillig, siehe [Kapitel 15](15_adresse_kasse_lieferadresse.md)) |
| `anmelden.html` | mit E-Mail-Adresse und Passwort anmelden |
| `konto.html` („Mein Konto“) | Name und E-Mail sehen, Adresse ändern, abmelden |

Im Menü steht **„Anmelden“**, nach dem Anmelden **„Mein Konto“**.

## Was passiert beim Registrieren?

```
Formular registrieren.html
   │  E-Mail + Passwort + Registrierungsangaben (Vorname, Nachname, freiwillig die Adresse)
   ▼
Supabase Auth legt das Login-Konto an (Tabelle auth.users)
   │
   ▼  Trigger "bei_registrierung_profil_anlegen" (supabase/schema.sql, Kapitel 12)
Die Datenbank legt automatisch das Profil an (Tabelle profiles: Vorname, Nachname, Adresse)
```

Die Website schreibt beim Registrieren **nichts selbst** in die Tabelle `profiles`. Das erledigt
die Datenbank. So kann niemand beim Registrieren eine andere Rolle (z. B. „admin“) mitschicken.

## Die neuen Dateien

| Datei | Aufgabe |
|---|---|
| `js/konto.js` | auf **allen** Seiten: Menüpunkt „Anmelden“ / „Mein Konto“, Verbindung zum Login-Dienst, Fehlermeldungen auf Deutsch |
| `js/registrieren.js` | Formular prüfen, Konto anlegen |
| `js/anmelden.js` | Formular prüfen, anmelden |
| `js/kontoseite.js` | Profil laden, Adresse speichern, abmelden |
| `anmelden.html`, `registrieren.html`, `konto.html` | die drei neuen Seiten, mit derselben Kopf- und Fußzeile und derselben Sicherheitsregel (CSP) wie alle anderen |
| `css/style.css`, Abschnitt 22 | Aussehen der Konto-Seiten |

Alle anderen Seiten haben einen neuen Menüpunkt und laden `js/konto.js` vor `js/app.js`.

## Wie merkt sich der Browser, dass ich angemeldet bin?

Nach dem Anmelden bekommt der Browser vom Login-Dienst einen **Ausweis** (Token). supabase-js legt
ihn im Speicher des Browsers (`localStorage`) unter dem Namen `alma-pure-anmeldung` ab. Damit
bleibt man auch auf der nächsten Seite angemeldet. Der Ausweis läuft nach einer Weile ab und wird
automatisch verlängert. Beim **Abmelden** wird er gelöscht.

Das Menü schaut nur nach, **ob** ein Ausweis gespeichert ist. Deshalb müssen die anderen Seiten die
große Supabase-Bibliothek nicht laden. Ob der Ausweis noch gültig ist, prüft erst „Mein Konto“.
Ist er abgelaufen, geht es zurück zur Anmeldung.

## Wer darf was? (Die Regeln stehen in der Datenbank)

| Was | Erlaubt? | Wo geregelt |
|---|---|---|
| eigenes Profil lesen | ja | RLS-Regel `profil_eigenes_lesen` |
| fremde Profile lesen | nein | RLS: nur `id = auth.uid()` |
| Name und Adresse ändern | ja, nur im eigenen Profil | Recht `update (vorname, nachname, strasse, …)` + RLS |
| Rolle ändern | **nein** | Die Spalte `rolle` ist nicht freigegeben |

Auch wenn jemand den JavaScript-Code im Browser verändert: Die Datenbank lässt nur das eigene
Profil heraus. **Die Sicherheit steckt in der Datenbank, nicht im Browser.**

## Sicherheit und Datenschutz im Code

- **Namen werden nur als reiner Text angezeigt** (`textContent`). Schreibt jemand `<script>` als
  Vornamen, erscheint genau dieser Text, nicht ausgeführter Code.
- **Kein Passwort im Code** und keins im Browser-Speicher. Nur der Ausweis wird gespeichert.
- **Fehlermeldungen auf Deutsch:** Der Login-Dienst antwortet mit Codes wie `invalid_credentials`.
  In `js/konto.js` steht für jeden Code ein ruhiger deutscher Satz.
- **Button „Bitte warten …“:** Solange der Login-Dienst antwortet, ist der Button gesperrt.
  So wird das Formular nicht aus Versehen zweimal abgeschickt.
- **`konto.html` hat `noindex`:** Suchmaschinen sollen persönliche Seiten nicht aufnehmen.
- Der Hinweis „kein Passwort, das du woanders nutzt“ steht auf beiden Formularen: Es ist ein
  Übungsprojekt.

## Einstellungen in Supabase (einmalig, im Dashboard)

> Tipp: Die automatische Übersetzung des Browsers für das Supabase-Dashboard ausschalten, sonst
> stürzt es ab. Die Namen unten sind die englischen Bezeichnungen.

1. **Authentication → Sign In / Providers → Email**
   - **Confirm email**: Für den Demo-Shop **ausschalten**. Erfundene Adressen können keine
     E-Mail empfangen, und der eingebaute E-Mail-Versand von Supabase schickt ohnehin nur
     wenige E-Mails pro Stunde. Ausgeschaltet ist man nach dem Registrieren sofort angemeldet.
     Bleibt es eingeschaltet, zeigt die Seite „Fast geschafft: Bitte bestätige deine
     E-Mail-Adresse“.
   - **Minimum password length**: auf **8** stellen. Dann prüft auch Supabase selbst die
     Mindestlänge, nicht nur unser Formular.
2. **Authentication → URL Configuration** (nur wichtig, wenn „Confirm email“ an ist)
   - Unter **Redirect URLs** die Adressen eintragen, zu denen der Bestätigungslink führen darf:
     `http://localhost:8010/**` und `https://arianeku.github.io/alma-pure-shop/**`
     (Die Vorschau lief anfangs auf Port 8000, heute auf 8010, siehe Kapitel 2. Steht im
     Dashboard noch `localhost:8000`, die Adresse auf 8010 ändern.)
3. **Testkonten** nur mit erfundenen Daten anlegen, z. B. Erika Musterfrau. Angelegte Konten
   stehen unter **Authentication → Users**, das zugehörige Profil im **Table Editor** in `profiles`.
   Achtung: Ein Konto, das im Dashboard mit **Add user** angelegt wird, hat **keinen Namen** im
   Profil (es gibt ja keine Registrierungsangaben). Besser über `registrieren.html` anlegen.

## So testen Sie es selbst

1. Vorschau starten und `registrieren.html` öffnen.
2. Leer abschicken: Unter jedem Feld erscheint eine Meldung auf Deutsch.
3. Erfundene Angaben eintragen, Passwort mit mindestens 8 Zeichen, „Konto anlegen“.
4. Sie landen bei „Mein Konto“, im Menü steht jetzt „Mein Konto“.
5. Adresse eintragen (z. B. Musterweg 3a, 01099 Dresden) und speichern. In Supabase im
   Table Editor bei `profiles` nachsehen: Die Adresse steht dort.
6. Abmelden. Im Menü steht wieder „Anmelden“. „Mein Konto“ direkt aufrufen: Sie landen bei der Anmeldung.
7. Mit falschem Passwort anmelden: „E-Mail-Adresse oder Passwort stimmen nicht.“

## Fragen zum Üben

- Warum schreibt die Website beim Registrieren nicht selbst ins Profil?
- Was ist der Unterschied zwischen dem Publishable Key und dem Ausweis (Token) nach dem Anmelden?
- Warum zeigen wir Namen mit `textContent` und nicht mit `innerHTML`?
- Was passiert, wenn jemand im Browser den Code so ändert, dass er fremde Profile laden will?

[← Die Website spricht mit der Datenbank](13_datenbank_anbindung.md) · [Übersicht](README.md) · [Adresse, Kasse und Lieferadresse →](15_adresse_kasse_lieferadresse.md)
