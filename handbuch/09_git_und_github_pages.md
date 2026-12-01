# 9. Sichern und veröffentlichen: Git, GitHub, GitHub Pages

[← Bilder im Shop](08_bilder.md) · [Übersicht](README.md) · [Weiter: Spickzettel und Präsentation →](10_spickzettel_und_praesentation.md)

## Drei Begriffe

| Begriff | Was ist das? |
|---|---|
| **Git** | Programm auf dem eigenen Rechner. Speichert „Schnappschüsse“ (Commits) des Projekts. Geht etwas kaputt, kann man zurück. |
| **GitHub** | Website, auf der eine Kopie des Projekts liegt (Repository `alma-pure-shop`, öffentlich). |
| **GitHub Pages** | Dienst von GitHub, der den Ordner `website/` als echte Website ins Internet stellt. |

Online: https://arianeku.github.io/alma-pure-shop/

## Was Git **nicht** sichert: `.gitignore`

```
.env                              ← Passwörter und API-Schlüssel, nie auf GitHub!
.env.*
!.env.example                     ← Ausnahme: Beispieldatei ohne echte Werte
Claude outputs/                   ← Arbeitskopien
bilder-original/                  ← große Originalbilder und Lizenz-PDFs
.claude/settings.local.json       ← lokale Einstellungen von Claude Code
Thumbs.db, desktop.ini, .DS_Store ← Systemdateien von Windows und macOS
```

## Jedes Mal: Stand sichern

**Vorher prüfen:** keine Passwörter, API-Schlüssel, Tokens und keine echten persönlichen Daten
(Namen, E-Mail-Adressen, Telefonnummern, Adressen) in den Dateien.

Im Projektordner:

```powershell
cd C:\Users\arian\Projekte\alma_pure_shop
```

Nachsehen, was sich geändert hat:

```powershell
git status
```

Alle Änderungen vormerken:

```powershell
git add -A
```

Schnappschuss mit kurzer, verständlicher Beschreibung speichern:

```powershell
git commit -m "Bilder: WebP, Bildliste, Bildnachweis und KI-Kennzeichnung"
```

Auf GitHub hochladen:

```powershell
git push
```

Bisherige Schnappschüsse anzeigen:

```powershell
git log --oneline
```

**Gute Commit-Nachrichten** sagen in einem Satz, *was* sich geändert hat, z. B.
„Warenkorb: Menge 1 bis 10“ oder „Produktseite: Bild bleibt beim Scrollen links stehen“.

**Regel mit Claude:** Commit und Push macht Claude nur, wenn man ausdrücklich darum bittet.

## Wie die Website automatisch online kommt

In `.github/workflows/pages.yml` steht eine Anleitung für GitHub („Workflow“). Sie läuft **jedes Mal,
wenn ein neuer Stand auf den Zweig `main` hochgeladen wird**:

1. Projekt holen
2. GitHub Pages vorbereiten
3. **nur den Ordner `website/` einpacken**
4. veröffentlichen

Deshalb ist alles außerhalb von `website/` (Handbuch, Bildliste, CLAUDE.md, Konzept) **nicht** auf der
Website zu sehen. Es liegt aber im öffentlichen Repository auf GitHub.

Einstellung auf GitHub (einmalig, schon erledigt): Repository → **Settings → Pages** →
bei „Source“ **GitHub Actions** wählen.

## Prüfen, ob die Veröffentlichung geklappt hat

Auf GitHub im Repository den Reiter **Actions** öffnen. Der oberste Lauf „Website veröffentlichen“
sollte einen grünen Haken haben (dauert etwa 20 Sekunden bis 1 Minute).

Oder in PowerShell mit der GitHub-CLI:

```powershell
gh run list --limit 3
```

Dann die Website öffnen und mit **Strg + F5** neu laden (ohne Zwischenspeicher des Browsers).

Man kann die Veröffentlichung im Reiter **Actions** auch von Hand starten („Run workflow“).

[← Bilder im Shop](08_bilder.md) · [Übersicht](README.md) · [Weiter: Spickzettel und Präsentation →](10_spickzettel_und_praesentation.md)
