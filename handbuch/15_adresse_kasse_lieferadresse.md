# 15. Adresse, Kasse und Lieferadresse (Tag 49)

[← Kundenkonto](14_kundenkonto.md) · [Übersicht](README.md)

## Die Idee

Bisher hat die Kasse nichts vom Kundenkonto gewusst: Auch angemeldet musste man alles neu eintippen.
Jetzt arbeiten Registrierung, Kundenkonto und Kasse zusammen:

| Wo | Was ist neu? |
|---|---|
| Registrierung | Adresse **freiwillig** angeben, mit Hinweis „Spätestens bei deiner ersten Bestellung benötigen wir deine Adresse.“ |
| Kasse, angemeldet | Name, E-Mail und Adresse werden **automatisch eingetragen** |
| Kasse, nach der Bestellung | Name und Rechnungsadresse werden **im Konto gespeichert**, beim nächsten Mal ist alles ausgefüllt |
| Kasse, als Gast | alle Felder leer, es wird **nichts** gespeichert |
| Kasse, Lieferadresse | Checkbox „Lieferadresse entspricht der Rechnungsadresse“; ohne Haken erscheint eine **abweichende Lieferadresse** |

Die Bestellung selbst wurde zu diesem Zeitpunkt noch **nicht** gespeichert. Das kam später in
[Kapitel 17](17_bestellen_als_gast.md).

## Zuerst das Datenmodell

Nach der Regel in `CLAUDE.md` wurde die Änderung **zuerst** in `datenmodell.md` eingetragen und
abgestimmt, erst danach umgesetzt. Neue Spalten waren nicht nötig: Die Tabelle `profiles` hatte
Straße, Hausnummer, PLZ und Ort schon. Neu sind nur Regeln:

- Der Trigger beim Registrieren übernimmt jetzt auch die freiwillige Adresse.
- Die Kasse speichert bei Angemeldeten Name und Rechnungsadresse im Profil.
- Die abweichende Lieferadresse kommt **nicht** ins Profil, und von Gästen wird nichts gespeichert
  (Datenminimierung: nur speichern, was wirklich gebraucht wird).
- Offen blieb Frage 7 in `datenmodell.md`: Soll eine Bestellung auch die Rechnungsadresse
  festhalten? Geklärt in [Kapitel 17](17_bestellen_als_gast.md): ja, als Kopie beim Kauf.

## Schritt A: Freiwillige Adresse bei der Registrierung

- `registrieren.html`: neuer Block „Deine Adresse (freiwillig)“ mit Straße, Hausnummer, PLZ, Ort und
  Land (nur „Deutschland“). Die Felder haben **kein** `required`.
- `js/registrieren.js`: Leere Adressfelder sind in Ordnung. Geprüft wird nur, was ausgefüllt ist
  (z. B. PLZ genau 5 Ziffern). Die Adresse geht wie der Name in den Registrierungsangaben mit.
- `supabase/schema.sql`: Der Trigger trägt die Adresse ins Profil ein. Eine ungültige PLZ übernimmt
  er **nicht** (sie bleibt leer). Sonst würde die Prüfregel der Tabelle die ganze Registrierung
  abbrechen. Danach muss `schema.sql` einmal im **SQL Editor** von Supabase laufen.

Warum Straße und Hausnummer getrennt? So stehen sie auch in der Datenbank und auf „Mein Konto“.
Ein gemeinsames Feld müsste man beim Speichern auseinandernehmen, das geht leicht schief
(z. B. „Am Hang 3a“).

## Schritt B: Die Kasse kennt das Kundenkonto

`js/kasse.js` fragt beim Öffnen der Kasse den Login-Dienst: Gibt es eine Anmeldung?

```
nicht angemeldet → "Du bestellst als Gast", alle Felder leer
angemeldet       → Profil laden (nur das eigene, dafür sorgt RLS)
                    → Vorname, Nachname, Adresse aus profiles
                    → E-Mail vom Login-Dienst
                    → nur LEERE Felder füllen (Getipptes wird nicht überschrieben)
                    → Adresse unvollständig? Hinweis über den Adressfeldern
```

Die Adressfelder sind in der Kasse immer **Pflicht**. Fehlt etwas, erscheint eine freundliche
Meldung, z. B. „Bitte gib deine Straße ein. Ohne Adresse können wir deine Bestellung nicht
abschließen.“

**Nach dem Abschicken** speichert die Kasse bei Angemeldeten Vorname, Nachname und Rechnungsadresse
im Profil (dieselben Spalten, die man auch unter „Mein Konto“ ändern darf). Die Bestätigung sagt
dann: „Dein Name und deine Adresse sind in deinem Kundenkonto gespeichert.“

Wichtig in `kasse.html`: `js/konto.js` wird jetzt **vor** `js/kasse.js` geladen, weil die Kasse die
Verbindung zum Login-Dienst braucht.

## Schritt C: Abweichende Lieferadresse

So blendet die Checkbox den Bereich ein und aus (`js/kasse.js`, Abschnitt 3b):

```js
function aktualisiereLieferbereich() {
  const sichtbar = !lieferungGleich.checked;   // kein Haken = abweichende Adresse gewünscht
  lieferBereich.hidden = !sichtbar;             // Bereich zeigen oder verstecken
  LIEFER_FELDER.forEach(function (id) {
    const feld = document.getElementById(id);
    feld.required = sichtbar;                   // Pflicht nur, wenn sichtbar
    if (!sichtbar) entferneFehler(feld);        // versteckte Felder zeigen keine Fehler
  });
}
lieferungGleich.addEventListener("change", aktualisiereLieferbereich);
```

- **`change`** meldet jede Änderung der Checkbox, egal ob per Maus oder **Leertaste**.
- **`hidden`** versteckt den Bereich ganz, auch für Vorleseprogramme und die Tab-Taste.
- Die Prüfregeln der Lieferfelder stecken in einer Hülle **`nurWennSichtbar`**: Ist der Bereich
  versteckt, gilt das Feld immer als in Ordnung.
- Beim Abschicken: Haken gesetzt → Lieferung an die Rechnungsadresse. Kein Haken → an die
  abweichende Lieferadresse. Die Bestätigung zeigt dann beide Adressen getrennt.

Barrierefreiheit: Jedes Feld hat ein `<label>`. Der Bereich hat `role="group"` und eine Überschrift
„Abweichende Lieferadresse“, die Vorleseprogramme beim Betreten nennen. Er folgt direkt auf die
Checkbox, ein Tab springt also ins erste Feld.

## Zwei Stolpersteine von heute

1. **Felder neben der Überschrift verrutscht.** Die Überschrift einer Feldgruppe (`legend`) wird
   per CSS an den Rand geschoben (`float`). Damit das Nächste darunter beginnt, gibt es die Regel
   `legend + * { clear: both; }`. Sie gilt nur für das **direkt** folgende Element. Das war ein
   versteckter Hinweis, und die Felder rutschten nach oben. Lösung in `css/style.css`:
   `.formular legend + [hidden] + * { clear: both; }`
2. **Name in der Kasse leer, obwohl angemeldet.** Das Testkonto war im Supabase-Dashboard mit
   *Add user* angelegt worden, ohne Registrierungsangaben, also ohne Namen im Profil. Die E-Mail
   war da, weil sie vom Login-Dienst kommt. Lösung: Die Kasse speichert den Namen nach der ersten
   Bestellung mit. Für Testkonten besser die Registrierungsseite benutzen.

Und ein Dauerbrenner: Ist eine Änderung nicht zu sehen, zeigt der Browser oft noch die alte Datei
aus seinem Zwischenspeicher. Dann hilft **Strg + F5**.

## So testen Sie es selbst

1. **Strg + F5**, dann als **Gast** etwas in den Warenkorb legen und zur Kasse: alle Felder leer.
   Ohne Adresse abschicken: freundliche Meldungen an jedem Adressfeld.
2. Ein Testkonto **ohne** Adresse registrieren, zur Kasse: Name und E-Mail sind ausgefüllt, über den
   Adressfeldern steht der Hinweis „noch keine vollständige Adresse hinterlegt“.
3. Adresse eintragen, bestellen. Erneut etwas in den Warenkorb legen und zur Kasse: Jetzt ist alles
   ausgefüllt. In Supabase im Table Editor bei `profiles` nachsehen.
4. Den Haken bei „Lieferadresse entspricht der Rechnungsadresse“ herausnehmen (auch mal mit **Tab**
   und **Leertaste**): Der Bereich erscheint. Leer abschicken: 6 Meldungen. Haken wieder setzen:
   Bereich und Meldungen verschwinden.
5. Mit abweichender Lieferadresse bestellen: Die Bestätigung zeigt beide Adressen.

## Fragen zum Üben

- Wie blendet die Checkbox den Bereich ein und aus, und warum werden die Felder nur dann Pflicht?
- Warum füllt die Kasse nur **leere** Felder aus?
- Warum speichert der Shop von Gästen nichts?
- Warum übernimmt der Trigger eine falsche PLZ nicht, statt die Registrierung abzulehnen?

[← Kundenkonto](14_kundenkonto.md) · [Übersicht](README.md) · [Verwaltung, Prüfen und Veröffentlichen →](16_verwaltung_und_veroeffentlichen.md)
