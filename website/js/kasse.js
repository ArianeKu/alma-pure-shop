// js/kasse.js
// Skript der Seite kasse.html: Bestellübersicht, Formular prüfen, Bestellung speichern, Bestätigung.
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
//   - Gast: Alle Felder sind leer. Im Kundenkonto wird nichts gespeichert (es gibt keins).
//   Die Bestellung selbst wird in beiden Fällen als Testbestellung in der Datenbank
//   gespeichert, über die Funktion bestellung_anlegen (seit 03.12.2026, Bestellen als Gast).
//   Verschickt und bezahlt wird nichts (Demo-Shop).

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

// ---------- 3. Bestellung abschicken (an die Datenbank) ----------
// Ablauf nach dem Klick (die Felder sind schon geprüft, siehe Abschnitt 4):
//   1. Angaben aus dem Formular lesen.
//   2. An die Datenbank-Funktion "bestellung_anlegen" schicken. Sie prüft alles noch
//      einmal, nimmt die Preise aus der Datenbank und speichert die Bestellung.
//      Wir schicken KEINE Preise und KEINE Kundennummer mit (siehe datenmodell.md).
//   3a. Klappt es: Warenkorb leeren, Bestätigung mit der echten Bestellnummer zeigen.
//   3b. Klappt es nicht: Meldung unter dem Button, Warenkorb und Angaben bleiben erhalten.
// Das Geburtsdatum wird NICHT mitgeschickt (Datenminimierung).

// Die Zahlungsart heißt im Formular anders als in der Datenbank
const ZAHLUNGSARTEN = {
  "Rechnung": "rechnung",
  "Vorkasse (Überweisung)": "vorkasse"
};

// Verhindert, dass ein Doppelklick zwei Bestellungen anlegt
let wirdGesendet = false;

async function bestellen() {
  if (bestellenGesperrt || wirdGesendet) return;   // Sicherheitsnetz

  // 1. Angaben JETZT auslesen: Nach dem Erfolg wird das Formular durch die Bestätigung ersetzt
  const vorname = wertVon(formular.vorname);
  const nachname = wertVon(formular.nachname);
  const adresse = {
    strasse: wertVon(formular.strasse),
    hausnummer: wertVon(formular.hausnummer),
    plz: wertVon(formular.plz),
    ort: wertVon(formular.ort)
  };
  const rechnungsadresse = Object.assign({ vorname: vorname, nachname: nachname }, adresse);

  // Lieferadresse: Haken gesetzt = wie Rechnungsadresse (an die Datenbank: null)
  const lieferAbweichend = !lieferungGleich.checked;
  const lieferadresse = lieferAbweichend
    ? {
        vorname: wertVon(document.getElementById("liefer-vorname")),
        nachname: wertVon(document.getElementById("liefer-nachname")),
        strasse: wertVon(document.getElementById("liefer-strasse")),
        hausnummer: wertVon(document.getElementById("liefer-hausnummer")),
        plz: wertVon(document.getElementById("liefer-plz")),
        ort: wertVon(document.getElementById("liefer-ort"))
      }
    : null;

  const angaben = {
    rechnungsadresse: rechnungsadresse,
    lieferadresse: lieferadresse,
    email: wertVon(formular.email),
    zahlungText: wertVon(document.getElementById("zahlung-gruppe")),   // z. B. "Rechnung"
    land: formular.land.value,
    lieferLand: document.getElementById("liefer-land").value,
    geburtsdatum: wertVon(formular.geburtsdatum),
    anzahl: anzahlImWarenkorb()
  };

  // Warenkorb aktuell aus dem Browser lesen: nur Produkt-Nr. und Menge, keine Preise
  const warenkorb = ladeWarenkorb()
    .filter(function (e) { return findeProdukt(e.id); })
    .map(function (e) { return { produkt_id: e.id, menge: e.menge }; });

  // 2. Senden. Der Button zeigt solange "Bestellung wird gesendet …" und ist gesperrt.
  const button = formular.querySelector('button[type="submit"]');
  wirdGesendet = true;
  setzeWartend(button, true, "Bestellung wird gesendet …");
  meldung.textContent = "";

  try {
    const antwort = await holeKontoVerbindung().rpc("bestellung_anlegen", {
      warenkorb: warenkorb,
      email_adresse: angaben.email,
      rechnungsadresse: rechnungsadresse,
      lieferadresse: lieferadresse,
      zahlungsweise: ZAHLUNGSARTEN[angaben.zahlungText]
    });
    if (antwort.error) throw antwort.error;

    // 3a. Geschafft: Die Datenbank hat die Bestellung gespeichert
    // Statistik (js/tracking.js): Bestellung zählen, BEVOR der Warenkorb geleert wird.
    // Nur Stückzahl und Warenwert ohne Versand, KEINE Bestellnummer, keine Angaben
    // aus dem Formular. Ob gezählt werden darf, prüft tracking.js.
    if (typeof zaehleEreignis === "function") {
      zaehleEreignis("purchase", {
        anzahlArtikel: warenkorb.reduce(function (summe, e) { return summe + e.menge; }, 0),
        wertCent: euroInCent(berechneSumme())
      });
    }
    leereWarenkorb();
    zeigeBestaetigung(angaben, antwort.data);
  } catch (fehler) {
    // 3b. Nicht geschafft: Nichts wurde gespeichert, der Warenkorb bleibt, wie er ist
    console.warn("Bestellung konnte nicht gespeichert werden:", fehler);
    wirdGesendet = false;
    setzeWartend(button, false);
    meldung.textContent = bestellfehlerAufDeutsch(fehler);
  }
}

// Macht aus einem Fehler einen verständlichen Satz.
// Code "P0001" = eine Meldung, die unsere Funktion bestellung_anlegen selbst formuliert hat
// (z. B. "Bitte wählen Sie je Produkt eine Menge von 1 bis 10."). Die zeigen wir direkt an.
function bestellfehlerAufDeutsch(fehler) {
  const zusatz = " Ihr Warenkorb und Ihre Angaben sind erhalten geblieben.";
  if (fehler && fehler.code === "P0001" && fehler.message) {
    return fehler.message + zusatz;
  }
  const keineVerbindung = fehler && (fehler.name === "TypeError" || String(fehler.message).includes("Failed to fetch"));
  if (keineVerbindung) {
    return "Ihre Bestellung konnte gerade nicht gesendet werden. Bitte prüfen Sie Ihre Internetverbindung und versuchen Sie es noch einmal." + zusatz;
  }
  return "Ihre Bestellung konnte gerade nicht gespeichert werden. Bitte versuchen Sie es später noch einmal." + zusatz;
}

// ---------- 3c. Bestätigung zeigen ----------
// Bestellnummer und Summe kommen aus der Datenbank (nicht aus dem Browser).
// Nur bei Angemeldeten werden danach Name und Rechnungsadresse im Kundenkonto gespeichert
// (die abweichende Lieferadresse nicht, siehe datenmodell.md).
function zeigeBestaetigung(angaben, ergebnis) {
  const r = angaben.rechnungsadresse;
  const l = angaben.lieferadresse;
  const gesamt = ergebnis.gesamt_cent / 100;   // Cent -> Euro

  // schuetzeText: Eingaben werden als reiner Text angezeigt, nie als Code
  bereich.innerHTML = `
    <div class="wk-leer wk-bestaetigung">
      <h2 id="bestaetigung-titel" tabindex="-1">Vielen Dank für Ihre Demo-Bestellung</h2>
      <p>Ihre Bestellnummer: <strong>${schuetzeText(ergebnis.bestellnummer)}</strong></p>
      <p>${angaben.anzahl} Artikel, Gesamtsumme ${formatPreis(gesamt)} inkl. MwSt. und Versand.<br>
        Zahlungsart: ${schuetzeText(angaben.zahlungText)}</p>
      <div class="bestaetigung-adresse">
        <h3>${l ? "Rechnungsadresse" : "Rechnungs- und Lieferadresse"}</h3>
        <p>${schuetzeText(r.vorname + " " + r.nachname)}<br>
          ${schuetzeText(r.strasse)} ${schuetzeText(r.hausnummer)}<br>
          ${schuetzeText(r.plz)} ${schuetzeText(r.ort)}<br>
          ${schuetzeText(angaben.land)}</p>
        ${l ? `
        <h3>Lieferadresse</h3>
        <p>${schuetzeText(l.vorname + " " + l.nachname)}<br>
          ${schuetzeText(l.strasse)} ${schuetzeText(l.hausnummer)}<br>
          ${schuetzeText(l.plz)} ${schuetzeText(l.ort)}<br>
          ${schuetzeText(angaben.lieferLand)}</p>` : ""}
        <p>E-Mail: ${schuetzeText(angaben.email)}
          ${angaben.geburtsdatum ? "<br>Geburtsdatum: " + schuetzeText(angaben.geburtsdatum.split("-").reverse().join(".")) + " (nicht gespeichert)" : ""}</p>
      </div>
      ${nutzerId
        ? '<p class="erfolg-text" id="konto-speicher-hinweis" role="status">Ihr Name und Ihre Adresse werden in Ihrem Kundenkonto gespeichert …</p>'
        : ""}
      <p>Ihre Bestellung ist als Testbestellung in unserer Datenbank gespeichert${nutzerId ? "" : " (als Gast, ohne Kundenkonto)"}.
        Dies ist ein Demo-Shop: Es wird nichts verschickt und nichts bezahlt. Sie erhalten keine E-Mail.</p>
      <a class="button" href="produkte.html">Weiter stöbern</a>
    </div>`;

  // Fokus auf die Überschrift: Screenreader lesen die Bestätigung sofort vor
  document.getElementById("bestaetigung-titel").focus();

  if (nutzerId) {
    // Name mitspeichern: So ist er beim nächsten Mal auch dann ausgefüllt,
    // wenn das Konto ohne Namen angelegt wurde (z. B. im Supabase-Dashboard)
    speichereImKonto(r);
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
// Prüfen und Fehler zeigen: js/formular.js. Ist alles richtig, wird bestellt (Abschnitt 3).
richteFormularEin(formular, regeln, meldung, bestellen);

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

  // Statistik (js/tracking.js, Bonus Schritt 12): "Kasse geöffnet" zählen.
  // Nur hier, also nur mit gefülltem Warenkorb (bei leerem Warenkorb ging es oben schon zurück).
  // Nur Stückzahl und Warenwert ohne Versand, keine Angaben aus dem Formular.
  // Ob gezählt werden darf, prüft tracking.js.
  if (typeof zaehleEreignis === "function") {
    zaehleEreignis("begin_checkout", {
      anzahlArtikel: eintraege.reduce(function (summe, e) { return summe + e.menge; }, 0),
      wertCent: euroInCent(berechneSumme())
    });
  }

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
