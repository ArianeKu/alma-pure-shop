// js/tracking.js
// Statistik von Alma Pure (Demo-Shop): schickt einzelne Ereignisse
// (z. B. "Seite angesehen") an die Tabelle "ereignisse" in Supabase.
//
// Wird auf ALLEN Seiten geladen, direkt nach konto.js (app.js bleibt das letzte Skript).
// Braucht vorher: vendor/supabase-js-2.119.0.js, supabase-config.js,
//                 einwilligung.js (istStatistikErlaubt, SITZUNG_SPEICHER),
//                 konto.js (holeKontoVerbindung, istAnmeldungGespeichert)
//
// So wird gezählt (die sieben Ereignisse aus dem Messplan, implementierungsplan.md Abschnitt 3):
//   page_view        hier unten (jede Seite) und in einwilligung.js (nach "Alle akzeptieren")
//   view_item        produktseite.js
//   add_to_cart,
//   remove_from_cart warenkorb.js (alle Buttons laufen dort durch)
//   view_cart        warenkorbseite.js
//   begin_checkout   kasse.js (Kasse mit gefülltem Warenkorb geöffnet; Bonus, Schritt 12)
//   purchase         kasse.js
// Beispiele:
//   zaehleEreignis("page_view");
//   zaehleEreignis("view_item", { produktId: 3, wertCent: 2490 });
//   zaehleEreignis("add_to_cart", { produktId: 3, menge: 1, wertCent: 2490 });
//
// Was passiert bei jedem Aufruf?
//   1. Einwilligung prüfen: Ohne "Alle akzeptieren" wird NICHTS gespeichert und
//      NICHTS gesendet (§ 25 TDDDG). Eine alte Sitzungsnummer wird gelöscht.
//   2. Admin ausnehmen: Der Admin zählt sich nicht selbst.
//   3. Sitzungsnummer holen (Zufallsnummer, nur für die Dauer des Besuchs).
//   4. Eintrag an die Datenbank schicken. Klappt das nicht, läuft der Shop
//      einfach weiter (keine Meldung, kein Absturz).
//
// Was wird NICHT gesendet?
//   Kein Name, keine E-Mail-Adresse, keine Konto-Nummer, keine Bestellnummer,
//   keine Adresse. Die Uhrzeit setzt die Datenbank selbst (auf die volle Stunde gerundet).
//
// A/B-Test (neu 07.12.2026, Konzept in ab-test.md):
//   Jeder Besuch bekommt zusammen mit der Sitzungsnummer zufällig eine Fassung,
//   "a" (Produktseite wie bisher) oder "b" (mit Versandvorteil unter dem Button).
//   Sie steht mit der Nummer im sessionStorage und geht bei JEDEM Ereignis mit.
//   Die Produktseite fragt mit holeTestVariante(), welche Fassung sie zeigen soll.
//   Ohne Einwilligung und für den Admin: immer "a", es wird nichts ausgelost
//   und nichts gespeichert.


// Nach 30 Minuten ohne Aktivität beginnt ein neuer Besuch (neue Sitzungsnummer)
const SITZUNG_PAUSE_MS = 30 * 60 * 1000;

// Läuft gerade ein A/B-Test? Nach dem Test auf false stellen: Dann sehen alle
// wieder Fassung "a", und es wird keine Fassung mehr mitgeschickt.
// Test "Versandvorteil am Button" am 08.12.2026 beendet: Fassung A bleibt (Ergebnis in ab-test.md).
const AB_TEST_AKTIV = false;

// Dieselben Regeln, die auch die Datenbank prüft (supabase/schema.sql)
const SEITE_MUSTER = /^\/[A-Za-z0-9._\/-]*$/;
const SITZUNG_MUSTER = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

// Falls der Browser-Speicher gesperrt ist: Nummer gilt dann nur für diese Seite
let sitzungOhneSpeicher = null;

// Antwort auf "Ist das ein Admin?" (wird pro Seite nur einmal erfragt)
let adminPruefung = null;


// ===== 1. Sitzungsnummer =====

// Neue Zufallsnummer im Format, das die Datenbank erwartet (UUID Version 4)
function neueSitzungsnummer() {
  if (window.crypto && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Reserve für Browser ohne randomUUID (z. B. Seite als Datei geöffnet):
  // 16 Zufalls-Bytes, daraus dieselbe Form bauen
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;   // Version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80;   // Variante
  const hex = Array.from(bytes, function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  return hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-" + hex.slice(12, 16) + "-" +
         hex.slice(16, 20) + "-" + hex.slice(20);
}

// A/B-Test: Fassung auslosen, 50 : 50. Ein Zufalls-Byte (0 bis 255):
// unter 128 = "a", sonst "b".
function neueTestVariante() {
  return crypto.getRandomValues(new Uint8Array(1))[0] < 128 ? "a" : "b";
}

// Gibt den laufenden Besuch zurück: { nummer, variante, zuletzt }
// (oder legt einen neuen an) und merkt sich die Zeit der letzten Aktivität.
// Ein neuer Besuch bekommt auch eine neu ausgeloste Fassung.
function holeSitzung() {
  const jetzt = Date.now();
  let sitzung = sitzungOhneSpeicher;
  try {
    sitzung = JSON.parse(sessionStorage.getItem(SITZUNG_SPEICHER)) || sitzungOhneSpeicher;
  } catch (fehler) {
    // Speicher gesperrt oder Inhalt kaputt: mit dem weitermachen, was wir haben
  }

  const nochGueltig = sitzung &&
    typeof sitzung.nummer === "string" && SITZUNG_MUSTER.test(sitzung.nummer) &&
    typeof sitzung.zuletzt === "number" && jetzt - sitzung.zuletzt < SITZUNG_PAUSE_MS;

  // Die Fassung bleibt für den ganzen Besuch gleich. Fehlt sie (z. B. Besuch
  // von vor dem Test) oder ist sie kaputt, wird sie jetzt ausgelost.
  const varianteGueltig = nochGueltig && (sitzung.variante === "a" || sitzung.variante === "b");

  const neu = {
    nummer:   nochGueltig ? sitzung.nummer : neueSitzungsnummer(),
    variante: varianteGueltig ? sitzung.variante : neueTestVariante(),
    zuletzt:  jetzt
  };
  sitzungOhneSpeicher = neu;
  try {
    sessionStorage.setItem(SITZUNG_SPEICHER, JSON.stringify(neu));
  } catch (fehler) {
    // Speicher gesperrt: Nummer und Fassung gelten dann nur, bis die Seite wechselt
  }
  return neu;
}

// Sitzungsnummer löschen (ohne Einwilligung darf sie nicht da sein)
function loescheSitzungsnummer() {
  sitzungOhneSpeicher = null;
  try {
    sessionStorage.removeItem(SITZUNG_SPEICHER);
  } catch (fehler) {
    // Speicher gesperrt: dann gibt es auch keine Nummer
  }
}


// ===== 2. Seite und Zahlen vorbereiten =====

// Nur der Pfad der Seite, ohne "?…" und "#…" (z. B. "/produkt.html")
function aktuelleSeite() {
  const pfad = location.pathname;
  if (passtZurSeitenRegel(pfad)) return pfad;

  // Passt nicht (z. B. Seite als Datei geöffnet, dann stünde dort der
  // Windows-Benutzername): nur den Dateinamen schicken
  const nurDatei = "/" + pfad.split("/").pop();
  return passtZurSeitenRegel(nurDatei) ? nurDatei : "/";
}

function passtZurSeitenRegel(pfad) {
  return pfad.length <= 200 && SEITE_MUSTER.test(pfad) && pfad.indexOf("//") === -1;
}

// Nur ganze Zahlen weitergeben, alles andere wird "leer" (null)
function ganzeZahlOderLeer(wert) {
  return Number.isInteger(wert) ? wert : null;
}

// Euro in Cent umrechnen und runden (44.9 -> 4490). Die Datenbank speichert Beträge
// in Cent, weil der Computer bei Kommazahlen manchmal winzig daneben liegt.
function euroInCent(euro) {
  return Math.round(euro * 100);
}


// ===== 3. Admin ausnehmen =====
// Die Datenbank lehnt Einträge des Admins ohnehin ab (Regel in schema.sql).
// Hier fragen wir vorher, damit gar nicht erst gesendet wird.
// Nur wer angemeldet ist, löst diese Frage aus, und nur einmal pro Seite.

function istAdminAngemeldet(verbindung) {
  if (!istAnmeldungGespeichert()) return Promise.resolve(false);

  if (!adminPruefung) {
    adminPruefung = verbindung.rpc("ist_admin")
      .then(function (antwort) { return !antwort.error && antwort.data === true; })
      .catch(function () { return false; });
  }
  return adminPruefung;
}


// ===== 3b. A/B-Test: Welche Fassung soll die Seite zeigen? =====
// Antwort (als Promise): "a" oder "b".
//   - Kein Test, keine Einwilligung oder Admin: immer "a". Dann wird nichts
//     ausgelost und nichts gespeichert (§ 25 TDDDG; der Admin wird nie gezählt).
//   - Sonst: die Fassung dieses Besuchs (beim ersten Mal ausgelost).
// Für Nicht-Angemeldete antwortet sie sofort. Nur bei Angemeldeten wartet sie
// auf die Frage "Ist das ein Admin?" (wird pro Seite nur einmal gestellt).
// Klappt etwas nicht: "a", die Seite läuft normal weiter.
async function holeTestVariante() {
  try {
    if (!AB_TEST_AKTIV || !istStatistikErlaubt()) return "a";
    if (await istAdminAngemeldet(holeKontoVerbindung())) return "a";
    if (!istStatistikErlaubt()) return "a";   // in der Zwischenzeit widerrufen?
    return holeSitzung().variante;
  } catch (fehler) {
    return "a";
  }
}


// ===== 4. Ein Ereignis zählen =====
// ereignis: einer der sechs Namen aus dem Messplan (z. B. "page_view")
// angaben:  { produktId, menge, wertCent, anzahlArtikel } – je nach Ereignis
// Antwort:  true = angenommen, false = nicht gezählt (Grund egal, der Shop läuft weiter)

async function zaehleEreignis(ereignis, angaben) {
  try {
    // 1. Einwilligung? Ohne "Ja" wird nichts gespeichert und nichts gesendet
    if (!istStatistikErlaubt()) {
      loescheSitzungsnummer();
      return false;
    }

    // 2. Admin? Dann nicht zählen
    const verbindung = holeKontoVerbindung();
    if (await istAdminAngemeldet(verbindung)) return false;

    // Noch einmal prüfen: Vielleicht wurde in der Zwischenzeit widerrufen
    if (!istStatistikErlaubt()) {
      loescheSitzungsnummer();
      return false;
    }

    // 3. Eintrag zusammenstellen (nur die Spalten, die eingetragen werden dürfen).
    //    Sitzungsnummer und Fassung kommen aus EINEM Aufruf, damit sie zusammenpassen.
    const a = angaben || {};
    const sitzung = holeSitzung();
    const eintrag = {
      ereignis: ereignis,
      seite: aktuelleSeite(),
      sitzung: sitzung.nummer,
      produkt_id: ganzeZahlOderLeer(a.produktId),
      menge: ganzeZahlOderLeer(a.menge),
      wert_cent: ganzeZahlOderLeer(a.wertCent),
      anzahl_artikel: ganzeZahlOderLeer(a.anzahlArtikel),
      variante: AB_TEST_AKTIV ? sitzung.variante : null   // A/B-Test (ab-test.md)
    };

    // 4. Senden. Ohne .select(): Besucher dürfen die Tabelle nicht lesen,
    //    darum fordern wir auch keine Antwort mit dem Eintrag an.
    const antwort = await verbindung.from("ereignisse").insert(eintrag);
    return !antwort.error;
  } catch (fehler) {
    // Keine Verbindung, Bibliothek fehlt o. Ä.: still weitermachen
    return false;
  }
}


// ===== 5. Start: Diese Seite wurde angesehen =====
// Ohne Einwilligung passiert hier nichts (siehe zaehleEreignis).
// Wer erst auf dieser Seite "Alle akzeptieren" klickt: Dann zählt einwilligung.js die Seite.
zaehleEreignis("page_view");
