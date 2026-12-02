// js/app.js
// Allgemeine Skripte von Alma Pure, die auf allen Seiten geladen werden.
// Wird als LETZTES Skript eingebunden (nach produkte.js und warenkorb.js).


// ===== 1. Menü-Button für das Handy =====
// Auf schmalen Bildschirmen ist die Navigation eingeklappt.
// Ein Klick auf "Menü" klappt sie auf, ein zweiter Klick wieder zu.
// Ob sie offen ist, steht im Attribut aria-expanded ("true" oder "false").
// So erfahren auch Screenreader (Vorleseprogramme), ob das Menü offen ist.

const menueButton = document.querySelector(".menue-button");
const hauptmenue = document.getElementById("hauptmenue");

// Menü öffnen (true) oder schließen (false)
function setzeMenue(offen) {
  menueButton.setAttribute("aria-expanded", offen ? "true" : "false");
  hauptmenue.classList.toggle("offen", offen);
}

// Nur weitermachen, wenn es Button und Navigation auf der Seite gibt
if (menueButton && hauptmenue) {
  // Dem CSS sagen: JavaScript läuft, das Menü darf eingeklappt werden
  menueButton.closest("header").classList.add("menue-bereit");

  // Klick (oder Enter/Leertaste, das kann ein echter Button von selbst)
  menueButton.addEventListener("click", function () {
    const istOffen = menueButton.getAttribute("aria-expanded") === "true";
    setzeMenue(!istOffen);   // umschalten: offen wird zu, zu wird offen
  });

  // Taste Escape schließt das offene Menü und setzt den Fokus zurück auf den Button
  document.addEventListener("keydown", function (ereignis) {
    if (ereignis.key === "Escape" && menueButton.getAttribute("aria-expanded") === "true") {
      setzeMenue(false);
      menueButton.focus();
    }
  });
}


// ===== 2. Bestseller auf der Startseite =====
// Nur auf Seiten mit dem Bereich "bestseller-grid" (also der Startseite).
// Die Funktionen zeigeKarten und findeProdukt stehen in js/produkte.js.
// Die Daten kommen aus der Datenbank: Erst warten (produkteBereit, js/datenbank.js), dann zeigen.
if (document.getElementById("bestseller-grid")) {
  document.getElementById("bestseller-grid").innerHTML = '<p class="lade-hinweis">Produkte werden geladen …</p>';
  produkteBereit.then(function () {
    // Produkte mit diesen Nummern anzeigen (1, 2, 4 und das Set 7).
    // filter(Boolean) lässt Produkte weg, die nicht (mehr) aktiv sind.
    const bestsellerIds = [1, 2, 4, 7];
    zeigeKarten("bestseller-grid", bestsellerIds.map(findeProdukt).filter(Boolean));
  });
}


// ===== 3. "In den Warenkorb" direkt auf den Produktkarten =====
// Ein einziger Klick-Lauscher für die ganze Seite ("Event Delegation").
// Er reagiert nur auf Buttons mit der Klasse "karte-warenkorb".
// So funktioniert er auf der Startseite und in der Produktübersicht,
// auch für Karten, die erst später (z. B. nach dem Filtern) erzeugt werden.
document.addEventListener("click", function (ereignis) {
  const button = ereignis.target.closest(".karte-warenkorb");
  if (!button) return;

  const meldung = button.closest(".karte").querySelector(".karte-meldung");
  if (fuegeHinzu(button.dataset.id)) {
    meldung.textContent = "Zum Warenkorb hinzugefügt.";
  } else {
    meldung.textContent = "Höchstmenge von " + HOECHSTMENGE + " Stück erreicht.";
  }
});
