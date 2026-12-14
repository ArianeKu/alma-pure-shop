// js/datenbank.js
// Holt die aktuellen Produktdaten aus der Supabase-Datenbank (Tabelle "produkte").
//
// Einbinden NACH: produkte.js, vendor/supabase-js-2.119.0.js, supabase-config.js
// und VOR dem Skript der jeweiligen Seite.
//
// Was kommt aus der Datenbank?  Name, Preis, Kurztext und die technischen Daten
//                               (Kategorie, Inhalt in ml, Hauttyp, vegan, duftfrei).
//                               Nur aktive Produkte.
// Was bleibt in produkte.js?    Bild, Bildtext, Beschreibung, Anwendung,
//                               Inhaltsstoffe und welche Produkte im Set stecken.
//
// Antwortet die Datenbank nicht (oder nicht innerhalb von 8 Sekunden), zeigt die
// Seite den gespeicherten Stand aus produkte.js mit einem Hinweis, und
// "In den Warenkorb" sowie "Bestellen" werden gesperrt (bestellenGesperrt = true).
//
// Die Seiten-Skripte warten so auf die Daten:
//   produkteBereit.then(function () { … Produkte anzeigen … });


// So lange warten wir höchstens auf die Datenbank
const WARTEZEIT_MS = 8000;

// In der Datenbank steht die Kategorie klein und ohne Umlaut, auf der Seite schön geschrieben
const KATEGORIE_NAMEN = { gesicht: "Gesicht", augen: "Augen", koerper: "Körper", sets: "Sets" };


// 1) Fragt die Datenbank. Gibt die Liste der aktiven Produkte zurück
//    oder "wirft" einen Fehler, wenn etwas schiefgeht.
//    async/await: "warte auf die Antwort, ohne dass die Seite einfriert".
async function holeProdukteAusDatenbank() {
  if (typeof supabase === "undefined") {
    throw new Error("supabase-js wurde nicht geladen.");
  }
  // Sicherheitsbremse: Ein Secret Key hat in der Website nichts zu suchen
  if (SUPABASE_PUBLISHABLE_KEY.startsWith("sb_secret_")) {
    throw new Error("In supabase-config.js steht ein Secret Key. Abgebrochen.");
  }

  // Verbindung herstellen. persistSession: false = nichts im Browser speichern
  // (es gibt noch keinen Login).
  const verbindung = supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  // Zeitlimit: Nach 8 Sekunden wird die Anfrage abgebrochen
  const abbruch = new AbortController();
  const zeitlimit = setTimeout(function () { abbruch.abort(); }, WARTEZEIT_MS);

  try {
    const antwort = await verbindung
      .from("produkte")
      .select("id, name, kategorie, inhalt_ml, preis_cent, hauttyp, duftfrei, vegan, kurztext")
      .eq("aktiv", true)          // nur aktive Produkte (die Datenbank-Regel prüft das zusätzlich)
      .abortSignal(abbruch.signal);
    if (antwort.error) throw antwort.error;
    return antwort.data;
  } finally {
    clearTimeout(zeitlimit);
  }
}


// 2) Schreibt die Werte aus der Datenbank in die Produktliste aus produkte.js.
//    Produkte, die es in der Datenbank nicht (mehr) als aktiv gibt, fliegen raus.
//    Produkte, die NUR in der Datenbank stehen, werden noch nicht gezeigt:
//    Für sie fehlen Bild, Beschreibung und Inhaltsstoffe in produkte.js.
function uebernimmDatenbankWerte(zeilen) {
  const ausDatenbank = {};
  zeilen.forEach(function (zeile) { ausDatenbank[zeile.id] = zeile; });

  // Rückwärts durchgehen, weil splice die Liste beim Entfernen kürzer macht
  for (let i = produkte.length - 1; i >= 0; i--) {
    if (!ausDatenbank[produkte[i].id]) produkte.splice(i, 1);
  }

  produkte.forEach(function (p) {
    const zeile = ausDatenbank[p.id];
    p.name = zeile.name;
    p.preisCent = zeile.preis_cent;                           // bleibt in Cent (4490), wie in der Datenbank
    p.kurztext = zeile.kurztext;
    p.kategorie = KATEGORIE_NAMEN[zeile.kategorie] || zeile.kategorie;
    p.hauttyp = zeile.hauttyp || "keine Angabe";
    p.duftfrei = zeile.duftfrei;
    p.vegan = zeile.vegan;
    if (zeile.inhalt_ml) p.groesse = zeile.inhalt_ml + " ml";   // beim Set bleibt "3 Produkte"
  });

  // Set: Der Vergleichspreis ("statt …") ist die Summe der Einzelpreise.
  // Ist ein enthaltenes Produkt nicht mehr erhältlich, zeigen wir keinen Vergleichspreis.
  produkte.forEach(function (p) {
    if (!p.enthaelt) return;
    const teile = p.enthaelt.map(findeProdukt);
    if (teile.every(Boolean)) {
      p.altPreisCent = teile.reduce(function (summe, teil) { return summe + teil.preisCent; }, 0);
    } else {
      delete p.altPreisCent;
    }
  });
}


// 3) Hinweis oben im Inhalt, wenn die Datenbank nicht antwortet.
//    role="alert": Screenreader lesen ihn sofort vor.
function zeigeDatenbankHinweis() {
  const hinweis = document.createElement("div");
  hinweis.className = "container";
  hinweis.innerHTML = `
    <div class="datenbank-hinweis" role="alert">
      <p><strong>Die aktuellen Produktdaten konnten gerade nicht geladen werden.</strong>
        Du siehst einen gespeicherten Stand, Preise können abweichen.
        In den Warenkorb legen und Bestellen sind deshalb im Moment nicht möglich.
        Bitte versuche es später noch einmal.</p>
    </div>`;
  const inhalt = document.getElementById("inhalt");
  if (inhalt) inhalt.prepend(hinweis);
}


// 4) Start: sofort beim Laden der Seite die Datenbank fragen.
//    produkteBereit ist ein "Versprechen" (Promise): Es meldet sich, sobald die
//    Antwort da ist, mit true (Daten aus der Datenbank) oder false (gespeicherter Stand).
const produkteBereit = holeProdukteAusDatenbank()
  .then(function (zeilen) {
    uebernimmDatenbankWerte(zeilen);
    return true;
  })
  .catch(function (fehler) {
    console.warn("Datenbank nicht erreichbar, zeige gespeicherten Stand:", fehler);
    bestellenGesperrt = true;          // steht in produkte.js
    zeigeDatenbankHinweis();
    return false;
  });
