// js/formular.js
// Hilfsfunktionen für alle Formulare von Alma Pure (Kasse, später auch Kontakt).
//
// Wichtig: Dies ist ein Demo-Shop. Die Formulare prüfen nur die Eingaben im
// Browser und zeigen danach eine Bestätigung. Es wird NICHTS verschickt und
// NICHTS gespeichert. Beim Neuladen der Seite sind die Angaben wieder weg.

// Macht Text "harmlos", bevor er in die Seite geschrieben wird.
// Sonst könnte jemand z. B. <script> in ein Feld tippen und die Seite würde
// das als echten Code ausführen. Aus < wird &lt; usw. (nur noch Text).
function schuetzeText(text) {
  const ersatz = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(text).replace(/[&<>"']/g, function (zeichen) { return ersatz[zeichen]; });
}

// Einfache Prüfung einer E-Mail-Adresse: etwas @ etwas . etwas, ohne Leerzeichen.
// Ob es die Adresse wirklich gibt, kann der Browser nicht wissen.
function istEmail(text) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
}

// Liest den Wert eines Feldes. Bei einer Gruppe von Auswahlknöpfen
// (z. B. Zahlungsart) ist es der Wert des angekreuzten Knopfes.
function wertVon(feld) {
  if (feld.tagName === "FIELDSET") {
    const gewaehlt = feld.querySelector("input:checked");
    return gewaehlt ? gewaehlt.value : "";
  }
  return feld.value.trim();   // trim: Leerzeichen am Anfang und Ende weg
}

// Fügt eine Kennung zu "aria-describedby" hinzu oder nimmt sie wieder weg.
// Darüber lesen Vorleseprogramme Hinweis und Fehlermeldung zusammen mit dem Feld vor.
function setzeBeschreibung(feld, kennung, an) {
  const liste = (feld.getAttribute("aria-describedby") || "").split(" ").filter(Boolean)
    .filter(function (k) { return k !== kennung; });
  if (an) liste.push(kennung);
  if (liste.length) feld.setAttribute("aria-describedby", liste.join(" "));
  else feld.removeAttribute("aria-describedby");
}

// Zeigt unter einem Feld eine Fehlermeldung (rot umrandet + Text).
function zeigeFehler(feld, meldung) {
  const kennung = feld.id + "-fehler";
  let fehler = document.getElementById(kennung);
  if (!fehler) {
    fehler = document.createElement("p");
    fehler.className = "fehler-text";
    fehler.id = kennung;
    feld.closest(".feld").appendChild(fehler);
  }
  fehler.textContent = meldung;
  feld.setAttribute("aria-invalid", "true");
  setzeBeschreibung(feld, kennung, true);
}

// Nimmt die Fehlermeldung wieder weg, sobald das Feld richtig ausgefüllt ist.
function entferneFehler(feld) {
  const fehler = document.getElementById(feld.id + "-fehler");
  if (fehler) fehler.remove();
  feld.removeAttribute("aria-invalid");
  setzeBeschreibung(feld, feld.id + "-fehler", false);
}

// Prüft ein Feld nach seiner Regel. Die Regel gibt eine Fehlermeldung
// zurück oder "" (leer), wenn alles stimmt. Ergebnis: true = in Ordnung.
function pruefeFeld(regel) {
  const feld = document.getElementById(regel.id);
  const meldung = regel.pruefe(wertVon(feld), feld);
  if (meldung) {
    zeigeFehler(feld, meldung);
    return false;
  }
  entferneFehler(feld);
  return true;
}

// Prüft alle Felder eines Formulars. Gibt die Felder mit Fehlern zurück
// (leere Liste = alles richtig ausgefüllt).
function pruefeAlle(regeln) {
  return regeln.filter(function (regel) { return !pruefeFeld(regel); })
    .map(function (regel) { return document.getElementById(regel.id); });
}

// Wer ein falsch ausgefülltes Feld verbessert, sieht sofort, dass es jetzt passt:
// Felder MIT Fehlermeldung werden bei jeder Änderung neu geprüft.
function pruefeBeimTippen(formular, regeln) {
  function nachpruefen(ereignis) {
    const ziel = ereignis.target;
    const feld = ziel.type === "radio" ? ziel.closest("fieldset") : ziel;
    if (!feld || feld.getAttribute("aria-invalid") !== "true") return;
    const regel = regeln.find(function (r) { return r.id === feld.id; });
    if (regel) pruefeFeld(regel);
  }
  formular.addEventListener("input", nachpruefen);
  formular.addEventListener("change", nachpruefen);
}

// Setzt den Fokus auf das erste fehlerhafte Feld (bei einer Gruppe auf den ersten Knopf).
function fokusAufFehler(feld) {
  const ziel = feld.tagName === "FIELDSET" ? feld.querySelector("input") : feld;
  ziel.focus();
}

// Hinweis unten am Button: wie viele Felder noch fehlen (bei 0 verschwindet er).
function zeigeZusammenfassung(meldung, anzahl) {
  let text = "";
  if (anzahl === 1) text = "Bitte prüfen Sie Ihre Angaben: Ein Feld ist noch nicht richtig ausgefüllt.";
  if (anzahl > 1)   text = "Bitte prüfen Sie Ihre Angaben: " + anzahl + " Felder sind noch nicht richtig ausgefüllt.";
  // Nur ändern, wenn sich etwas ändert: sonst liest das Vorleseprogramm bei jedem Tastendruck vor
  if (meldung.textContent !== text) meldung.textContent = text;
}

// Richtet ein ganzes Formular ein. Beim Abschicken:
//   - Seite NICHT neu laden und nichts verschicken (preventDefault)
//   - alle Felder prüfen; bei Fehlern Hinweis zeigen und zum ersten Fehler springen
//   - ist alles richtig: die Funktion "beiErfolg" aufrufen (z. B. Bestätigung zeigen)
function richteFormularEin(formular, regeln, meldung, beiErfolg) {
  formular.addEventListener("submit", function (ereignis) {
    ereignis.preventDefault();
    const fehlerFelder = pruefeAlle(regeln);
    zeigeZusammenfassung(meldung, fehlerFelder.length);
    if (fehlerFelder.length > 0) {
      fokusAufFehler(fehlerFelder[0]);
      return;
    }
    beiErfolg();
  });

  // Felder mit Fehlermeldung beim Verbessern sofort neu prüfen …
  pruefeBeimTippen(formular, regeln);

  // … und danach die Zahl unten am Button anpassen (nur wenn dort schon ein Hinweis steht)
  function nachzaehlen() {
    if (meldung.textContent) zeigeZusammenfassung(meldung, formular.querySelectorAll('[aria-invalid="true"]').length);
  }
  formular.addEventListener("input", nachzaehlen);
  formular.addEventListener("change", nachzaehlen);
}
