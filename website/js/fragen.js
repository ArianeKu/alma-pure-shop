// js/fragen.js
// Skript der Seite fragen.html (Häufige Fragen).
// Seit Tag 56 stehen die Fragen nicht mehr fest im HTML, sondern kommen aus der
// Datenbank (Tabelle faq). Gepflegt werden sie im CMS: verwaltung.html, Karte
// "Inhalte: Häufige Fragen" (js/verwaltung-faq.js). Dieselben Fragen kennt auch der
// Chat-Assistent – es gibt nur noch EINE Stelle.
//
// Gezeigt werden nur veröffentlichte Fragen (aktiv = true). Wir fragen bewusst ohne
// Anmeldung (wie js/datenbank.js), dazu ausdrücklich nur aktive Zeilen: So sieht auch ein
// angemeldeter Admin hier nie einen Entwurf.
//
// Jede Frage wird ein <details>-Kasten wie bisher: Der Browser klappt ihn ohne eigenes
// Skript auf und zu (Tastatur und Vorleseprogramme inklusive).
// Texte aus der Datenbank nur mit textContent (nie als HTML).
//
// Antwortet die Datenbank nicht (oder nicht innerhalb von 8 Sekunden): Hinweis mit Link
// zum Kontaktformular. Der Rest der Seite (Menü, Warenkorb, Chat) funktioniert weiter.

const FRAGEN_WARTEZEIT_MS = 8000;

// Die drei Bereiche in fester Reihenfolge (gleiche Liste in js/verwaltung-faq.js)
const FRAGEN_BEREICHE = [
  { wert: "produkte",   name: "Produkte",               id: "produkte-titel" },
  { wert: "bestellung", name: "Bestellung und Versand", id: "versand-titel" },
  { wert: "demo_shop",  name: "Über diesen Demo-Shop",  id: "demo-titel" }
];

// Nur eigene Seiten werden verlinkt (dieselbe Regel prüft die Datenbank: faq_link_ziel_pruefen)
function istErlaubtesLinkziel(ziel) {
  return ["produkte.html", "philosophie.html", "kontakt.html", "datenschutz.html"].includes(ziel) ||
    /^produkt\.html\?id=[1-9][0-9]{0,3}$/.test(ziel);
}

async function holeFragen() {
  if (typeof supabase === "undefined") throw new Error("supabase-js wurde nicht geladen.");
  if (SUPABASE_PUBLISHABLE_KEY.startsWith("sb_secret_")) {
    throw new Error("In supabase-config.js steht ein Secret Key. Abgebrochen.");
  }
  // Ohne Anmeldung, nichts im Browser speichern
  const verbindung = supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  const abbruch = new AbortController();
  const zeitlimit = setTimeout(function () { abbruch.abort(); }, FRAGEN_WARTEZEIT_MS);
  try {
    const antwort = await verbindung.from("faq")
      .select("bereich, position, frage, antwort, link_ziel, link_text")
      .eq("aktiv", true)
      .order("position", { ascending: true })
      .abortSignal(abbruch.signal);
    if (antwort.error) throw antwort.error;
    return antwort.data;
  } finally {
    clearTimeout(zeitlimit);
  }
}

// Eine Frage als <details class="frage"> bauen
function baueFrage(zeile) {
  const kasten = document.createElement("details");
  kasten.className = "frage";

  const frage = document.createElement("summary");
  frage.textContent = zeile.frage;
  kasten.appendChild(frage);

  const antwort = document.createElement("div");
  antwort.className = "antwort";
  // Eine Leerzeile in der Antwort beginnt einen neuen Absatz
  zeile.antwort.split(/\n\s*\n/).forEach(function (absatz) {
    if (absatz.trim() === "") return;
    const p = document.createElement("p");
    p.textContent = absatz.trim();
    antwort.appendChild(p);
  });

  if (zeile.link_ziel && zeile.link_text && istErlaubtesLinkziel(zeile.link_ziel)) {
    const mehr = document.createElement("p");
    mehr.className = "mehr-dazu";
    mehr.appendChild(document.createTextNode("Mehr dazu: "));
    const link = document.createElement("a");
    link.href = zeile.link_ziel;
    link.textContent = zeile.link_text;
    mehr.appendChild(link);
    antwort.appendChild(mehr);
  }

  kasten.appendChild(antwort);
  return kasten;
}

function zeigeFragen(zeilen) {
  const ziel = document.getElementById("fragen-inhalt");
  ziel.textContent = "";

  let gezeigt = 0;
  FRAGEN_BEREICHE.forEach(function (bereich) {
    const fragen = zeilen.filter(function (z) { return z.bereich === bereich.wert; });
    if (fragen.length === 0) return;   // leeren Bereich gar nicht erst zeigen
    const titel = document.createElement("h2");
    titel.id = bereich.id;
    titel.textContent = bereich.name;
    ziel.appendChild(titel);
    fragen.forEach(function (z) { ziel.appendChild(baueFrage(z)); gezeigt++; });
  });

  if (gezeigt === 0) zeigeFragenHinweis("Gerade sind hier keine Fragen eingetragen.");
}

// Hinweis statt der Fragen (Datenbank antwortet nicht oder es gibt keine Fragen)
function zeigeFragenHinweis(satz) {
  const ziel = document.getElementById("fragen-inhalt");
  ziel.textContent = "";
  const kasten = document.createElement("div");
  kasten.className = "datenbank-hinweis";
  kasten.setAttribute("role", "status");
  const p = document.createElement("p");
  p.appendChild(document.createTextNode(satz + " Deine Frage beantworten wir gern über das "));
  const link = document.createElement("a");
  link.href = "kontakt.html";
  link.textContent = "Kontaktformular";
  p.appendChild(link);
  p.appendChild(document.createTextNode("."));
  kasten.appendChild(p);
  ziel.appendChild(kasten);
}

holeFragen()
  .then(zeigeFragen)
  .catch(function (fehler) {
    console.warn("Häufige Fragen konnten nicht geladen werden:", fehler);
    zeigeFragenHinweis("Die Fragen können gerade nicht geladen werden.");
  });
