# 20. Sicherheitsregeln für Claude Code

[← A/B-Test](19_ab_test.md) · [Übersicht](README.md) · [Anrede „du“ →](21_anrede_du.md)

## Die Idee

In `CLAUDE.md` steht, was Claude tun soll, zum Beispiel: „Commit und Push nur, wenn ich ausdrücklich
darum bitte.“ Das ist eine **Bitte**. Claude hält sich daran, aber technisch verhindert nichts einen
Fehler.

Die Datei `.claude/settings.json` ist dagegen eine **technische Sperre**. Claude Code prüft jede
Aktion gegen diese Regeln, **bevor** sie ausgeführt wird. Zusammen ergeben beide Dateien zwei
Sicherheitsnetze: Regeln zum Verstehen (CLAUDE.md) und Regeln, die greifen, auch wenn etwas schiefgeht
(settings.json).

## Wo Claude nachschaut, was es darf

| Datei | Was sie macht | Kommt auf GitHub? |
|---|---|---|
| `CLAUDE.md` | Arbeitsregeln in Worten, Claude liest sie bei jedem Start | ja |
| `.claude/settings.json` | Gemeinsame technische Regeln für dieses Projekt | ja (enthält keine Geheimnisse) |
| `.claude/settings.local.json` | Private Erlaubnisse, entstehen durch „Immer erlauben“ | **nein** (steht in `.gitignore`) |
| `C:\Users\<Name>\.claude\settings.json` | Eigene Regeln für **alle** Projekte | – (gibt es bei uns nicht) |
| `…\.claude\policy-limits.json` | Vorgaben der Organisation (z. B. keine Computer-Steuerung) | – |

Außerdem gibt es in der App den **Modus** neben dem Eingabefeld (z. B. „immer fragen“ oder
„Bearbeitungen automatisch annehmen“). Er bestimmt, was ohne Rückfrage passiert, wenn keine Regel passt.

## Die drei Arten von Regeln

| Art | Bedeutung | Bei uns |
|---|---|---|
| **deny** | verboten, auch wenn man es erlaubt | `.env` lesen oder ändern, `sicherung/` ändern, `git push --force`, `git reset --hard` |
| **ask** | Claude muss jedes Mal fragen | `git commit`, `git push`, `git merge` |
| **allow** | ohne Rückfrage erlaubt | `git status`, `git diff`, `git log` (schauen nur, ändern nichts) |

**Reihenfolge:** deny schlägt ask, ask schlägt allow. Ein Verbot lässt sich also nicht aus Versehen
durch eine Erlaubnis aushebeln.

Jede Regel gibt es doppelt, als `Bash(…)` und als `PowerShell(…)`, weil Claude Code unter Windows
beide Befehlsfenster nutzen kann.

**Warum gerade diese Regeln?**

- `.env`: Hier stehen Geheimnisse. Sie dürfen nie in einer Antwort oder auf GitHub landen.
- `sicherung/`: Der ursprüngliche Entwurf soll unverändert bleiben.
- `git push --force` überschreibt den Stand auf GitHub, `git reset --hard` löscht ungesicherte
  Arbeit. Beides lässt sich kaum rückgängig machen.
- Commit, Push und Merge: Sie verändern die Sicherung oder die Live-Seite. Darum entscheide ich
  jedes Mal selbst.

## Die Gegenprobe (08.12.2026)

Eine Regel ist erst dann etwas wert, wenn man sie getestet hat. Claude hat absichtlich versucht,
Verbotenes zu tun:

| Test | Erwartet | Ergebnis |
|---|---|---|
| `.env` lesen | gesperrt | gesperrt („denied by your permission settings“) |
| Datei in `sicherung/` ändern | gesperrt | gesperrt, Datei unverändert |
| `git push --force --dry-run` | gesperrt | gesperrt („has been denied“) |
| `git status` | ohne Rückfrage | lief sofort |

`--dry-run` heißt „nur so tun als ob“. So wäre selbst bei einer fehlerhaften Regel nichts passiert.
Die Regeln wirkten sofort, ein Neustart war nicht nötig.

## Tipp: „Einmal erlauben“ statt „Immer erlauben“

Bei „Immer erlauben“ speichert Claude Code den **genauen** Befehl in `settings.local.json`. Ein langer
Prüfbefehl kommt aber nie wieder genauso vor, die Datei füllt sich nur mit Ballast. „Immer erlauben“
lohnt sich nur für kurze Befehle, die oft wiederkommen.

## Grenzen (ehrlich gesagt)

- Die Sperre für `.env` wirkt zuverlässig auf das Lesen von Dateien. Ein selbst gebauter Befehl
  könnte sie in Einzelfällen umgehen. Darum bleibt die Regel in `CLAUDE.md` zusätzlich wichtig.
- Die Regeln schützen vor Fehlern von Claude, nicht vor eigenen Fehlern: Wer selbst im Terminal
  `git push --force` tippt, wird nicht aufgehalten.
- Wichtiger als jede Sperre: Geheimnisse gar nicht erst ins Projekt holen, sondern in `.env`
  (steht in `.gitignore`).

## Fragen zum Üben

1. Warum ist ein `deny` stärker als ein `allow`?
2. Warum kommt `settings.json` auf GitHub, `settings.local.json` aber nicht?
3. Was ist der Unterschied zwischen einer Regel in `CLAUDE.md` und einer Regel in `settings.json`?
4. Warum wurde der Force-Push mit `--dry-run` getestet?

[← A/B-Test](19_ab_test.md) · [Übersicht](README.md) · [Anrede „du“ →](21_anrede_du.md)
