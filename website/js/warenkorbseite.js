// js/warenkorbseite.js
// Skript der Seite warenkorb.html: zeigt den Warenkorb mit Mengen, Summen und Versand.
// (Stand früher direkt im HTML. Wegen der Content-Security-Policy liegen
//  Skripte jetzt nur noch in eigenen Dateien.)
// Braucht vorher: produkte.js, warenkorb.js, datenbank.js
// Die Preise kommen aus der Datenbank (über datenbank.js), nicht mehr fest aus produkte.js.

const bereich = document.getElementById("warenkorb-inhalt");

// Baut den ganzen Warenkorb neu auf (leer oder mit Produkten)
function zeigeWarenkorb() {
  // Nur Einträge, deren Produkt es (noch) gibt. Nicht mehr aktive Produkte findet findeProdukt nicht.
  const alleEintraege = ladeWarenkorb();
  const eintraege = alleEintraege.filter(function (e) { return findeProdukt(e.id); });
  const nichtMehrDa = alleEintraege.length - eintraege.length;
  const nichtMehrDaHinweis = nichtMehrDa > 0
    ? '<p class="wk-hinweis">' + (nichtMehrDa === 1 ? "Ein Produkt" : nichtMehrDa + " Produkte") +
      ' aus deinem Warenkorb ' + (nichtMehrDa === 1 ? "ist" : "sind") + ' nicht mehr erhältlich und ' +
      (nichtMehrDa === 1 ? "wird" : "werden") + ' nicht berechnet.</p>'
    : "";

  if (eintraege.length === 0) {
    bereich.innerHTML = `
      <div class="wk-leer">
        <h2>Dein Warenkorb ist leer</h2>
        ${nichtMehrDaHinweis}
        <p>Stöbere in Ruhe in unseren Produkten.</p>
        <a class="button" href="produkte.html">Zu den Produkten</a>
      </div>`;
    return;
  }

  const zeilen = eintraege.map(function (e) {
    const p = findeProdukt(e.id);
    return `
      <li class="wk-zeile">
        <div class="wk-name">
          <a href="produkt.html?id=${p.id}">${p.name}</a>
          <span class="wk-klein">${p.groesse}</span>
        </div>
        <div class="wk-preis"><span class="wk-label">Preis: </span>${formatPreis(p.preisCent)}</div>
        <div class="wk-menge" role="group" aria-label="Menge für ${p.name}">
          <!-- Bei 1 ist "−" gesperrt, bei 10 ist "+" gesperrt (disabled) -->
          <button type="button" class="menge-button" data-aktion="weniger" data-id="${p.id}" aria-label="Eine Einheit weniger: ${p.name}" ${e.menge <= 1 ? "disabled" : ""}>−</button>
          <span class="menge-zahl" aria-live="polite">${e.menge}</span>
          <button type="button" class="menge-button" data-aktion="mehr" data-id="${p.id}" aria-label="Eine Einheit mehr: ${p.name}" ${e.menge >= HOECHSTMENGE ? "disabled" : ""}>+</button>
          ${e.menge >= HOECHSTMENGE ? '<span class="wk-klein wk-grenze">Höchstmenge erreicht</span>' : ""}
        </div>
        <div class="wk-summe"><span class="wk-label">Summe: </span>${formatPreis(p.preisCent * e.menge)}</div>
        <button type="button" class="wk-entfernen" data-aktion="entfernen" data-id="${p.id}" aria-label="${p.name} entfernen">Entfernen</button>
      </li>`;
  }).join("");

  // Rechnung: Warenwert + Versand = Gesamtsumme (alle drei in Cent, formatPreis zeigt sie in Euro)
  const warenwert = berechneSumme();
  const versand = berechneVersand(warenwert);
  const gesamt = warenwert + versand;

  // Hinweis, wie viel bis zur kostenlosen Lieferung fehlt (oder dass sie schon erreicht ist)
  const versandHinweis = versand > 0
    ? 'Noch ' + formatPreis(VERSANDKOSTENFREI_AB_CENT - warenwert) + ' bis zur kostenlosen Lieferung.'
    : 'Deine Lieferung ist versandkostenfrei.';

  // Weiter zur Kasse. Antwortet die Datenbank nicht, ist der Weg gesperrt:
  // ein grauer Text statt eines Links (aria-disabled sagt Screenreadern "nicht verfügbar").
  const zurKasse = bestellenGesperrt
    ? '<span class="button gesperrt" aria-disabled="true">Zur Kasse</span>' +
      '<p class="wk-hinweis">Bestellen ist im Moment nicht möglich.</p>'
    : '<a class="button" href="kasse.html">Zur Kasse</a>';

  bereich.innerHTML = `
    ${nichtMehrDaHinweis}
    <ul class="wk-liste">${zeilen}</ul>
    <div class="wk-gesamt">
      <p class="wk-rechnung-zeile"><span>Zwischensumme</span> <span>${formatPreis(warenwert)}</span></p>
      <p class="wk-rechnung-zeile"><span>Versand</span> <span>${versand > 0 ? formatPreis(versand) : "kostenlos"}</span></p>
      <p class="wk-versand-hinweis">${versandHinweis}</p>
      <p class="wk-gesamt-zeile"><span>Gesamtsumme</span> <strong>${formatPreis(gesamt)}</strong></p>
      <p class="wk-hinweis">inkl. MwSt. Demo-Shop: Es wird nichts verschickt und nichts bezahlt.</p>
      <!-- Weiter zur Kasse: Dort folgen Name, Adresse und Zahlungsart (kasse.html) -->
      ${zurKasse}
    </div>`;
}

// Ein einziger Klick-Lauscher für alle Buttons im Bereich ("Event Delegation").
// Welcher Button gedrückt wurde, steht in data-aktion und data-id.
bereich.addEventListener("click", function (ereignis) {
  const button = ereignis.target.closest("button");
  if (!button) return;

  const aktion = button.dataset.aktion;
  const id = Number(button.dataset.id);
  if (!aktion) return;

  const eintrag = ladeWarenkorb().find(function (e) { return e.id === id; });
  if (aktion === "mehr")     setzeMenge(id, eintrag.menge + 1);
  if (aktion === "weniger")  setzeMenge(id, eintrag.menge - 1);
  if (aktion === "entfernen") entferneProdukt(id);

  zeigeWarenkorb();

  // Der Bereich wurde neu gebaut: Fokus zurückgeben, damit Tastatur-Nutzerinnen nicht "verloren gehen".
  // Ist der gleiche Button jetzt gesperrt (Menge 1 oder 10), nehmen wir den anderen Mengen-Button.
  const gleicherButton = bereich.querySelector('[data-aktion="' + aktion + '"][data-id="' + id + '"]:not([disabled])');
  const andererButton = bereich.querySelector('.menge-button[data-id="' + id + '"]:not([disabled])');
  (gleicherButton || andererButton || document.getElementById("seitentitel")).focus();
});

// Statistik (js/tracking.js): Warenkorb wurde angesehen. Nur beim ersten Anzeigen
// (nicht nach "+" oder "−") und nur, wenn etwas drin ist. Gezählt werden die
// Stückzahl und der Warenwert OHNE Versand. Ob gezählt werden darf, prüft tracking.js.
function zaehleWarenkorbAnsicht() {
  if (typeof zaehleEreignis !== "function") return;
  const anzahl = ladeWarenkorb()
    .filter(function (e) { return findeProdukt(e.id); })
    .reduce(function (summe, e) { return summe + e.menge; }, 0);
  if (anzahl === 0) return;
  zaehleEreignis("view_cart", { anzahlArtikel: anzahl, wertCent: berechneSumme() });
}

// Start: erst Ladehinweis, dann den Warenkorb zeigen, sobald die Preise da sind
bereich.innerHTML = '<p class="lade-hinweis">Warenkorb wird geladen …</p>';
produkteBereit.then(function () {
  zeigeWarenkorb();
  zaehleWarenkorbAnsicht();
});
