# 10. Spickzettel, Probleme und Präsentation

[← Sichern und veröffentlichen](09_git_und_github_pages.md) · [Übersicht](README.md) · [Weiter: Das Datenmodell →](11_datenmodell.md)

## Befehle auf einen Blick (PowerShell)

| Wofür | Befehl |
|---|---|
| In den Projektordner wechseln | `cd C:\Users\arian\Projekte\alma_pure_shop` |
| Vorschau starten | `python -m http.server 8000 --directory website` → http://localhost:8000 |
| Vorschau beenden | **Strg + C** |
| Was hat sich geändert? | `git status` |
| Änderungen vormerken | `git add -A` |
| Stand sichern | `git commit -m "Kurze Beschreibung"` |
| Auf GitHub hochladen | `git push` |
| Verlauf ansehen | `git log --oneline` |
| Veröffentlichung prüfen | `gh run list --limit 3` |
| Pillow installieren | `python -m pip install --user pillow` |

## Tastenkürzel im Browser

| Kürzel | Wofür |
|---|---|
| **F12** | Entwicklerwerkzeuge öffnen (Konsole, Netzwerk, Elemente) |
| **Strg + Umschalt + M** | Handyansicht ein/aus (in den Entwicklerwerkzeugen) |
| **Strg + F5** | neu laden ohne Zwischenspeicher |
| **Tab** | mit der Tastatur durch Links und Buttons gehen (Barrierefreiheit testen) |
| **Strg + P** | Seite als PDF speichern (Lizenz-Nachweise) |

## Typische Probleme und Lösungen

| Problem | Ursache | Lösung |
|---|---|---|
| Änderung ist im Browser nicht zu sehen | Browser zeigt noch die alte, zwischengespeicherte Datei | **Strg + F5** |
| Online ist die Änderung noch nicht da | Veröffentlichung läuft noch oder fehlgeschlagen | Reiter **Actions** auf GitHub prüfen, kurz warten |
| Bild fehlt (leerer Rahmen oder Alt-Text erscheint) | Pfad oder Dateiname falsch (Groß-/Kleinschreibung zählt online!) | Pfad in HTML/`produkte.js` mit dem Dateinamen in `website/bilder/` vergleichen |
| Seite springt beim Laden | Bild ohne `width` und `height` | beide Angaben ins `<img>` schreiben |
| Produktseite zeigt „Produkt nicht gefunden“ | Adresse ohne `?id=` oder Nummer gibt es nicht | z. B. `produkt.html?id=1` |
| Produktkarten fehlen | JavaScript-Fehler oder falsche Reihenfolge der Skripte | **F12 → Konsole** auf rote Meldungen prüfen; `produkte.js` vor `warenkorb.js` vor `app.js` |
| Warenkorb ist plötzlich leer | Browserdaten gelöscht oder anderer Browser | normal: der Warenkorb liegt nur im eigenen Browser |
| Handy-Leiste erschien am Rechner | alte `style.css` im Browser | gelöst mit `hidden` im HTML; sonst **Strg + F5** |
| `python` wird nicht gefunden | Python nicht installiert oder nicht im Pfad | Python installieren, beim Installieren „Add to PATH“ ankreuzen |
| Registrieren-Seite springt sofort zu „Mein Konto“ | Sie sind noch angemeldet | erst abmelden, dann `registrieren.html` öffnen |
| Felder rutschen neben die Überschrift einer Feldgruppe | direkt nach `legend` steht ein verstecktes Element | CSS-Regel `legend + [hidden] + * { clear: both; }` (Kapitel 15) |
| Kasse zeigt E-Mail, aber keinen Namen | Testkonto im Dashboard mit *Add user* angelegt, Profil ohne Namen | einmal mit Namen bestellen oder Konto über `registrieren.html` anlegen |
| Verwaltung zeigt „Kein Zugriff“ | Konto hat die Rolle „kunde“ | im SQL Editor `rolle = 'admin'` setzen (Kapitel 16) |
| `test_bestellung.sql` zeigt „Failed … ERROR P0001: TESTERGEBNIS“ | gewollt: der Test nimmt am Ende alles zurück | in der Meldung nach 7 × „ok“ schauen (Kapitel 17) |
| Bestellnummern haben Lücken (z. B. 1001 fehlt) | eine Nummer wird auch bei zurückgenommenen Versuchen verbraucht | harmlos, nichts tun |
| Kasse meldet „Bitte wählen Sie je Produkt eine Menge von 1 bis 10.“ | die Datenbank hat die Bestellung abgelehnt | Warenkorb prüfen; nichts wurde gespeichert |
| Statistik zählt nichts | Statistik abgelehnt, als Admin angemeldet oder alte JavaScript-Datei im Browser | „Datenschutz-Einstellungen“ → „Alle akzeptieren“, abmelden, **Strg + F5** (Kapitel 18) |
| `test_ereignisse.sql` oder `test_statistik.sql` zeigt eine rote Meldung | gewollt: der Test nimmt am Ende alles zurück | in der Meldung nach „ok“ bei jedem Punkt schauen (Kapitel 18) |
| Verwaltung schickt zur Anmeldung, obwohl angemeldet | Anmeldung gilt nur für eine Adresse in einem Browser (Datei, `localhost:8000`, GitHub Pages getrennt) | auf genau dieser Adresse anmelden |

## Begriffe

| Begriff | Bedeutung |
|---|---|
| **HTML** | Inhalt und Aufbau der Seite (Überschriften, Texte, Bilder, Links) |
| **CSS** | Aussehen (Farben, Schriften, Abstände, Handy-Ansicht) |
| **JavaScript** | Verhalten (Warenkorb, Filter, Menü-Button) |
| **Responsive** | passt sich der Bildschirmbreite an |
| **Media Query** | CSS-Regel, die nur unter einer Bedingung gilt, z. B. bis 800 px Breite |
| **localStorage** | kleiner Speicher im Browser, bleibt beim Neuladen erhalten |
| **Event Delegation** | ein Klick-Lauscher für viele Buttons, auch für später erzeugte |
| **Alt-Text** | Bildbeschreibung für Vorleseprogramme und wenn das Bild nicht lädt |
| **Lazy Loading** | `loading="lazy"`: Bild lädt erst, wenn man in seine Nähe scrollt |
| **WebP** | modernes Bildformat, kleiner als JPEG |
| **EXIF** | unsichtbare Zusatzdaten in Fotos (Kamera, Zeit, evtl. Standort) |
| **Grundpreis** | Preis pro 100 ml, Pflicht neben dem Preis |
| **Commit** | gespeicherter Schnappschuss in Git |
| **Push** | Schnappschüsse auf GitHub hochladen |
| **Repository** | das Projekt mit allen Schnappschüssen (lokal und auf GitHub) |
| **Workflow** | automatischer Ablauf auf GitHub, hier: Website veröffentlichen |
| **Datenbank** | zentraler Speicher für Daten, die alle Seiten und Besucher gemeinsam brauchen |
| **Primärschlüssel** | eindeutige Kennung jeder Zeile, z. B. die Bestellnummer |
| **Fremdschlüssel** | Verweis auf eine Zeile in einer anderen Tabelle, z. B. `kunden_id` in der Bestellung |
| **Normalisierung** | Daten so verteilen, dass jede Information nur an einer Stelle steht |
| **ER-Diagramm** | gezeichneter Bauplan der Datenbank: Kästen (Tabellen) und Linien (Beziehungen) |
| **Kaskade** | Löschen wird weitergegeben, z. B. Bestellung weg → Positionen weg |
| **RPC** | „Remote Procedure Call“: eine Funktion in der Datenbank vom Browser aus aufrufen, z. B. `rpc("bestellung_anlegen")` |
| **security definer** | Datenbank-Funktion läuft mit den Rechten ihres Besitzers, nicht mit denen des Aufrufers |
| **Gastbestellung** | Bestellung ohne Kundenkonto, `kunden_id` ist leer |
| **Einwilligung** | Zustimmung der Besucherin im Banner; ohne sie wird nichts gezählt (§ 25 TDDDG) |
| **Ereignis** | eine gezählte Handlung, z. B. `add_to_cart` = „in den Warenkorb gelegt“ |
| **Sitzungsnummer** | Zufallszahl für einen Besuch; verbindet die Ereignisse eines Besuchs, ohne zu wissen, wer es ist |
| **sessionStorage** | Speicher im Browser wie localStorage, wird aber beim Schließen des Tabs gelöscht |
| **Trichter** | Schritte vom Besuch bis zur Bestellung; jeder Schritt hat weniger Besuche als der vorige |
| **pseudonym** | ohne Namen, aber mit Zusatzwissen vielleicht zuzuordnen; schwächer als „anonym“ |
| **security invoker** | Datenbank-Funktion läuft mit den Rechten der aufrufenden Person (Gegenteil von security definer) |

## Fragen zum Üben für die Präsentation

Versuche, jede Frage in zwei, drei Sätzen frei zu beantworten. Die Antworten stehen in den
genannten Kapiteln.

1. Warum stehen die Produkte in `produkte.js` und nicht direkt im HTML? → [Kapitel 4](04_produktdaten_und_karten.md)
2. Wie weiß `produkt.html`, welches Produkt sie zeigen soll? → [Kapitel 5](05_produktseite.md)
3. Wo wird der Warenkorb gespeichert, und warum geht dabei nichts an einen Server? → [Kapitel 6](06_warenkorb.md)
4. Warum rechnet `berechneVersand` in Cent? → [Kapitel 6](06_warenkorb.md)
5. Warum hat das Startseitenbild **kein** `loading="lazy"`, die Bestseller-Karten aber schon? → [Kapitel 8](08_bilder.md)
6. Warum haben alle Bilder `width` und `height`? → [Kapitel 8](08_bilder.md)
7. Warum steht „KI-generiert“ direkt am Bild und nicht nur auf der Seite Bildnachweis? → [Kapitel 8](08_bilder.md)
8. Was ist der Unterschied zwischen Bildliste und Bildnachweis? → [Kapitel 8](08_bilder.md)
9. Warum werden Schriften und Bilder nicht von fremden Servern geladen? → [Kapitel 3](03_startseite_und_gestaltung.md)
10. Warum darf auf der Seite nicht „reduziert Falten“ stehen? → [Kapitel 7](07_rechtliches_und_texte.md)
11. Warum ist `bilder-original/` nicht auf GitHub, und wo gehören Passwörter hin? → [Kapitel 9](09_git_und_github_pages.md)
12. Was passiert nach `git push` automatisch? → [Kapitel 9](09_git_und_github_pages.md)
13. Warum braucht der Shop eine Tabelle `bestellpositionen`? → [Kapitel 11](11_datenmodell.md)
14. Warum steht der Preis in `produkte` **und** in `bestellpositionen`? → [Kapitel 11](11_datenmodell.md)
15. Was passiert, wenn ein Produkt gelöscht werden soll, das schon bestellt wurde? → [Kapitel 11](11_datenmodell.md)
16. Lies die Linie `kunden ||--o{ bestellungen` in beide Richtungen. → [Kapitel 11](11_datenmodell.md)

[← Sichern und veröffentlichen](09_git_und_github_pages.md) · [Übersicht](README.md) · [Weiter: Das Datenmodell →](11_datenmodell.md)
