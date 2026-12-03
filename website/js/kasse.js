// js/kasse.js
// Skript der Seite kasse.html: Bestellübersicht, Formular prüfen, Demo-Bestätigung.
// (Stand früher direkt im HTML. Wegen der Content-Security-Policy liegen
//  Skripte jetzt nur noch in eigenen Dateien.)
// Braucht vorher: produkte.js, warenkorb.js, formular.js, vendor/supabase-js-2.119.0.js,
//                supabase-config.js, datenbank.js, konto.js
// Die Preise kommen aus der Datenbank (über datenbank.js). Antwortet sie nicht,
// ist "Demo-Bestellung abschicken" gesperrt.
//
// Angemeldet oder Gast?
//   - Angemeldet: Name, E-Mail und Adresse aus dem Kundenkonto werden eingetragen.
//     Nach der Bestellung werden Name und Rechnungsadresse im Konto gespeichert (Tabelle profiles),
//     damit sie beim nächsten Mal schon ausgefüllt ist.
//   - Gast: Alle Felder sind leer, und es wird nichts gespeichert.
//   Die Bestellung selbst wird in beiden Fällen NICHT gespeichert (Demo-Shop).

const bereich = document.getElementById("kasse-inhalt");
const formular = document.getElementById("kasse-formular");
const meldung = document.getElementById("formular-meldung");

// Einträge im Warenkorb, deren Produkt es gibt (wird gefüllt, sobald die Preise da sind)
let eintraege = [];

// ID der angemeldeten Person (aus dem Login). Bleibt null, wenn als Gast bestellt wird.
let nutzerId = null;

// ---------- 1. Bestellübersicht ----------
function zeigeUebersicht() {
  document.getElementById("kasse-liste").innerHTML = eintraege.map(function (e) {
    const p = findeProdukt(e.id);
    return `<li><span>${e.menge} × ${p.name}</span> <span>${formatPreis(p.preis * e.menge)}</span></li>`;
  }).join("");

  const warenwert = berechneSumme();
  const versand = berechneVersand(warenwert);
  document.getElementById("kasse-summen").innerHTML = `
    <p class="wk-rechnung-zeile"><span>Zwischensumme</span> <span>${formatPreis(warenwert)}</span></p>
    <p class="wk-rechnung-zeile"><span>Versand</span> <span>${versand > 0 ? formatPreis(versand) : "kostenlos"}</span></p>
    <p class="wk-gesamt-zeile"><span>Gesamtsumme</span> <strong>${formatPreis(warenwert + versand)}</strong></p>
    <p class="wk-hinweis">inkl. MwSt.</p>`;
}

// ---------- 2. Regeln: Was muss in welchem Feld stehen? ----------
// Jede Regel gibt eine freundliche Fehlermeldung zurück oder "" (= in Ordnung).

// Checkbox "Lieferadresse entspricht der Rechnungsadresse" und der Bereich darunter
const lieferungGleich = document.getElementById("lieferung-gleich");
const lieferBereich = document.getElementById("lieferadresse-bereich");
const LIEFER_FELDER = ["liefer-vorname", "liefer-nachname", "liefer-strasse", "liefer-hausnummer", "liefer-plz", "liefer-ort"];

// Hülle für die Regeln der Lieferadresse: Ist der Bereich ausgeblendet,
// ist alles in Ordnung (""). Nur wenn er sichtbar ist, wird wirklich geprüft.
function nurWennSichtbar(pruefe) {
  return function (wert, feld) {
    if (lieferBereich.hidden) return "";
    return pruefe(wert, feld);
  };
}
const heute = new Date().toISOString().slice(0, 10);   // z. B. "2026-12-01"
document.getElementById("geburtsdatum").max = heute;    // Kalender bietet keine Zukunft an

const regeln = [
  { id: "vorname",  pruefe: function (wert) { return wert ? "" : "Bitte geben Sie Ihren Vornamen ein."; } },
  { id: "nachname", pruefe: function (wert) { return wert ? "" : "Bitte geben Sie Ihren Nachnamen ein."; } },
  { id: "email", pruefe: function (wert) {
      if (!wert) return "Bitte geben Sie Ihre E-Mail-Adresse ein.";
      if (!istEmail(wert)) return "Bitte prüfen Sie die E-Mail-Adresse, z. B. name@example.com.";
      return "";
    } },
  { id: "geburtsdatum", pruefe: function (wert, feld) {
      // Freiwillig: leer ist in Ordnung. Nur ein halb ausgefülltes oder unmögliches Datum melden.
      if (feld.validity.badInput) return "Bitte geben Sie ein vollständiges Datum ein oder lassen Sie das Feld leer.";
      if (!wert) return "";
      if (wert > heute) return "Das Geburtsdatum darf nicht in der Zukunft liegen.";
      if (wert < "1900-01-01") return "Bitte prüfen Sie das Jahr.";
      return "";
    } },
  // Rechnungsadresse: Pflicht. Ohne Adresse lässt sich keine Bestellung abschließen.
  { id: "strasse",    pruefe: function (wert) { return wert ? "" : "Bitte geben Sie Ihre Straße ein. Ohne Adresse können wir Ihre Bestellung nicht abschließen."; } },
  { id: "hausnummer", pruefe: function (wert) { return wert ? "" : "Bitte geben Sie Ihre Hausnummer ein."; } },
  { id: "plz", pruefe: function (wert) {
      if (!wert) return "Bitte geben Sie Ihre Postleitzahl ein.";
      if (!/^\d{5}$/.test(wert)) return "Eine Postleitzahl in Deutschland hat genau 5 Ziffern.";
      return "";
    } },
  { id: "ort",        pruefe: function (wert) { return wert ? "" : "Bitte geben Sie Ihren Ort ein."; } },

  // Abweichende Lieferadresse: nur Pflicht, solange der Bereich sichtbar ist (siehe nurWennSichtbar)
  { id: "liefer-vorname",    pruefe: nurWennSichtbar(function (wert) { return wert ? "" : "Bitte geben Sie den Vornamen für die Lieferung ein."; }) },
  { id: "liefer-nachname",   pruefe: nurWennSichtbar(function (wert) { return wert ? "" : "Bitte geben Sie den Nachnamen für die Lieferung ein."; }) },
  { id: "liefer-strasse",    pruefe: nurWennSichtbar(function (wert) { return wert ? "" : "Bitte geben Sie die Straße der Lieferadresse ein."; }) },
  { id: "liefer-hausnummer", pruefe: nurWennSichtbar(function (wert) { return wert ? "" : "Bitte geben Sie die Hausnummer der Lieferadresse ein."; }) },
  { id: "liefer-plz", pruefe: nurWennSichtbar(function (wert) {
      if (!wert) return "Bitte geben Sie die Postleitzahl der Lieferadresse ein.";
      if (!/^\d{5}$/.test(wert)) return "Eine Postleitzahl in Deutschland hat genau 5 Ziffern.";
      return "";
    }) },
  { id: "liefer-ort",        pruefe: nurWennSichtbar(function (wert) { return wert ? "" : "Bitte geben Sie den Ort der Lieferadresse ein."; }) },

  { id: "zahlung-gruppe", pruefe: function (wert) { return wert ? "" : "Bitte wählen Sie eine Zahlungsart."; } }
];

// ---------- 3. Bestätigung nach dem Abschicken ----------
// Die Bestellung wird nicht gesendet. Wir zeigen die Angaben an und leeren den Warenkorb.
// Geliefert wird an die Rechnungsadresse oder, falls eingetragen, an die abweichende Lieferadresse.
// Nur bei Angemeldeten werden Name und Rechnungsadresse im Kundenkonto gespeichert
// (die abweichende Lieferadresse nicht, siehe datenmodell.md).
function zeigeBestaetigung() {
  if (bestellenGesperrt) return;   // Sicherheitsnetz, der Button ist dann ohnehin gesperrt

  // Name und Adresse JETZT auslesen: Gleich wird das Formular durch die Bestätigung ersetzt
  const vorname = wertVon(formular.vorname);
  const nachname = wertVon(formular.nachname);
  const adresse = {
    strasse: wertVon(formular.strasse),
    hausnummer: wertVon(formular.hausnummer),
    plz: wertVon(formular.plz),
    ort: wertVon(formular.ort)
  };

  // Lieferadresse: Haken gesetzt = Rechnungsadresse, sonst die abweichende Lieferadresse
  const lieferAbweichend = !lieferungGleich.checked;
  const lieferung = lieferAbweichend
    ? {
        vorname: wertVon(document.getElementById("liefer-vorname")),
        nachname: wertVon(document.getElementById("liefer-nachname")),
        strasse: wertVon(document.getElementById("liefer-strasse")),
        hausnummer: wertVon(document.getElementById("liefer-hausnummer")),
        plz: wertVon(document.getElementById("liefer-plz")),
        ort: wertVon(document.getElementById("liefer-ort"))
      }
    : Object.assign({ vorname: vorname, nachname: nachname }, adresse);

  // schuetzeText: Eingaben werden als reiner Text angezeigt, nie als Code
  const name = schuetzeText(vorname + " " + nachname);
  const geburtsdatum = wertVon(formular.geburtsdatum);
  const anzahl = anzahlImWarenkorb();
  const warenwert = berechneSumme();
  const gesamt = warenwert + berechneVersand(warenwert);
  const nummer = "DEMO-" + Math.floor(1000 + Math.random() * 9000);   // erfundene Bestellnummer

  leereWarenkorb();

  bereich.innerHTML = `
    <div class="wk-leer wk-bestaetigung">
      <h2 id="bestaetigung-titel" tabindex="-1">Vielen Dank für Ihre Demo-Bestellung</h2>
      <p>Ihre Bestellnummer: <strong>${nummer}</strong></p>
      <p>${anzahl} Artikel, Gesamtsumme ${formatPreis(gesamt)} inkl. MwSt. und Versand.<br>
        Zahlungsart: ${schuetzeText(wertVon(document.getElementById("zahlung-gruppe")))}</p>
      <div class="bestaetigung-adresse">
        <h3>${lieferAbweichend ? "Rechnungsadresse" : "Rechnungs- und Lieferadresse"}</h3>
        <p>${name}<br>
          ${schuetzeText(adresse.strasse)} ${schuetzeText(adresse.hausnummer)}<br>
          ${schuetzeText(adresse.plz)} ${schuetzeText(adresse.ort)}<br>
          ${schuetzeText(formular.land.value)}</p>
        ${lieferAbweichend ? `
        <h3>Lieferadresse</h3>
        <p>${schuetzeText(lieferung.vorname + " " + lieferung.nachname)}<br>
          ${schuetzeText(lieferung.strasse)} ${schuetzeText(lieferung.hausnummer)}<br>
          ${schuetzeText(lieferung.plz)} ${schuetzeText(lieferung.ort)}<br>
          ${schuetzeText(document.getElementById("liefer-land").value)}</p>` : ""}
        <p>E-Mail: ${schuetzeText(wertVon(formular.email))}
          ${geburtsdatum ? "<br>Geburtsdatum: " + geburtsdatum.split("-").reverse().join(".") : ""}</p>
      </div>
      ${nutzerId
        ? '<p class="erfolg-text" id="konto-speicher-hinweis" role="status">Ihr Name und Ihre Adresse werden in Ihrem Kundenkonto gespeichert …</p>'
        : ""}
      <p>Dies ist ein Demo-Shop: Es wurde nichts bestellt, nichts bezahlt und nichts verschickt. Sie erhalten keine E-Mail.
        ${nutzerId ? "" : "Ihre Angaben wurden nicht gespeichert."}</p>
      <a class="button" href="produkte.html">Weiter stöbern</a>
    </div>`;

  // Fokus auf die Überschrift: Screenreader lesen die Bestätigung sofort vor
  document.getElementById("bestaetigung-titel").focus();

  if (nutzerId) {
    // Name mitspeichern: So ist er beim nächsten Mal auch dann ausgefüllt,
    // wenn das Konto ohne Namen angelegt wurde (z. B. im Supabase-Dashboard)
    speichereImKonto({
      vorname: vorname,
      nachname: nachname,
      strasse: adresse.strasse,
      hausnummer: adresse.hausnummer,
      plz: adresse.plz,
      ort: adresse.ort
    });
  }
}

// Speichert Name und Rechnungsadresse im Profil der angemeldeten Person.
// Die Datenbank-Regel (RLS) erlaubt nur das EIGENE Profil und nur Name und Adresse.
async function speichereImKonto(daten) {
  const hinweis = document.getElementById("konto-speicher-hinweis");
  try {
    // .select("id"): Die Datenbank meldet zurück, welche Zeile sie geändert hat
    const antwort = await holeKontoVerbindung()
      .from("profiles")
      .update(daten)
      .eq("id", nutzerId)
      .select("id");
    if (antwort.error) throw antwort.error;
    // Keine Zeile geändert: z. B. weil die Anmeldung inzwischen abgelaufen ist
    if (!antwort.data || antwort.data.length === 0) throw { code: "keine_zeile" };

    hinweis.textContent = "Ihr Name und Ihre Adresse sind in Ihrem Kundenkonto gespeichert. Bei Ihrer nächsten Bestellung sind sie schon ausgefüllt.";
  } catch (fehler) {
    console.warn("Name und Adresse konnten nicht im Konto gespeichert werden:", fehler);
    hinweis.className = "fehler-text";
    hinweis.textContent = "Ihr Name und Ihre Adresse konnten gerade nicht in Ihrem Kundenkonto gespeichert werden. Ihre Adresse können Sie unter „Mein Konto“ eintragen.";
  }
}

// ---------- 3b. Abweichende Lieferadresse ein- und ausblenden ----------
// Haken gesetzt  -> Bereich versteckt, Felder KEINE Pflicht, alte Fehlermeldungen weg.
// Haken entfernt -> Bereich sichtbar, Felder Pflicht (required sagt es auch Vorleseprogrammen).
// Mit der Tastatur: Tab bis zur Checkbox, Leertaste schaltet um. Der Bereich folgt direkt
// danach, ein weiteres Tab springt also ins erste Feld der Lieferadresse.
function aktualisiereLieferbereich() {
  const sichtbar = !lieferungGleich.checked;
  lieferBereich.hidden = !sichtbar;

  LIEFER_FELDER.forEach(function (id) {
    const feld = document.getElementById(id);
    feld.required = sichtbar;
    if (!sichtbar) entferneFehler(feld);   // ausgeblendete Felder zeigen keine Fehler
  });

  // Steht unten schon "… Felder sind noch nicht richtig ausgefüllt": neu zählen
  if (meldung.textContent) {
    zeigeZusammenfassung(meldung, formular.querySelectorAll('[aria-invalid="true"]').length);
  }
}

lieferungGleich.addEventListener("change", aktualisiereLieferbereich);
// Beim Laden einmal abgleichen (der Browser merkt sich den Haken manchmal, z. B. beim Zurück-Button)
aktualisiereLieferbereich();

// ---------- 4. Abschicken ----------
// Prüfen, Fehler zeigen, bei Erfolg Bestätigung: alles in js/formular.js
richteFormularEin(formular, regeln, meldung, zeigeBestaetigung);

// ---------- 5. Beispieldaten (erfunden) zum schnellen Ausprobieren ----------
// example.com ist eine Adresse, die es für Beispiele gibt: Sie gehört niemandem.
document.getElementById("beispieldaten").addEventListener("click", function () {
  formular.vorname.value = "Erika";
  formular.nachname.value = "Musterfrau";
  formular.email.value = "erika.musterfrau@example.com";
  formular.geburtsdatum.value = "1978-05-14";
  formular.strasse.value = "Musterstraße";
  formular.hausnummer.value = "12";
  formular.plz.value = "12345";
  formular.ort.value = "Musterstadt";
  formular.querySelector('input[value="Rechnung"]').checked = true;
  // Eventuell angezeigte Fehlermeldungen neu prüfen (verschwinden dann)
  regeln.forEach(function (regel) {
    if (document.getElementById(regel.id).getAttribute("aria-invalid") === "true") pruefeFeld(regel);
  });
  zeigeZusammenfassung(meldung, 0);
});

// ---------- 6. Angemeldet? Dann die gespeicherten Angaben eintragen ----------
// Nur leere Felder werden gefüllt: Was jemand schon selbst getippt hat, bleibt stehen.
function trageEin(feld, wert) {
  if (wert && !feld.value.trim()) feld.value = wert;
}

async function ladeKundendaten() {
  const status = document.getElementById("konto-status");
  const verbindung = holeKontoVerbindung();

  // Gibt es einen gültigen Ausweis (Anmeldung)? Wenn nicht: Gast, alle Felder bleiben leer.
  const sitzung = await verbindung.auth.getSession();
  const session = sitzung.data.session;
  if (!session) return;

  // Profil lesen. Die Datenbank-Regel (RLS) gibt ohnehin nur das eigene Profil heraus.
  const antwort = await verbindung
    .from("profiles")
    .select("vorname, nachname, strasse, hausnummer, plz, ort")
    .eq("id", session.user.id)
    .maybeSingle();
  if (antwort.error) throw antwort.error;

  nutzerId = session.user.id;
  const profil = antwort.data || {};

  trageEin(formular.vorname, profil.vorname);
  trageEin(formular.nachname, profil.nachname);
  trageEin(formular.email, session.user.email);   // die E-Mail kennt der Login-Dienst
  trageEin(formular.strasse, profil.strasse);
  trageEin(formular.hausnummer, profil.hausnummer);
  trageEin(formular.plz, profil.plz);
  trageEin(formular.ort, profil.ort);

  status.textContent = "Sie sind angemeldet. Wir haben Ihre gespeicherten Angaben eingetragen. Bitte prüfen Sie sie.";

  // Adresse unvollständig (z. B. bei der Registrierung weggelassen): freundlicher Hinweis
  const adresseVollstaendig = profil.strasse && profil.hausnummer && profil.plz && profil.ort;
  document.getElementById("adresse-fehlt").hidden = Boolean(adresseVollstaendig);
}

// ---------- Start ----------
// Erst Ladehinweis, dann warten, bis die Preise aus der Datenbank da sind.
document.getElementById("kasse-liste").innerHTML = '<li class="lade-hinweis">Bestellung wird geladen …</li>';

produkteBereit.then(function () {
  eintraege = ladeWarenkorb().filter(function (e) { return findeProdukt(e.id); });

  // Leerer Warenkorb: Statt des Formulars einen freundlichen Hinweis zeigen.
  if (eintraege.length === 0) {
    bereich.innerHTML = `
      <div class="wk-leer">
        <h2>Ihr Warenkorb ist leer</h2>
        <p>Legen Sie zuerst Produkte in den Warenkorb, dann können Sie hier Ihre Angaben machen.</p>
        <a class="button" href="produkte.html">Zu den Produkten</a>
      </div>`;
    return;
  }

  zeigeUebersicht();

  // Angemeldet? Dann Angaben eintragen. Klappt das nicht, bestellt man einfach als Gast.
  ladeKundendaten().catch(function (fehler) {
    console.warn("Angaben aus dem Kundenkonto konnten nicht geladen werden:", fehler);
    nutzerId = null;
    document.getElementById("konto-status").textContent =
      "Ihre gespeicherten Angaben konnten gerade nicht geladen werden. Bitte füllen Sie die Felder selbst aus.";
  });

  // Datenbank nicht erreichbar: Abschicken sperren und erklären, warum
  if (bestellenGesperrt) {
    const abschicken = formular.querySelector('button[type="submit"]');
    abschicken.disabled = true;
    abschicken.insertAdjacentHTML("afterend",
      '<p class="wk-hinweis">Bestellen ist im Moment nicht möglich, weil die aktuellen Preise nicht geladen werden konnten.</p>');
  }
});
