// js/produktuebersicht.js
// Skript der Seite produkte.html: Filter-Buttons und Produktkarten.
// (Stand früher direkt im HTML. Wegen der Content-Security-Policy liegen
//  Skripte jetzt nur noch in eigenen Dateien.)
// Braucht vorher: produkte.js, warenkorb.js, datenbank.js

const filterLeiste = document.getElementById("filter-leiste");
const filterAnzahl = document.getElementById("filter-anzahl");

// Solange die Datenbank noch nicht geantwortet hat
document.getElementById("produkt-grid").innerHTML = '<p class="lade-hinweis">Produkte werden geladen …</p>';

// Erst weitermachen, wenn die Produktdaten da sind (aus der Datenbank oder der gespeicherte Stand)
produkteBereit.then(function () {

  // 1) Kategorien aus der Produktliste holen (jede nur einmal) und "Alle" vorne anstellen
  const kategorien = ["Alle"];
  produkte.forEach(function (p) {
    if (!kategorien.includes(p.kategorie)) kategorien.push(p.kategorie);
  });

  // 2) Zeigt die Produkte einer Kategorie und markiert den passenden Button
  function zeigeKategorie(kategorie) {
    const treffer = (kategorie === "Alle")
      ? produkte
      : produkte.filter(function (p) { return p.kategorie === kategorie; });

    // Die ersten 3 Karten sind beim Öffnen sichtbar: deren Bilder sofort laden, den Rest verzögert
    zeigeKarten("produkt-grid", treffer, 3);
    filterAnzahl.textContent = treffer.length === 1 ? "1 Produkt" : treffer.length + " Produkte";

    filterLeiste.querySelectorAll("button").forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.kategorie === kategorie ? "true" : "false");
    });
  }

  // 3) Für jede Kategorie einen Button bauen
  kategorien.forEach(function (kategorie) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "filter-button";
    button.textContent = kategorie;
    button.dataset.kategorie = kategorie;
    button.addEventListener("click", function () { zeigeKategorie(kategorie); });
    filterLeiste.appendChild(button);
  });

  // 4) Beim Öffnen der Seite zuerst alle Produkte zeigen
  zeigeKategorie("Alle");
});
