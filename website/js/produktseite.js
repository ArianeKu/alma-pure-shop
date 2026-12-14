// js/produktseite.js
// Skript der Seite produkt.html: zeigt EIN Produkt (Nummer in der Adresse: produkt.html?id=4).
// (Stand früher direkt im HTML. Wegen der Content-Security-Policy liegen
//  Skripte jetzt nur noch in eigenen Dateien.)
// Braucht vorher: produkte.js, warenkorb.js, datenbank.js
// Nutzt, falls vorhanden: tracking.js (zaehleEreignis, holeTestVariante für den A/B-Test)

const bereich = document.getElementById("produkt-detail");

// SEO (Tag 56): Adresse des Live-Shops. Daraus wird die "echte Adresse" (canonical) je Produkt.
// Dieselbe Adresse steht in den canonical-Zeilen der anderen Seiten und in sitemap.xml.
const SHOP_ADRESSE = "https://arianeku.github.io/alma-pure-shop/";

// Setzt eine Angabe im <head> (z. B. <meta name="description" content="…">).
// Gibt es sie schon, wird nur der Wert geändert, sonst wird sie angelegt.
// setAttribute statt innerHTML: Der Text bleibt reiner Text.
function setzeKopfAngabe(tag, schluessel, name, wertAttribut, wert) {
  let element = document.head.querySelector(tag + "[" + schluessel + '="' + name + '"]');
  if (!element) {
    element = document.createElement(tag);
    element.setAttribute(schluessel, name);
    document.head.appendChild(element);
  }
  element.setAttribute(wertAttribut, wert);
}

// Solange die Datenbank noch nicht geantwortet hat
bereich.innerHTML = '<p class="lade-hinweis">Produkt wird geladen …</p>';

// A/B-Test (ab-test.md): Welche Fassung zeigt diese Seite? "a" = wie bisher,
// "b" = mit Versandvorteil unter dem Button. Die Antwort kommt aus tracking.js
// (ohne Einwilligung und für den Admin immer "a"). Fehlt tracking.js: "a".
// Wird gleichzeitig mit den Produktdaten erfragt, damit nichts länger dauert.
const testVariante = typeof holeTestVariante === "function"
  ? holeTestVariante()
  : Promise.resolve("a");

// Erst weitermachen, wenn die Produktdaten da sind (aus der Datenbank oder der
// gespeicherte Stand) und feststeht, welche Fassung gezeigt wird. So erscheint die
// Seite gleich in der richtigen Fassung und springt nicht.
Promise.all([produkteBereit, testVariante]).then(function (antworten) {
  const variante = antworten[1];

  // 1) Welches Produkt? Die Nummer steht in der Adresse: produkt.html?id=4
  //    Ist das Produkt nicht (mehr) aktiv, findet findeProdukt es nicht.
  const adressParameter = new URLSearchParams(window.location.search);
  const produkt = findeProdukt(adressParameter.get("id"));

  if (!produkt) {
    // 2a) Nummer fehlt oder gibt es nicht: freundliche Meldung statt leerer Seite
    document.title = "Produkt nicht gefunden – Alma Pure (Demo-Shop)";
    setzeKopfAngabe("meta", "name", "robots", "content", "noindex");   // SEO: leere Seite nicht aufnehmen
    bereich.innerHTML = `
      <div>
        <h1>Produkt nicht gefunden</h1>
        <p>Dieses Produkt gibt es leider nicht oder nicht mehr. Schaue gern in unsere <a href="produkte.html">Produktübersicht</a>.</p>
      </div>`;
    return;
  }

  // 2b) Produkt gefunden: Seitentitel und Brotkrumen setzen, dann Inhalt aufbauen
  document.title = produkt.name + " – Alma Pure (Demo-Shop)";
  document.getElementById("brotkrumen-produkt").textContent = produkt.name;

  // SEO (Tag 56): eigene Beschreibung und eigene "echte Adresse" (canonical) je Produkt.
  // Suchmaschinen wie Google führen dieses Skript aus und lesen danach die Angaben im <head>.
  setzeKopfAngabe("meta", "name", "description", "content",
    produkt.name + " (" + produkt.groesse + "): " + produkt.kurztext + " Alma Pure ist ein fiktiver Demo-Shop.");
  setzeKopfAngabe("link", "rel", "canonical", "href", SHOP_ADRESSE + "produkt.html?id=" + produkt.id);

  // Preis (beim Set mit durchgestrichenem Preis und Ersparnis)
  let preisHtml = formatPreis(produkt.preisCent);
  if (produkt.altPreisCent) {
    preisHtml += ' <span class="alt">statt <s>' + formatPreis(produkt.altPreisCent) + '</s></span>';
  }
  let ersparnis;
  if (produkt.altPreisCent) {
    ersparnis = '<p class="produkt-hinweis">Du sparst ' + formatPreis(produkt.altPreisCent - produkt.preisCent) + ' gegenüber dem Einzelkauf.</p>';
  } else if (produkt.enthaelt) {
    ersparnis = "";   // Set ohne Vergleichspreis (ein Teil ist nicht mehr erhältlich)
  } else {
    ersparnis = '<p class="produkt-hinweis">Inhalt: ' + produkt.groesse + ' (' + grundpreisText(produkt) + ')</p>';
  }

  // Eigenschaften als kleine Kennzeichen
  let eigenschaften = "<li>" + produkt.kategorie + "</li>";
  if (produkt.vegan) eigenschaften += "<li>Vegan</li>";
  if (produkt.duftfrei) eigenschaften += "<li>Duftfrei</li>";

  // Technische Daten als übersichtliche Liste (Begriff : Wert)
  const produktdaten =
    '<dt>Inhalt</dt><dd>' + produkt.groesse + '</dd>' +
    '<dt>Kategorie</dt><dd>' + produkt.kategorie + '</dd>' +
    '<dt>Geeignet für</dt><dd>' + produkt.hauttyp + '</dd>' +
    '<dt>Vegan</dt><dd>' + (produkt.vegan ? 'ja' : 'nein') + '</dd>' +
    '<dt>Duftstoffe</dt><dd>' + (produkt.duftfrei ? 'ohne Duftstoffe' : 'mit Duftstoffen') + '</dd>';

  // Beim Set: Liste der enthaltenen Produkte. Sonst: Inhaltsstoffe mit Erklärung.
  let inhaltHtml;
  if (produkt.enthaelt) {
    const eintraege = produkt.enthaelt
      .map(findeProdukt)
      .filter(Boolean)          // nicht mehr erhältliche Produkte weglassen
      .map(function (einzel) {
        return '<li><a href="produkt.html?id=' + einzel.id + '">' + einzel.name + '</a> · ' + einzel.groesse + '</li>';
      }).join("");
    inhaltHtml = '<h2>Das Set enthält</h2><ul class="set-liste">' + eintraege + '</ul>';
  } else {
    const eintraege = produkt.inhaltsstoffe.map(function (i) {
      return '<dt>' + i.name + '</dt><dd>' + i.wofuer + '</dd>';
    }).join("");
    inhaltHtml = '<h2>Inhaltsstoffe</h2><dl class="inhaltsstoffe">' + eintraege + '</dl>' +
      '<p class="testdaten-hinweis">Hinweis: Die Inhaltsstoffe sind vereinfachte Testdaten dieses Demo-Shops und keine echten INCI-Angaben.</p>';
  }

  // Antwortet die Datenbank nicht, wird der Button gesperrt (disabled)
  const gesperrt = bestellenGesperrt ? "disabled" : "";

  // A/B-Test, Fassung B: Versandvorteil direkt unter dem Button (eine einzige Änderung).
  // Betrag aus warenkorb.js, damit er immer zur echten Grenze passt.
  const versandVorteil = variante === "b"
    ? '<p class="versand-vorteil">Ab ' + formatPreis(VERSANDKOSTENFREI_AB_CENT) +
      ' versandkostenfrei · Lieferung in 2–4&nbsp;Werktagen</p>'   // &nbsp;: "2–4" und "Werktagen" nicht trennen
    : "";

  bereich.innerHTML = `
    <div class="produkt-bild">
      <img src="${produkt.bild}" alt="${produkt.alt}" width="1200" height="1200">
      <span class="ki-etikett">KI-generiert</span>
    </div>
    <div class="produkt-info">
      <span class="kategorie">${produkt.kategorie}</span>
      <h1>${produkt.name}</h1>
      <p class="produkt-kurztext">${produkt.kurztext}</p>
      <p class="produkt-preis">${preisHtml}</p>
      <p class="preis-zusatz">inkl. MwSt., zzgl. <a href="#versand">Versand</a></p>
      ${ersparnis}
      <ul class="eigenschaften">${eigenschaften}</ul>
      <button type="button" class="button button-gross" id="in-den-warenkorb" data-id="${produkt.id}" ${gesperrt}>In den Warenkorb</button>
      ${versandVorteil}
      <p class="warenkorb-meldung" id="warenkorb-meldung" role="status"></p>

      <div class="versand-box" id="versand">
        <h2>Versand und Rückgabe</h2>
        <dl>
          <dt>Versandkosten</dt><dd>${formatPreis(VERSANDKOSTEN_CENT)}, ab ${formatPreis(VERSANDKOSTENFREI_AB_CENT)} Bestellwert versandkostenfrei</dd>
          <dt>Lieferzeit</dt><dd>2–4 Werktage innerhalb Deutschlands</dd>
          <dt>Rückgabe</dt><dd>14 Tage Widerrufsrecht ab Erhalt der Ware</dd>
        </dl>
        <p class="versand-demo">Beispielangaben: In diesem Demo-Shop wird nichts verschickt.</p>
      </div>

      <h2>Beschreibung</h2>
      <p>${produkt.beschreibung}</p>
      <h2>Anwendung</h2>
      <p>${produkt.anwendung}</p>
      <h2>Produktdetails</h2>
      <dl class="produktdaten">${produktdaten}</dl>
      ${inhaltHtml}
    </div>`;

  // Statistik (js/tracking.js): Produkt wurde angesehen, mit Preis in Cent.
  // Ob gezählt werden darf, prüft tracking.js.
  if (typeof zaehleEreignis === "function") {
    zaehleEreignis("view_item", { produktId: produkt.id, wertCent: produkt.preisCent });
  }

  // Produkt in den Warenkorb legen und Rückmeldung zeigen.
  // Gibt true zurück, wenn es geklappt hat (wird vom großen Button und von der Handy-Leiste genutzt).
  const meldung = document.getElementById("warenkorb-meldung");
  function legeInWarenkorb() {
    if (bestellenGesperrt) return false;   // Sicherheitsnetz, die Buttons sind dann ohnehin gesperrt
    // fuegeHinzu meldet false, wenn schon die Höchstmenge (10) im Warenkorb liegt
    if (fuegeHinzu(produkt.id)) {
      meldung.innerHTML = "Zum Warenkorb hinzugefügt. <a href=\"warenkorb.html\">Warenkorb ansehen</a>";
      return true;
    }
    meldung.innerHTML = "Du hast bereits die Höchstmenge von " + HOECHSTMENGE + " Stück im Warenkorb. <a href=\"warenkorb.html\">Warenkorb ansehen</a>";
    return false;
  }
  document.getElementById("in-den-warenkorb").addEventListener("click", legeInWarenkorb);

  // 3) Kleine Leiste fürs Handy (Aussehen: css/style.css, Abschnitt 19).
  //    Sie hängt direkt unter dem festen Kopfbereich und erscheint erst,
  //    wenn das große Produktbild aus dem Bildschirm gescrollt ist.
  //    "hidden" = grundsätzlich versteckt. Nur die Handy-Regel in style.css holt sie hervor.
  //    So bleibt sie auch dann unsichtbar, wenn ein Browser noch eine alte style.css zwischengespeichert hat.
  const kopfbereich = document.querySelector(".kopfbereich");
  kopfbereich.insertAdjacentHTML("beforeend", `
    <div class="mini-leiste" id="mini-leiste" hidden>
      <img src="${produkt.bild}" alt="" width="48" height="48">
      <p class="mini-text">
        <span class="mini-name">${produkt.name}</span>
        <span class="mini-preis">${formatPreis(produkt.preisCent)}</span>
      </p>
      <button type="button" class="button mini-button" aria-label="${produkt.name} in den Warenkorb legen" ${gesperrt}>In den Warenkorb</button>
    </div>`);

  const miniLeiste = document.getElementById("mini-leiste");
  const miniButton = miniLeiste.querySelector(".mini-button");
  const grossesBild = bereich.querySelector(".produkt-bild");

  // Ist die Unterkante des großen Bildes schon hinter dem Kopfbereich verschwunden? Dann Leiste zeigen.
  function pruefeMiniLeiste() {
    const bildIstWeg = grossesBild.getBoundingClientRect().bottom < kopfbereich.offsetHeight;
    miniLeiste.classList.toggle("sichtbar", bildIstWeg);
  }
  window.addEventListener("scroll", pruefeMiniLeiste);
  window.addEventListener("resize", pruefeMiniLeiste);
  pruefeMiniLeiste();

  // Klick in der Leiste: gleiche Funktion wie der große Button, dazu kurz "Hinzugefügt" im Button
  miniButton.addEventListener("click", function () {
    miniButton.textContent = legeInWarenkorb() ? "Hinzugefügt" : "Höchstmenge";
    setTimeout(function () { miniButton.textContent = "In den Warenkorb"; }, 2000);
  });
});
