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


// Nach 30 Minuten ohne Aktivität beginnt ein neuer Besuch (neue Sitzungsnummer)
const SITZUNG_PAUSE_MS = 30 * 60 * 1000;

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

// Gibt die Nummer des laufenden Besuchs zurück (oder legt eine neue an)
// und merkt sich die Zeit der letzten Aktivität
function holeSitzungsnummer() {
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

  const neu = { nummer: nochGueltig ? sitzung.nummer : neueSitzungsnummer(), zuletzt: jetzt };
  sitzungOhneSpeicher = neu;
  try {
    sessionStorage.setItem(SITZUNG_SPEICHER, JSON.stringify(neu));
  } catch (fehler) {
    // Speicher gesperrt: Die Nummer gilt dann nur, bis die Seite wechselt
  }
  return neu.nummer;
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

    // 3. Eintrag zusammenstellen (nur die Spalten, die eingetragen werden dürfen)
    const a = angaben || {};
    const eintrag = {
      ereignis: ereignis,
      seite: aktuelleSeite(),
      sitzung: holeSitzungsnummer(),
      produkt_id: ganzeZahlOderLeer(a.produktId),
      menge: ganzeZahlOderLeer(a.menge),
      wert_cent: ganzeZahlOderLeer(a.wertCent),
      anzahl_artikel: ganzeZahlOderLeer(a.anzahlArtikel)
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
