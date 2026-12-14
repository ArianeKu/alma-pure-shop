// js/produkte.js
// Produktdaten von Alma Pure. Alle Angaben sind erfundene Testdaten (Demo-Shop).
//
// Seit der Anbindung an Supabase gilt: Name, Preis, Kurztext und die technischen Daten
// kommen aus der Datenbank (js/datenbank.js überschreibt sie hier beim Laden der Seite).
// Die Werte unten sind der gespeicherte Stand, falls die Datenbank nicht antwortet.
// Bild, Bildtext, Beschreibung, Anwendung, Inhaltsstoffe und Set-Inhalt stehen nur hier.
// bild = Pfad zum Produktfoto, alt = Bildbeschreibung für Screenreader (Barrierefreiheit).
// Preise stehen in CENT als ganze Zahl hier (2990 = 29,90 €), genau wie in der Datenbank.
// Gerechnet wird im ganzen Shop nur mit Cent: Ganze Zahlen rechnet der Computer immer
// exakt, Kommazahlen manchmal winzig daneben (0,1 + 0,2 = 0,30000000000000004).
// Erst für die Anzeige wird daraus "29,90 €" (siehe formatPreis unten).

const produkte = [
  {
    id: 1,
    bild: "bilder/produkte/reinigungsoel.webp",
    alt: "Sanftes Reinigungsöl, 100 ml, in Glasflasche mit Holzpipette",
    name: "Sanftes Reinigungsöl",
    kategorie: "Gesicht",
    groesse: "100 ml",
    preisCent: 2990,
    hauttyp: "alle Hauttypen",
    duftfrei: true,
    vegan: true,
    kurztext: "Mildes Öl zur täglichen Reinigung des Gesichts.",
    beschreibung: "Das Reinigungsöl löst Make-up, Sonnenschutz und Pflegereste mild und gründlich. Die Mischung aus Sonnenblumen-, Jojoba- und Mandelöl hinterlässt ein weiches, geschmeidiges Hautgefühl. Ein ruhiger Einstieg in die Abendroutine – ohne Mikroplastik, Parabene und synthetische Duftstoffe.",
    anwendung: "Auf die trockene Haut geben, sanft einmassieren und mit lauwarmem Wasser abspülen.",
    inhaltsstoffe: [
      { name: "Sonnenblumenöl", wofuer: "mildes Pflanzenöl, das Make-up und Pflegereste löst" },
      { name: "Jojobaöl", wofuer: "macht die Haut geschmeidig" },
      { name: "Mandelöl", wofuer: "pflanzliches Öl für ein weiches Hautgefühl" },
      { name: "Vitamin E (Tocopherol)", wofuer: "hält die Öle länger frisch" }
    ]
  },
  {
    id: 2,
    bild: "bilder/produkte/tagescreme-morgenlicht.webp",
    alt: "Tagescreme „Morgenlicht“, 50 ml, im Glastiegel mit Holzdeckel",
    name: "Tagescreme „Morgenlicht“",
    kategorie: "Gesicht",
    groesse: "50 ml",
    preisCent: 4490,
    hauttyp: "normale bis trockene Haut",
    duftfrei: true,
    vegan: true,
    kurztext: "Leichte Creme für den Morgen, die die Haut mit Feuchtigkeit versorgt.",
    beschreibung: "Eine leichte Creme für den Start in den Tag. Glycerin und Aloe vera spenden Feuchtigkeit, Sheabutter und Squalan pflegen die Haut geschmeidig. Die Creme zieht rasch ein und eignet sich gut als Grundlage unter Make-up.",
    anwendung: "Morgens nach der Reinigung auf Gesicht und Hals auftragen.",
    inhaltsstoffe: [
      { name: "Wasser", wofuer: "Grundlage der Creme" },
      { name: "Sheabutter", wofuer: "pflegt und macht die Haut geschmeidig" },
      { name: "Glycerin", wofuer: "bindet Feuchtigkeit" },
      { name: "Aloe-vera-Saft", wofuer: "spendet Feuchtigkeit" },
      { name: "Squalan", wofuer: "pflanzliches Pflegeöl für ein glattes Hautgefühl" }
    ]
  },
  {
    id: 3,
    bild: "bilder/produkte/nachtcreme-ruhe.webp",
    alt: "Nachtcreme „Ruhe“, 50 ml, im Glastiegel mit salbeigrünem Deckel",
    name: "Nachtcreme „Ruhe“",
    kategorie: "Gesicht",
    groesse: "50 ml",
    preisCent: 4890,
    hauttyp: "normale bis trockene Haut",
    duftfrei: true,
    vegan: true,
    kurztext: "Reichhaltige Creme für den Abend, die die Haut über Nacht pflegt.",
    beschreibung: "Eine reichhaltigere Pflege für den Abend. Sheabutter und Mandelöl pflegen die Haut über Nacht, Glycerin bindet Feuchtigkeit. Die Textur ist cremig und angenehm – gut für Haut, die abends etwas mehr Pflege mag.",
    anwendung: "Abends nach der Reinigung auf Gesicht und Hals auftragen.",
    inhaltsstoffe: [
      { name: "Wasser", wofuer: "Grundlage der Creme" },
      { name: "Sheabutter", wofuer: "pflegt und macht die Haut geschmeidig" },
      { name: "Mandelöl", wofuer: "pflanzliches Öl für ein weiches Hautgefühl" },
      { name: "Glycerin", wofuer: "bindet Feuchtigkeit" },
      { name: "Candelillawachs", wofuer: "pflanzliches Wachs, das der Creme ihre Konsistenz gibt" }
    ]
  },
  {
    id: 4,
    bild: "bilder/produkte/serum-feuchtigkeitsquelle.webp",
    alt: "Serum „Feuchtigkeitsquelle“, 30 ml, in kleiner Glasflasche mit goldener Pipette",
    name: "Serum „Feuchtigkeitsquelle“",
    kategorie: "Gesicht",
    groesse: "30 ml",
    preisCent: 4290,
    hauttyp: "alle Hauttypen",
    duftfrei: true,
    vegan: true,
    kurztext: "Leichtes Serum, das Feuchtigkeit spendet.",
    beschreibung: "Ein leichtes, wässriges Serum als zusätzliche Feuchtigkeitsschicht unter der Creme. Hyaluronsäure und Glycerin halten Feuchtigkeit in der Haut, Panthenol pflegt. Wenige Tropfen genügen, und das Serum lässt sich gut mit Tages- und Nachtcreme kombinieren.",
    anwendung: "Morgens und abends einige Tropfen auf das gereinigte Gesicht geben und sanft einklopfen, danach die Creme auftragen.",
    inhaltsstoffe: [
      { name: "Wasser", wofuer: "Grundlage des Serums" },
      { name: "Glycerin", wofuer: "bindet Feuchtigkeit" },
      { name: "Hyaluronsäure", wofuer: "hält Feuchtigkeit in der Haut" },
      { name: "Aloe-vera-Saft", wofuer: "spendet Feuchtigkeit" },
      { name: "Panthenol (Vitamin B5)", wofuer: "pflegt die Haut" }
    ]
  },
  {
    id: 5,
    bild: "bilder/produkte/augenpflege-klarblick.webp",
    alt: "Augenpflege „Klarblick“, 15 ml, in cremefarbener Tube mit salbeigrüner Kappe",
    name: "Augenpflege „Klarblick“",
    kategorie: "Augen",
    groesse: "15 ml",
    preisCent: 2990,
    hauttyp: "alle Hauttypen",
    duftfrei: true,
    vegan: true,
    kurztext: "Sanfte Pflege für die empfindliche Haut rund um die Augen.",
    beschreibung: "Die Haut rund um die Augen ist dünner als im übrigen Gesicht und mag eine besonders sanfte Pflege. Die leichte Textur mit Jojobaöl und Gurkenextrakt spendet Feuchtigkeit und fühlt sich angenehm frisch an. Bewusst ohne Duftstoffe.",
    anwendung: "Morgens und abends mit dem Ringfinger sanft um die Augen auftupfen.",
    inhaltsstoffe: [
      { name: "Wasser", wofuer: "Grundlage der Pflege" },
      { name: "Jojobaöl", wofuer: "macht die Haut geschmeidig" },
      { name: "Glycerin", wofuer: "bindet Feuchtigkeit" },
      { name: "Gurkenextrakt", wofuer: "spendet Feuchtigkeit und fühlt sich frisch an" },
      { name: "Squalan", wofuer: "pflanzliches Pflegeöl für ein glattes Hautgefühl" }
    ]
  },
  {
    id: 6,
    bild: "bilder/produkte/koerperoel-sanft.webp",
    alt: "Körperöl „Sanft“, 100 ml, in Glasflasche mit Pumpspender",
    name: "Körperöl „Sanft“",
    kategorie: "Körper",
    groesse: "100 ml",
    preisCent: 3290,
    hauttyp: "trockene Haut",
    duftfrei: true,
    vegan: true,
    kurztext: "Duftfreies Öl, das die Haut geschmeidig pflegt.",
    beschreibung: "Ein duftfreies Pflegeöl für den ganzen Körper. Auf die noch feuchte Haut gegeben, verteilt es sich leicht und hinterlässt ein weiches, geschmeidiges Hautgefühl. Besonders angenehm für trockene Haut, etwa in den Wintermonaten.",
    anwendung: "Nach dem Duschen auf die leicht feuchte Haut geben und einmassieren.",
    inhaltsstoffe: [
      { name: "Sonnenblumenöl", wofuer: "mildes Pflanzenöl, das die Haut geschmeidig pflegt" },
      { name: "Mandelöl", wofuer: "pflanzliches Öl für ein weiches Hautgefühl" },
      { name: "Jojobaöl", wofuer: "macht die Haut geschmeidig" },
      { name: "Vitamin E (Tocopherol)", wofuer: "hält die Öle länger frisch" }
    ]
  },
  {
    id: 7,
    bild: "bilder/produkte/set-basis-routine.webp",
    alt: "Set „Basis-Routine“: Reinigungsöl, Tagescreme und Nachtcreme mit Set-Karte",
    name: "Set „Basis-Routine“",
    kategorie: "Sets",
    groesse: "3 Produkte",
    preisCent: 9999,
    altPreisCent: 12370,         // Summe der Einzelpreise in Cent (Nr. 1 + 2 + 3)
    enthaelt: [1, 2, 3],         // IDs der Produkte im Set
    hauttyp: "normale bis trockene Haut",
    duftfrei: true,
    vegan: true,
    kurztext: "Reinigungsöl, Tagescreme und Nachtcreme als Einstieg in eine einfache Pflegeroutine.",
    beschreibung: "Drei aufeinander abgestimmte Produkte für eine einfache Routine: am Abend reinigen und reichhaltig pflegen, am Morgen leicht pflegen. Das Set eignet sich gut, wenn du Alma Pure in Ruhe kennenlernen möchtest. Alle drei Produkte sind vegan und ohne Duftstoffe.",
    anwendung: "Reinigungsöl und Nachtcreme am Abend, Tagescreme am Morgen verwenden."
  }
];

// true = "In den Warenkorb" und "Bestellen" sind gesperrt.
// js/datenbank.js setzt das auf true, wenn die Datenbank nicht antwortet.
let bestellenGesperrt = false;

// Hilfsfunktion: macht aus 2990 Cent den Text "29,90 €".
// Nur HIER wird durch 100 geteilt, und nur für die Anzeige, nie zum Weiterrechnen.
function formatPreis(cent) {
  return (cent / 100).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
}

// Hilfsfunktion: Grundpreis = Preis pro 100 ml, z. B. "89,80 € / 100 ml".
// In Deutschland muss er neben dem Preis stehen, wenn Ware nach Menge verkauft wird.
// Bei Sets aus verschiedenen Produkten entfällt er: dann kommt ein leerer Text zurück.
// Math.round rundet auf ganze Cent (bei 30 ml: 4290 × 100 / 30 = 14300 Cent).
function grundpreisText(p) {
  if (!p.groesse.endsWith(" ml")) return "";
  const milliliter = parseFloat(p.groesse);          // "50 ml" -> 50
  return formatPreis(Math.round(p.preisCent * 100 / milliliter)) + " / 100 ml";
}

// Hilfsfunktion: sucht ein Produkt anhand seiner Nummer (id)
function findeProdukt(id) {
  return produkte.find(function (p) { return p.id === Number(id); });
}

// Hilfsfunktion: baut aus EINEM Produkt den HTML-Text einer Produktkarte.
// sofortLaden = true: Bild lädt gleich (für Karten, die beim Öffnen schon sichtbar sind).
// Sonst lädt der Browser das Bild erst, wenn man in seine Nähe scrollt (loading="lazy").
function erzeugeKarte(p, sofortLaden) {
  const ladeArt = sofortLaden ? "eager" : "lazy";

  // Beim Set zeigen wir den alten Preis durchgestrichen, bei den anderen Größe und Grundpreis
  let preisText;
  if (p.altPreisCent) {
    preisText = formatPreis(p.preisCent) + ' <span style="font-weight:normal">statt <s>' + formatPreis(p.altPreisCent) + '</s></span>';
  } else {
    preisText = formatPreis(p.preisCent) + ' <span style="font-weight:normal">· ' + p.groesse + '</span>' +
      '<span class="grundpreis">(' + grundpreisText(p) + ')</span>';
  }
  // Pflichtangabe bei jedem Preis (auch beim Set): Mehrwertsteuer enthalten, Versand kommt dazu.
  // "Versand" führt zu den Versandkosten auf der Seite Häufige Fragen.
  preisText += '<span class="preis-hinweis">inkl. MwSt., zzgl. <a href="fragen.html#versand-titel">Versand</a></span>';

  return `
    <article class="karte">
      <div class="karte-bild">
        <img src="${p.bild}" alt="${p.alt}" width="1200" height="1200" loading="${ladeArt}">
        <span class="ki-etikett">KI-generiert</span>
      </div>
      <div class="karte-text">
        <span class="kategorie">${p.kategorie}</span>
        <h3>${p.name}</h3>
        <p class="preis">${preisText}</p>
        <div class="karte-aktionen">
          <button type="button" class="button karte-warenkorb" data-id="${p.id}" aria-label="${p.name} in den Warenkorb legen" ${bestellenGesperrt ? "disabled" : ""}>In den Warenkorb</button>
          <a class="button hell" href="produkt.html?id=${p.id}">Ansehen</a>
          <p class="karte-meldung" role="status"></p>
        </div>
      </div>
    </article>`;
}

// Hilfsfunktion: füllt einen Bereich der Seite (per id) mit Karten für die übergebenen Produkte.
// anzahlSofort (freiwillig): so viele Karten am Anfang laden ihr Bild sofort, der Rest verzögert.
// Ohne Angabe laden alle Bilder verzögert (z. B. Bestseller weiter unten auf der Startseite).
function zeigeKarten(containerId, liste, anzahlSofort) {
  const container = document.getElementById(containerId);
  if (!container) return;   // Seite hat diesen Bereich nicht: nichts tun
  const sofort = anzahlSofort || 0;
  container.innerHTML = liste.map(function (p, nummer) {
    return erzeugeKarte(p, nummer < sofort);
  }).join("");
}
