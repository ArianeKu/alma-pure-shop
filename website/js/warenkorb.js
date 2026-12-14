// js/warenkorb.js
// Die Warenkorb-Logik von Alma Pure (Demo-Shop, keine echten Bestellungen).
//
// Idee: Der Warenkorb ist eine Liste aus Einträgen wie { id: 2, menge: 1 }.
// Wir speichern NUR die Produktnummer und die Menge, nicht Name oder Preis.
// Name und Preis holen wir bei Bedarf aus js/produkte.js. So gibt es
// jede Information nur an einer Stelle.
//
// Gespeichert wird im "localStorage" des Browsers. Das ist ein kleiner
// Speicher, der beim Neuladen der Seite oder beim Wechsel auf eine andere
// Seite erhalten bleibt.

const WARENKORB_SCHLUESSEL = "almaPureWarenkorb";

// Versandregeln (erfundene Beispielwerte für die Demo).
// Nur HIER ändern: Produktseite und Warenkorb lesen beide diese Werte.
// Beträge in Cent (490 = 4,90 €), wie alle Preise im Shop.
const VERSANDKOSTEN_CENT = 490;              // 4,90 € pro Bestellung
const VERSANDKOSTENFREI_AB_CENT = 7900;      // ab 79,00 € Warenwert kostenlos

// Höchstmenge pro Produkt. Die kleinste Menge ist 1 (darunter: "Entfernen" benutzen).
const HOECHSTMENGE = 10;

// Lädt den Warenkorb aus dem Browser-Speicher. Ist nichts da: leere Liste.
function ladeWarenkorb() {
  try {
    const text = localStorage.getItem(WARENKORB_SCHLUESSEL);
    return text ? JSON.parse(text) : [];
  } catch (fehler) {
    return [];   // Speicher nicht verfügbar oder Inhalt kaputt: neu anfangen
  }
}

// Speichert den Warenkorb. Der Speicher kennt nur Text, daher JSON.stringify.
function speichereWarenkorb(warenkorb) {
  try {
    localStorage.setItem(WARENKORB_SCHLUESSEL, JSON.stringify(warenkorb));
  } catch (fehler) {
    // Speichern nicht möglich (z. B. privater Modus): Seite läuft trotzdem weiter
  }
}

// Legt ein Produkt in den Warenkorb. Ist es schon drin, erhöht sich die Menge.
// Gibt true zurück, wenn es geklappt hat, und false, wenn schon 10 Stück drin sind.
function fuegeHinzu(id) {
  const warenkorb = ladeWarenkorb();
  const vorhanden = warenkorb.find(function (eintrag) { return eintrag.id === Number(id); });

  if (vorhanden) {
    if (vorhanden.menge >= HOECHSTMENGE) return false;   // Grenze erreicht: nichts ändern
    vorhanden.menge += 1;
  } else {
    warenkorb.push({ id: Number(id), menge: 1 });
  }

  speichereWarenkorb(warenkorb);
  aktualisiereZaehler();
  zaehleWarenkorbAenderung("add_to_cart", id, 1);
  return true;
}

// Zählt alle Stücke im Warenkorb zusammen (2 Cremes + 1 Öl = 3).
function anzahlImWarenkorb() {
  return ladeWarenkorb().reduce(function (summe, eintrag) { return summe + eintrag.menge; }, 0);
}

// Schreibt die Anzahl in "Warenkorb (…)" in der Kopfzeile.
// Es gibt zwei solche Links: einen im Menü und einen fürs Handy neben dem Menü-Button.
function aktualisiereZaehler() {
  const anzahl = anzahlImWarenkorb();
  document.querySelectorAll(".warenkorb-link").forEach(function (link) {
    if (link.classList.contains("warenkorb-mobil")) {
      // Handy: Symbol + Zahl. Vorleseprogramme lesen "Warenkorb, 2 Artikel".
      link.querySelector(".warenkorb-zahl").textContent = anzahl;
      link.setAttribute("aria-label", "Warenkorb, " + anzahl + " Artikel");
    } else {
      link.textContent = "Warenkorb (" + anzahl + ")";
    }
  });
}

// Leert den ganzen Warenkorb (z. B. nach der Demo-Bestellung).
function leereWarenkorb() {
  speichereWarenkorb([]);
  aktualisiereZaehler();
}

// Setzt die Menge eines Produkts, immer zwischen 1 und 10.
// Ein zu kleiner oder zu großer Wert wird auf die Grenze gesetzt.
function setzeMenge(id, menge) {
  menge = Math.min(Math.max(menge, 1), HOECHSTMENGE);
  const warenkorb = ladeWarenkorb();
  const eintrag = warenkorb.find(function (e) { return e.id === Number(id); });
  if (eintrag) {
    const unterschied = menge - eintrag.menge;   // z. B. +1 bei "+", -1 bei "−"
    eintrag.menge = menge;
    speichereWarenkorb(warenkorb);
    aktualisiereZaehler();
    if (unterschied > 0) zaehleWarenkorbAenderung("add_to_cart", id, unterschied);
    if (unterschied < 0) zaehleWarenkorbAenderung("remove_from_cart", id, -unterschied);
  }
}

// Nimmt ein Produkt komplett aus dem Warenkorb.
// filter behält alle Einträge, die NICHT die gesuchte Nummer haben.
function entferneProdukt(id) {
  const vorher = ladeWarenkorb().find(function (e) { return e.id === Number(id); });
  const warenkorb = ladeWarenkorb().filter(function (e) { return e.id !== Number(id); });
  speichereWarenkorb(warenkorb);
  aktualisiereZaehler();
  if (vorher) zaehleWarenkorbAenderung("remove_from_cart", id, vorher.menge);
}

// Statistik (js/tracking.js): meldet "hineingelegt" oder "herausgenommen".
// Alle Warenkorb-Buttons des Shops laufen über die Funktionen oben, darum wird
// nur HIER gezählt. Ob überhaupt gezählt werden darf, prüft tracking.js.
// leereWarenkorb() (nach der Bestellung) meldet bewusst nichts.
function zaehleWarenkorbAenderung(ereignis, id, menge) {
  if (typeof zaehleEreignis !== "function") return;   // Statistik nicht geladen

  const angaben = { produktId: Number(id), menge: menge };
  if (ereignis === "add_to_cart") {
    // Beim Hineinlegen geht der Wert mit (Preis × Menge, in Cent, ohne Versand)
    const produkt = typeof findeProdukt === "function" ? findeProdukt(id) : null;
    if (!produkt) return;
    angaben.wertCent = produkt.preisCent * menge;
  }
  zaehleEreignis(ereignis, angaben);
}

// Berechnet den Warenwert in Cent. Die Preise kommen aus js/produkte.js,
// deshalb muss produkte.js auf der Seite VOR warenkorb.js eingebunden sein,
// wenn diese Funktion benutzt wird.
function berechneSumme() {
  return ladeWarenkorb().reduce(function (summe, eintrag) {
    const produkt = findeProdukt(eintrag.id);
    return produkt ? summe + produkt.preisCent * eintrag.menge : summe;
  }, 0);
}

// Berechnet die Versandkosten in Cent zu einem Warenwert in Cent.
// Leerer Warenkorb oder Warenwert ab 7900 Cent (79,00 €): 0. Sonst: 490 Cent (4,90 €).
// Weil alles ganze Cent-Zahlen sind, ist der Vergleich exakt: Runden ist nicht nötig.
function berechneVersand(warenwertCent) {
  if (warenwertCent === 0 || warenwertCent >= VERSANDKOSTENFREI_AB_CENT) return 0;
  return VERSANDKOSTEN_CENT;
}

// Beim Laden jeder Seite den Zähler einmal auffrischen.
aktualisiereZaehler();
