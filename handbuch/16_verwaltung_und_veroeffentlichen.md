# 16. Verwaltung, Prüfen und Veröffentlichen (Tag 49)

[← Adresse, Kasse und Lieferadresse](15_adresse_kasse_lieferadresse.md) · [Übersicht](README.md) · [Bestellen als Gast →](17_bestellen_als_gast.md)

## Die Idee

Nur die Betreiberin des Shops (Rolle **admin**) soll eine **Verwaltung** sehen: alle Kundenkonten,
alle Produkte (auch ausgeblendete) und alle Bestellungen. Kundinnen sehen sie nicht.

Die Datenbank war darauf schon vorbereitet (Kapitel 12): die Spalte `profiles.rolle`, die Funktion
`ist_admin()` und RLS-Regeln, die einem Admin mehr zeigen als einer Kundin.

## Die neuen Dateien

| Datei | Aufgabe |
|---|---|
| `verwaltung.html` | die Seite mit drei Tabellen; gleiche Kopf- und Fußzeile und CSP wie alle Seiten, dazu `noindex` |
| `js/verwaltung.js` | prüft Anmeldung und Rolle, lädt die drei Übersichten (seit Kapitel 18 auch die Statistik) |
| `konto.html`, `js/kontoseite.js` | Kasten „Verwaltung“ mit Link, nur für Admins sichtbar |
| `css/style.css` | Tabellen; auf dem Handy lässt sich die Tabelle in ihrem Kasten seitlich verschieben |

Die Verwaltung **zeigt nur an**, ändern kann man dort noch nichts.

> **Was später dazukam** (Stand 11.12.2026): Die Verwaltung hat heute mehr Karten.
>
> | Karte | Kapitel |
> |---|---|
> | Statistik (Kennzahlen, Trichter, Zahlen je Produkt) | [18](18_statistik.md) |
> | A/B-Test (Zuteilung, Kennzahlen je Fassung, Ergebnis) | [19](19_ab_test.md) |
> | Chat-Assistent: Kosten und Nutzung (Budget 5 $ im Monat, nur Summen) | [23](23_chatbot_schaerfen.md) |
> | Kontaktanfragen mit Knopf „Antwort vorschlagen“ (KI-Entwurf) | [23](23_chatbot_schaerfen.md) |
>
> **Eine Ausnahme vom „nur anzeigen“:** Bei einer Kontaktanfrage kann der Admin den Status
> zwischen „neu“ und „erledigt“ umschalten. Der Knopf „Antwort senden“ ist vorbereitet, aber nicht
> eingerichtet; es wird nichts verschickt (Bonus 3 in Kapitel 23).

## Wer sieht was?

```
verwaltung.html öffnen
   │
   ├─ nicht angemeldet ─────────────→ weiter zur Anmeldung
   │
   ├─ angemeldet, ist_admin() = nein → "Kein Zugriff"
   │
   └─ angemeldet, ist_admin() = ja ──→ Kundenkonten, Produkte, Bestellungen
                                       (heute auch Statistik, A/B-Test, Chat, Kontaktanfragen)
```

**Wichtig:** Diese Prüfung im Browser sorgt nur für die richtige **Anzeige**. Der echte Schutz ist
die **Datenbank** (RLS). Macht jemand im Browser den versteckten Bereich sichtbar oder fragt die
Datenbank direkt ab, bekommt er als Kundin trotzdem keine fremden Profile. Die Datenbank gibt sie
nur heraus, wenn in `profiles.rolle` „admin“ steht.

## Admin-Rolle vergeben

Die Rolle wird **nur im SQL Editor** von Supabase vergeben, nie über die Website:

```sql
update public.profiles set rolle = 'admin'
where id = (select id from auth.users where email = 'erika@example.org');
```

Danach mit zwei Testkonten prüfen:

| Konto | „Mein Konto“ | `verwaltung.html` |
|---|---|---|
| Admin | Kasten „Verwaltung“ sichtbar | drei Tabellen mit allen Daten |
| Kundin | kein Kasten | „Kein Zugriff“ |
| nicht angemeldet | – | Weiterleitung zur Anmeldung |

## Vor dem Veröffentlichen: alles prüfen

Bevor etwas auf GitHub landet, wurden **alle** Dateien im Repository und die ganze Git-Geschichte
durchsucht. Auch eine Datei, die früher einmal committet und dann gelöscht wurde, wäre auf GitHub
noch sichtbar.

| Prüfpunkt | Erwartung |
|---|---|
| Secret Key (`sb_secret_…`), `service_role`, Tokens, Passwörter | nirgends, auch nicht in alten Commits |
| Publishable Key und Project URL | nur in `js/supabase-config.js` (erlaubt) |
| `.env`, `bilder-original/` | in `.gitignore`, werden nicht hochgeladen |
| E-Mail-Adressen, Telefonnummern, Adressen | nur erfundene (`example.org`, Musterstraße) |
| CSP | auf allen Seiten gleich |
| Skripte im HTML, `onclick` | keine |
| Dateien von fremden Servern | keine (Links zu Lizenzen sind erlaubt, es wird nichts geladen) |
| Demo-Hinweis, Fußzeile, Skript-Reihenfolge | auf allen Seiten |
| Bilder | Alt-Text, Breite und Höhe |
| interne Links | jede verlinkte Datei existiert |

## Veröffentlichen

```powershell
git push
```

`git push` lädt die Commits zu GitHub hoch. Eine **GitHub Action** („Website veröffentlichen“) baut
die Website danach in etwa 20 Sekunden neu. Ob sie fertig ist, steht auf GitHub unter **Actions**.

In Supabase unter **Authentication → URL Configuration** die Online-Adresse eintragen
(Kapitel 14), damit Bestätigungslinks auf die richtige Seite führen.

## Online testen

1. Produkte und Preise erscheinen: Die Datenbank antwortet auch online.
2. Entwicklerwerkzeuge (**F12**) → Konsole: keine roten Fehler, also auch keine Probleme mit der CSP.
3. `verwaltung.html` ohne Anmeldung: Weiterleitung zur Anmeldung.
4. **Test als Besucher** (nur lesen): Fragt man die Datenbank ohne Login ab, werden Profile und
   Bestellungen **verweigert** (Fehler `42501` = keine Berechtigung), ausgeblendete Produkte gibt
   es **0**, sichtbare Produkte **7**.
5. Mit dem Admin-Konto und dem Kundenkonto online anmelden und vergleichen.

Ein Schreibtest auf der Live-Seite („Kann ein Besucher einen Preis ändern?“) wurde bewusst **nicht**
gemacht: Wäre etwas falsch eingestellt, hätte er echte Daten verändert. Solche Tests besser im
SQL Editor oder in einem eigenen Testprojekt.

## Fragen zum Üben

- Warum ist die Verwaltung sicher, auch wenn jemand im Browser den versteckten Bereich sichtbar macht?
- Warum wird die Admin-Rolle nur im SQL Editor vergeben?
- Warum durchsucht man vor dem Veröffentlichen auch die alten Commits?
- Was bedeutet der Fehler `42501`, und warum ist er beim Besucher-Test ein gutes Zeichen?

[← Adresse, Kasse und Lieferadresse](15_adresse_kasse_lieferadresse.md) · [Übersicht](README.md) · [Bestellen als Gast →](17_bestellen_als_gast.md)
