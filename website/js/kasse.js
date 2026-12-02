// js/kasse.js
// Skript der Seite kasse.html: Bestellübersicht, Formular prüfen, Demo-Bestätigung.
// (Stand früher direkt im HTML. Wegen der Content-Security-Policy liegen
//  Skripte jetzt nur noch in eigenen Dateien.)
// Braucht vorher: produkte.js, warenkorb.js, formular.js, datenbank.js
// Die Preise kommen aus der Datenbank (über datenbank.js). Antwortet sie nicht,
// ist "Demo-Bestellung abschicken" gesperrt.

const bereich = document.getElementById("kasse-inhalt");
const formular = document.getElementById("kasse-formular");
const meldung = document.getElementById("formular-meldung");

// Einträge im Warenkorb, deren Produkt es gibt (wird gefüllt, sobald die Preise da sind)
let eintraege = [];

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
  { id: "strasse", pruefe: function (wert) { return wert ? "" : "Bitte geben Sie Straße und Hausnummer ein."; } },
  { id: "plz", pruefe: function (wert) {
      if (!wert) return "Bitte geben Sie die Postleitzahl ein.";
      if (!/^\d{5}$/.test(wert)) return "Eine Postleitzahl in Deutschland hat genau 5 Ziffern.";
      return "";
    } },
  { id: "ort", pruefe: function (wert) { return wert ? "" : "Bitte geben Sie den Ort ein."; } },
  { id: "zahlung-gruppe", pruefe: function (wert) { return wert ? "" : "Bitte wählen Sie eine Zahlungsart."; } }
];

// ---------- 3. Bestätigung nach dem Abschicken ----------
// Es wird nichts gesendet. Wir zeigen die Angaben nur an und leeren den Warenkorb.
function zeigeBestaetigung() {
  if (bestellenGesperrt) return;   // Sicherheitsnetz, der Button ist dann ohnehin gesperrt

  // schuetzeText: Eingaben werden als reiner Text angezeigt, nie als Code
  const name = schuetzeText(wertVon(formular.vorname) + " " + wertVon(formular.nachname));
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
        <h3>Lieferadresse</h3>
        <p>${name}<br>
          ${schuetzeText(wertVon(formular.strasse))}<br>
          ${schuetzeText(wertVon(formular.plz))} ${schuetzeText(wertVon(formular.ort))}<br>
          ${schuetzeText(formular.land.value)}</p>
        <p>E-Mail: ${schuetzeText(wertVon(formular.email))}
          ${geburtsdatum ? "<br>Geburtsdatum: " + geburtsdatum.split("-").reverse().join(".") : ""}</p>
      </div>
      <p>Dies ist ein Demo-Shop: Es wurde nichts bestellt, nichts bezahlt und nichts verschickt. Sie erhalten keine E-Mail, und Ihre Angaben wurden nicht gespeichert.</p>
      <a class="button" href="produkte.html">Weiter stöbern</a>
    </div>`;

  // Fokus auf die Überschrift: Screenreader lesen die Bestätigung sofort vor
  document.getElementById("bestaetigung-titel").focus();
}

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
  formular.strasse.value = "Musterstraße 12";
  formular.plz.value = "12345";
  formular.ort.value = "Musterstadt";
  formular.querySelector('input[value="Rechnung"]').checked = true;
  // Eventuell angezeigte Fehlermeldungen neu prüfen (verschwinden dann)
  regeln.forEach(function (regel) {
    if (document.getElementById(regel.id).getAttribute("aria-invalid") === "true") pruefeFeld(regel);
  });
  zeigeZusammenfassung(meldung, 0);
});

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

  // Datenbank nicht erreichbar: Abschicken sperren und erklären, warum
  if (bestellenGesperrt) {
    const abschicken = formular.querySelector('button[type="submit"]');
    abschicken.disabled = true;
    abschicken.insertAdjacentHTML("afterend",
      '<p class="wk-hinweis">Bestellen ist im Moment nicht möglich, weil die aktuellen Preise nicht geladen werden konnten.</p>');
  }
});
