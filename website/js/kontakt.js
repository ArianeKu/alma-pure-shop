// js/kontakt.js
// Skript der Seite kontakt.html: Formular prüfen und Demo-Bestätigung zeigen.
// (Stand früher direkt im HTML. Wegen der Content-Security-Policy liegen
//  Skripte jetzt nur noch in eigenen Dateien. Inhaltlich unverändert.)
// Braucht vorher: warenkorb.js, formular.js

const bereich = document.getElementById("kontakt-inhalt");
const formular = document.getElementById("kontakt-formular");
const meldung = document.getElementById("formular-meldung");

// ---------- 1. Regeln: Was muss in welchem Feld stehen? ----------
// Jede Regel gibt eine freundliche Fehlermeldung zurück oder "" (= in Ordnung).
const regeln = [
  { id: "vorname",  pruefe: function (wert) { return wert ? "" : "Bitte gib deinen Vornamen ein."; } },
  { id: "nachname", pruefe: function (wert) { return wert ? "" : "Bitte gib deinen Nachnamen ein."; } },
  { id: "email", pruefe: function (wert) {
      if (!wert) return "Bitte gib deine E-Mail-Adresse ein.";
      if (!istEmail(wert)) return "Bitte prüfe die E-Mail-Adresse, z. B. name@example.com.";
      return "";
    } },
  { id: "thema", pruefe: function (wert) { return wert ? "" : "Bitte wähle ein Thema."; } },
  { id: "bestellnummer", pruefe: function (wert) {
      // Freiwillig: leer ist in Ordnung. Ausgefüllt muss sie aussehen wie DEMO-1234.
      if (!wert) return "";
      if (!/^DEMO-\d{4}$/i.test(wert)) return "Eine Bestellnummer sieht so aus: DEMO-1234.";
      return "";
    } },
  { id: "nachricht", pruefe: function (wert) {
      if (!wert) return "Bitte schreibe uns deine Nachricht.";
      if (wert.length < 10) return "Bitte schreibe etwas ausführlicher (mindestens 10 Zeichen).";
      return "";
    } }
];

// ---------- 2. Bestätigung nach dem Absenden ----------
// Es wird nichts gesendet. Wir zeigen die Nachricht nur noch einmal an.
function zeigeBestaetigung() {
  // schuetzeText: Eingaben werden als reiner Text angezeigt, nie als Code
  const name = schuetzeText(wertVon(formular.vorname) + " " + wertVon(formular.nachname));
  const bestellnummer = wertVon(formular.bestellnummer).toUpperCase();

  bereich.innerHTML = `
    <div class="wk-leer wk-bestaetigung">
      <h2 id="bestaetigung-titel" tabindex="-1">Vielen Dank für deine Nachricht</h2>
      <p>Guten Tag, ${name}. So hätten wir deine Nachricht erhalten:</p>
      <div class="bestaetigung-adresse">
        <h3>${schuetzeText(wertVon(formular.thema))}</h3>
        ${bestellnummer ? "<p>Bestellnummer: " + schuetzeText(bestellnummer) + "</p>" : ""}
        <p class="nachricht-text">${schuetzeText(wertVon(formular.nachricht))}</p>
        <p>Antwort an: ${schuetzeText(wertVon(formular.email))}</p>
      </div>
      <p>Dies ist ein Demo-Shop: Deine Nachricht wurde nicht verschickt und nicht gespeichert. Du erhältst keine Antwort.</p>
      <a class="button" href="produkte.html">Zu den Produkten</a>
    </div>`;

  // Fokus auf die Überschrift: Screenreader lesen die Bestätigung sofort vor
  document.getElementById("bestaetigung-titel").focus();
}

// ---------- 3. Abschicken ----------
// Prüfen, Fehler zeigen, bei Erfolg Bestätigung: alles in js/formular.js
richteFormularEin(formular, regeln, meldung, zeigeBestaetigung);

// ---------- 4. Beispieldaten (erfunden) zum schnellen Ausprobieren ----------
document.getElementById("beispieldaten").addEventListener("click", function () {
  formular.vorname.value = "Erika";
  formular.nachname.value = "Musterfrau";
  formular.email.value = "erika.musterfrau@example.com";
  formular.thema.value = "Frage zu einem Produkt";
  formular.nachricht.value = "Guten Tag, ist die Tagescreme „Morgenlicht“ auch für sehr trockene Haut geeignet? Vielen Dank für eure Hilfe.";
  // Eventuell angezeigte Fehlermeldungen neu prüfen (verschwinden dann)
  regeln.forEach(function (regel) {
    if (document.getElementById(regel.id).getAttribute("aria-invalid") === "true") pruefeFeld(regel);
  });
  zeigeZusammenfassung(meldung, 0);
});
