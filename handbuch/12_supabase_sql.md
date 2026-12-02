# 12. Die Datenbank in Supabase (Tag 48)

[← Das Datenmodell](11_datenmodell.md) · [Übersicht](README.md) · [Website anbinden →](13_datenbank_anbindung.md)

## Die Idee

In Kapitel 11 ist der **Bauplan** entstanden ([`datenmodell.md`](../datenmodell.md)).
Jetzt wird daraus eine echte Datenbank in **Supabase**. Dafür gibt es zwei Dateien im Ordner
`supabase/`, geschrieben in **SQL** (der Sprache für Datenbanken):

| Datei | Was sie macht |
|---|---|
| [`supabase/schema.sql`](../supabase/schema.sql) | baut die Tabellen, Schlüssel, Prüfregeln, Rechte und den Registrierungs-Trigger |
| [`supabase/seed.sql`](../supabase/seed.sql) | füllt die 7 Produkte mit allen Texten der Produktseite, Set-Inhalt und Inhaltsstoffen |

Wie die Website die Daten aus der Datenbank holt, steht in [Kapitel 13](13_datenbank_anbindung.md).

## So ist es entstanden

1. **Auftrag an Claude Code:** SQL aus `datenmodell.md` schreiben, mit festen Vorgaben für die Rechte,
   einem Trigger beim Registrieren, RLS auf allen Tabellen und SQL, das mehrfach laufen darf.
2. **Erst der Plan:** Claude hat zuerst einen Plan gezeigt. Er enthielt Änderungen am Datenmodell,
   und die müssen laut CLAUDE.md vorher abgestimmt werden. Erst nach meiner Zustimmung ging es los.
3. **Reihenfolge:** zuerst `datenmodell.md` angepasst, dann die zwei SQL-Dateien geschrieben, dann
   die Übersichtsseite `dokumentation/datenmodell.html` nachgezogen.
4. **Prüfung:** Ein kleines Prüfskript hat `seed.sql` mit `produkte.js` verglichen
   (7 Produkte, 28 Inhaltsstoffe, 0 Fehler). Das Diagramm wurde im Browser angesehen.

## Was sich am Datenmodell geändert hat

| Änderung | Warum |
|---|---|
| `kunden` heißt jetzt **`profiles`** | So heißt die Profil-Tabelle bei Supabase üblicherweise. Ein Profil gehört zu genau einem Login-Konto. |
| neue Spalte **`rolle`** (`kunde` oder `admin`) | Wer Admin ist, steht nur hier. Vergeben wird die Rolle nur im SQL Editor. |
| Name und Adresse dürfen **leer** sein | Das Profil entsteht schon beim Registrieren, da gibt es noch keine Adresse. Pflicht sind die Angaben erst in der Bestellung (`liefer_…`). |
| neue Tabelle **`produkt_inhaltsstoffe`** | Die Produktseite zeigt Inhaltsstoffe. Eine Zeile pro Stoff, `position` legt die Reihenfolge fest. |

**Warum eine eigene Tabelle für die Inhaltsstoffe?** Eine Liste in einer Zelle würde gegen die
1. Normalform verstoßen (Kapitel 11). Eine Stammliste aller Stoffe wäre zu viel: Derselbe Stoff hat je
Produkt eine eigene Erklärung, zum Beispiel Sonnenblumenöl bei Produkt 1 und 6.

## Die drei Schutzschichten

Der öffentliche Schlüssel von Supabase steht später sichtbar im Code der Website. Jeder könnte damit
Anfragen an die Datenbank schicken. Schützen kann deshalb nur die **Datenbank selbst**:

| Schicht | Frage | In `schema.sql` |
|---|---|---|
| 1. Rechte (`grant`) | Darf diese Gruppe die Tabelle überhaupt lesen oder ändern? | Teil 5 |
| 2. RLS (Row Level Security, Zeilen-Schutz) | Ist RLS an, sieht niemand eine Zeile ohne passende Regel. | Teil 4 |
| 3. Regeln (Policies) | **Welche** Zeilen darf jemand sehen oder ändern? | Teil 6 |

**Die Gruppen in Supabase:**
- `anon` = Besucher ohne Login
- `authenticated` = alle Angemeldeten, Kunden **und** Admin. Den Unterschied macht `profiles.rolle`.

**Erst alles wegnehmen, dann gezielt geben:** Supabase gibt neuen Tabellen von sich aus viele Rechte.
Darum nimmt `revoke all` zuerst alles weg, danach gibt `grant` nur das Nötige frei.

## Wer darf was?

| Tabelle | Besucher | Angemeldet (Kunde) | Admin |
|---|---|---|---|
| `produkte` | aktive lesen | aktive lesen | alle lesen, anlegen, ändern |
| `set_inhalte`, `produkt_inhaltsstoffe` | lesen (nur zu aktiven Produkten) | ebenso | alles |
| `profiles` | – | eigenes lesen, nur Name und Adresse ändern | alle lesen |
| `bestellungen`, `bestellpositionen` | – | eigene lesen | alle lesen |

**Warum kann sich niemand selbst zum Admin machen?** Kunden dürfen ihr Profil ändern, aber nur
bestimmte **Spalten**:

```sql
grant update (vorname, nachname, strasse, hausnummer, plz, ort)
  on table public.profiles to authenticated;
```

`rolle` steht nicht in der Liste. Versucht jemand, sie zu ändern, lehnt die Datenbank ab.
Die Regel `profil_eigenes_aendern` sorgt zusätzlich dafür, dass man nur die **eigene** Zeile trifft.

**Woran erkennt die Datenbank den Admin?** An der Hilfsfunktion `ist_admin()`. Sie schaut in
`profiles.rolle` nach, ob dort für die angemeldete Person `admin` steht.

**Bestellen** ist noch nicht freigegeben. Das kommt später über eine eigene Datenbank-Funktion.
Sie nimmt die Preise aus `produkte` und nicht aus dem Browser, damit niemand seinen Preis selbst festlegt.

## Der Trigger beim Registrieren

Ein **Trigger** ist ein Auslöser: „Wenn X passiert, mach automatisch Y.“
Hier: Wenn sich jemand registriert (neue Zeile in `auth.users`), legt die Funktion
`neues_profil_anlegen()` eine Zeile in `profiles` an.

- Vor- und Nachname kommen aus den Registrierungsangaben (`vorname`, `nachname`).
- Fehlt ein Name oder besteht er nur aus Leerzeichen, bleibt das Feld **leer**.
- Zu lange Namen werden auf 100 Zeichen **gekürzt**, nicht abgelehnt.
- Es gibt bewusst keine Prüfung, die einen Fehler auslöst, damit **keine Registrierung am Trigger scheitert**.
- Die Rolle ist immer zuerst `kunde`.

**Achtung für später:** Ein Name kann beliebige Zeichen enthalten, auch HTML-Code. Zeigt die Website
ihn mit `innerHTML` an, könnte fremder Code im Browser laufen (zum Beispiel beim Admin). Namen aus der
Datenbank deshalb immer mit `textContent` anzeigen.

## Mehrfach ausführbar

Das SQL darf beliebig oft laufen, ohne Fehler und ohne doppelte Daten:

| Baustein | Bedeutung |
|---|---|
| `create table if not exists` | Tabelle nur anlegen, wenn es sie noch nicht gibt |
| `create or replace function` | Funktion anlegen oder ersetzen |
| `drop policy if exists` + `create policy` | Regel löschen (falls vorhanden) und neu anlegen |
| `insert … on conflict … do nothing` | Zeile gibt es schon? Dann nichts tun, also weder doppelt anlegen noch überschreiben |

**Achtung:** `if not exists` ändert eine **vorhandene** Tabelle nicht. Kommt später eine neue Spalte
dazu, braucht es eine eigene Zeile mit `alter table`.

**Der Seed überschreibt nichts:** Ändert der Admin in Supabase einen Preis, bleibt die Änderung auch
nach einem neuen Lauf von `seed.sql` erhalten. Ab dem ersten Lauf ist die Datenbank die maßgebliche
Stelle für Produkte.

**Rechte und Regeln nur in `schema.sql` ändern:** Ein neuer Lauf setzt alle Rechte auf den Stand der
Datei zurück. Regeln, die jemand von Hand im Dashboard angelegt hat, bleiben dagegen bestehen. Deshalb
zeigt `schema.sql` am Ende eine **Kontroll-Liste aller Regeln**: Erwartet sind 15 Zeilen mit
`herkunft = ok`. Steht irgendwo „PRÜFEN“, stammt die Regel nicht aus der Datei.

## So führe ich das SQL in Supabase aus

1. In Supabase links den **SQL Editor** öffnen.
2. Den Inhalt von `schema.sql` einfügen und auf **Run** klicken. Unten erscheint die Kontroll-Liste
   der Regeln (15 Zeilen, alle `ok`). Fragt Supabase wegen „destructive operation“ nach, auf
   **Run this query** klicken: Gelöscht werden nur die eigenen Regeln, die gleich neu entstehen.
   **Tipp:** Die automatische Übersetzung im Browser für supabase.com ausschalten, sonst kann das
   Dashboard abstürzen.
3. Danach `seed.sql` genauso ausführen. Die Kontroll-Abfrage am Ende zeigt 7 Produkte,
   3 Set-Einträge und 28 Inhaltsstoffe.
4. Zum Testen beide Dateien **ein zweites Mal** ausführen. Es darf kein Fehler kommen.
5. Unter **Authentication** ein Testkonto mit einer erfundenen `…@example.org`-Adresse anlegen.
   In `profiles` erscheint eine neue Zeile mit `rolle = kunde`.
6. **Admin werden:** die ID des Kontos unter *Authentication → Users* kopieren und im SQL Editor ausführen:
   `update public.profiles set rolle = 'admin' where id = '…';`

## Sicherheit

- In den SQL-Dateien stehen **keine** Schlüssel und Passwörter.
- Project URL und **Publishable Key** stehen in `website/js/supabase-config.js`. Das ist erlaubt, sie sind öffentlich gedacht (siehe Kapitel 13).
- Alles Geheime (Secret Key, Datenbank-Passwort) gehört höchstens in eine `.env`-Datei, die in `.gitignore` steht.
- Der **`service_role`-Schlüssel** umgeht alle Regeln. Er gehört nie in die Website und nie auf GitHub.
- Testkonten nur mit erfundenen Daten anlegen.

## Fragen zum Üben

1. Was ist der Unterschied zwischen `grant` und einer Regel (Policy)?
2. Warum sieht ein Besucher ein ausgeblendetes Produkt nicht, der Admin aber schon?
3. Warum darf der Trigger beim Namen nichts prüfen?
4. Was würde passieren, wenn `rolle` in der `grant update`-Liste stünde?
5. Warum nimmt die spätere Bestell-Funktion die Preise aus der Datenbank und nicht aus dem Browser?

[← Das Datenmodell](11_datenmodell.md) · [Übersicht](README.md) · [Website anbinden →](13_datenbank_anbindung.md)
