# 1. Idee, Konzept und Regeln

[← Übersicht](README.md) · [Weiter: Aufbau und Dateien →](02_aufbau_und_dateien.md)

## Die Idee

**Alma Pure** ist ein fiktiver Onlineshop für Pflege („Clean Beauty“).

- **Name:** *Alma* (nährend, Seele) + *Pure* (rein). Der Name ist erfunden.
- **Zielgruppe:** Frauen ab 40, die bewusst einkaufen und auf Inhaltsstoffe achten.
- **Ton:** ruhig, respektvoll, erwachsen, Ansprache mit „du“ (klein geschrieben; bis 08.12.2026
  mit „Sie“). Keine Angstmache vor dem Älterwerden.
- **Versprechen:** kurze, verständliche Inhaltsstofflisten; ohne Mikroplastik, Parabene und
  synthetische Duftstoffe; vegan; recycelbare Verpackung.

Das ausführliche Konzept steht in `Konzept_Alma_Pure_1.md` im Projektordner.

## Das Sortiment (Testdaten)

| Nr. | Produkt | Kategorie | Größe | Preis |
|---|---|---|---|---|
| 1 | Sanftes Reinigungsöl | Gesicht | 100 ml | 29,90 € |
| 2 | Tagescreme „Morgenlicht“ | Gesicht | 50 ml | 44,90 € |
| 3 | Nachtcreme „Ruhe“ | Gesicht | 50 ml | 48,90 € |
| 4 | Serum „Feuchtigkeitsquelle“ | Gesicht | 30 ml | 42,90 € |
| 5 | Augenpflege „Klarblick“ | Augen | 15 ml | 29,90 € |
| 6 | Körperöl „Sanft“ | Körper | 100 ml | 32,90 € |
| 7 | Set „Basis-Routine“ (Nr. 1 + 2 + 3) | Sets | – | 99,99 € statt 123,70 € |

## Die Seiten

| Seite | Datei | Zweck |
|---|---|---|
| Startseite | `index.html` | Marke vorstellen, Bestseller zeigen |
| Produktübersicht | `produkte.html` | alle Produkte, Filter nach Kategorie |
| Produktseite | `produkt.html` | Details, Inhaltsstoffe, Warenkorb-Button |
| Warenkorb | `warenkorb.html` | Menge ändern, Summe, weiter zur Kasse |
| Kasse | `kasse.html` | Kundenangaben, Zahlungsart, Demo-Bestellung |
| Kontakt | `kontakt.html` | Kontaktformular (Demo, nichts wird verschickt) |
| Häufige Fragen | `fragen.html` | Fragen und Antworten zum Aufklappen (Produkte, Versand, Demo) |
| Unsere Philosophie | `philosophie.html` | Grundsätze und „Ohne-Liste“ |
| Impressum, Datenschutz | `impressum.html`, `datenschutz.html` | Platzhalter |
| Bildnachweis | `bildnachweis.html` | Herkunft und Lizenz aller Bilder |
| Seite nicht gefunden | `404.html` | Fehlerseite bei falscher Adresse, Wege zurück in den Shop |

**Weg durch den Shop:** Startseite → Produktübersicht → Produktseite → Warenkorb → Demo-Bestellung

## Die Spielregeln: CLAUDE.md

Claude Code liest beim Start jeder Sitzung automatisch die Datei `CLAUDE.md` im Projektordner.
Dort stehen die Regeln für das Projekt. So muss man sie nicht jedes Mal neu erklären.

Die wichtigsten Regeln:

- **Technik:** nur HTML, CSS und JavaScript, kein Framework, kein Build-Tool.
- **Arbeitsweise:** in kleinen Schritten; vor dem Code erklären, was passiert, danach, was er macht.
- **Gestaltung:** Farben, Schriften, viel Weißraum (siehe [Kapitel 3](03_startseite_und_gestaltung.md)).
- **Barrierefreiheit:** guter Kontrast, Alt-Texte, Schrift mindestens 16 px.
- **Keine Geheimnisse im Code:** Passwörter und API-Schlüssel nur in einer `.env`-Datei,
  die in `.gitignore` steht.
- **Nur erfundene Daten.** Sichtbarer Hinweis „Demo-Shop“.
- **Keine Heilversprechen** (siehe [Kapitel 7](07_rechtliches_und_texte.md)).
- **Bilder:** Regeln nach dem Handout von Tag 46 (siehe [Kapitel 8](08_bilder.md)).
- **Git:** Commit und Push nur auf ausdrückliche Bitte, vorher Prüfung auf Geheimnisse.

**Merke:** Eine gute `CLAUDE.md` spart Zeit und sorgt dafür, dass die KI immer nach denselben
Regeln arbeitet. Wenn eine neue Regel dazukommt (z. B. für Bilder), wird sie dort ergänzt.

## Der Umsetzungsplan

1. Projektordner und Git anlegen
2. Startseite: Kopfzeile und großer Einstiegsbereich („Hero“)
3. Produktdaten in `js/produkte.js`
4. Bestseller und Produktübersicht aus den Daten erzeugen
5. Produktseite
6. Warenkorb
7. Philosophie-Seite, Impressum und Datenschutz
8. Feinschliff: Handy-Ansicht, Barrierefreiheit, Tests
9. Veröffentlichen und Bilder optimieren

[← Übersicht](README.md) · [Weiter: Aufbau und Dateien →](02_aufbau_und_dateien.md)
