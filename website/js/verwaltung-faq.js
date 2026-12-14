// js/verwaltung-faq.js
// CMS für die häufigen Fragen (Tag 56): Karte "Inhalte: Häufige Fragen" in verwaltung.html.
// Der Admin kann Fragen anlegen, bearbeiten, veröffentlichen und ausblenden – ohne Code.
//
// Wohin gehen die Fragen?  Tabelle faq in Supabase (supabase/faq.sql).
// Wer liest sie?           fragen.html (js/fragen.js) und der Chat-Assistent (Funktion chat).
//                          Beide zeigen nur veröffentlichte Fragen (aktiv = true).
// Wer darf schreiben?      Nur der Admin. Das prüft die Datenbank selbst (RLS mit ist_admin(),
//                          faq.sql Teil 2b). Diese Datei ist nur die Oberfläche dafür.
// Löschen?                 Gibt es nicht. Stattdessen "Ausblenden" (aktiv = false).
//
// Wird von js/verwaltung.js aufgerufen (ladeFaqPflege), erst NACH der Admin-Prüfung.
// Nutzt Hilfen aus js/verwaltung.js: fuegeZeileAn, zeigeLeer, anzahlText.
// Alles, was aus der Datenbank kommt, wird nur mit textContent angezeigt (nie als HTML).

// Die drei Bereiche, wie die Überschriften auf fragen.html (gleiche Liste in js/fragen.js)
const FAQ_BEREICHE = [
  { wert: "produkte",   name: "Produkte" },
  { wert: "bestellung", name: "Bestellung und Versand" },
  { wert: "demo_shop",  name: "Über diesen Demo-Shop" }
];

// Feste Liste der Link-Ziele (dieselbe Regel steht in der Datenbank: faq_link_ziel_pruefen).
// Dazu kommen unten die einzelnen Produktseiten aus der Tabelle produkte.
const FAQ_LINKZIELE = [
  { wert: "produkte.html",    name: "Alle Produkte" },
  { wert: "philosophie.html", name: "Unsere Philosophie" },
  { wert: "kontakt.html",     name: "Kontaktformular" },
  { wert: "datenschutz.html", name: "Datenschutz" }
];

let faqVerbindung = null;   // Verbindung zu Supabase (von verwaltung.js)
let faqZeilen = [];         // alle Fragen, auch Entwürfe
let faqBearbeiteId = null;  // null = neue Frage, sonst id der Frage, die bearbeitet wird

const faqFormular = document.getElementById("faq-formular");
const faqFeld = {
  bereich:  document.getElementById("faq-bereich"),
  position: document.getElementById("faq-position"),
  frage:    document.getElementById("faq-frage"),
  antwort:  document.getElementById("faq-antwort"),
  linkZiel: document.getElementById("faq-link-ziel"),
  linkText: document.getElementById("faq-link-text")
};


// ---------- 1. Kleine Hilfen ----------

function bereichName(wert) {
  const b = FAQ_BEREICHE.find(function (x) { return x.wert === wert; });
  return b ? b.name : wert;
}

function faqMeldung(fehler, erfolg) {
  document.getElementById("faq-fehler").textContent = fehler || "";
  document.getElementById("faq-erfolg").textContent = erfolg || "";
}

// Fehler der Datenbank in verständliche Sätze übersetzen
function faqFehlerText(fehler) {
  const code = fehler && fehler.code;
  if (code === "23505") return "Diese Nummer ist in diesem Bereich schon vergeben. Bitte wähle eine andere.";
  if (code === "23514") return "Eine Eingabe passt nicht zu den Regeln (Länge der Texte oder Link). Bitte prüfe das Formular.";
  if (code === "42501") return "Dafür fehlt die Berechtigung. Nur Admins dürfen Fragen pflegen.";
  return "Das hat gerade nicht geklappt. Bitte versuche es später noch einmal.";
}

// Nächste freie Nummer in einem Bereich (höchste + 1)
function naechstePosition(bereich) {
  const nummern = faqZeilen
    .filter(function (z) { return z.bereich === bereich; })
    .map(function (z) { return z.position; });
  return nummern.length ? Math.max.apply(null, nummern) + 1 : 1;
}

// Zeichenzähler unter Frage, Antwort und Linktext ("120 von 1000 Zeichen")
function zeigeZaehler(feld) {
  const zaehler = document.getElementById(feld.id + "-zaehler");
  if (zaehler) zaehler.textContent = feld.value.length + " von " + feld.maxLength + " Zeichen";
}


// ---------- 2. Liste der Fragen ----------

function zeigeFaqListe() {
  const tabelle = document.getElementById("faq-liste");
  tabelle.textContent = "";

  const veroeffentlicht = faqZeilen.filter(function (z) { return z.aktiv; }).length;
  document.getElementById("faq-anzahl").textContent =
    anzahlText(faqZeilen.length, "Frage", "Fragen") + ", davon " + veroeffentlicht + " veröffentlicht.";

  if (faqZeilen.length === 0) {
    zeigeLeer(tabelle, 5, "Noch keine Fragen. Lege mit „Neue Frage anlegen“ die erste an.");
    return;
  }

  faqZeilen.forEach(function (z) {
    const zeile = fuegeZeileAn(tabelle, [
      bereichName(z.bereich),
      String(z.position),
      z.frage,
      z.aktiv ? "veröffentlicht" : "Entwurf (nicht sichtbar)"
    ], [1]);
    if (!z.aktiv) zeile.className = "inaktiv";

    const zelle = document.createElement("td");

    const bearbeiten = document.createElement("button");
    bearbeiten.type = "button";
    bearbeiten.className = "button hell anfrage-knopf";
    bearbeiten.textContent = "Bearbeiten";
    // Für Vorleseprogramme: welche Frage?
    bearbeiten.setAttribute("aria-label", "Bearbeiten: " + z.frage);
    bearbeiten.addEventListener("click", function () { oeffneFaqFormular(z); });

    const umschalten = document.createElement("button");
    umschalten.type = "button";
    umschalten.className = "button hell anfrage-knopf";
    umschalten.textContent = z.aktiv ? "Ausblenden" : "Veröffentlichen";
    umschalten.setAttribute("aria-label", umschalten.textContent + ": " + z.frage);
    umschalten.addEventListener("click", function () { schalteFaqSichtbarkeit(z, umschalten); });

    zelle.appendChild(bearbeiten);
    zelle.appendChild(umschalten);
    zeile.appendChild(zelle);
  });
}

async function ladeFaqListe() {
  // Der Admin bekommt ALLE Zeilen (Regel faq_admin_lesen), Besucher nur aktive.
  const antwort = await faqVerbindung.from("faq")
    .select("id, bereich, position, frage, antwort, aktiv, link_ziel, link_text")
    .order("bereich", { ascending: true })
    .order("position", { ascending: true });
  if (antwort.error) throw antwort.error;

  // Reihenfolge der Bereiche wie auf fragen.html (nicht alphabetisch)
  const reihenfolge = FAQ_BEREICHE.map(function (b) { return b.wert; });
  faqZeilen = antwort.data.slice().sort(function (a, b) {
    return reihenfolge.indexOf(a.bereich) - reihenfolge.indexOf(b.bereich) || a.position - b.position;
  });
  zeigeFaqListe();
}


// ---------- 3. Veröffentlichen / Ausblenden ----------

async function schalteFaqSichtbarkeit(zeile, knopf) {
  knopf.disabled = true;
  faqMeldung();
  const neu = !zeile.aktiv;
  const antwort = await faqVerbindung.from("faq")
    .update({ aktiv: neu }).eq("id", zeile.id).select("id");
  if (antwort.error || !antwort.data || antwort.data.length !== 1) {
    console.warn("Sichtbarkeit nicht geändert:", antwort.error);
    faqMeldung(faqFehlerText(antwort.error));
    knopf.disabled = false;
    return;
  }
  await ladeFaqListe().catch(function () {});
  faqMeldung("", neu
    ? "„" + zeile.frage + "“ ist jetzt veröffentlicht (Seite „Häufige Fragen“ und Chat)."
    : "„" + zeile.frage + "“ ist jetzt ausgeblendet.");
}


// ---------- 4. Formular: neue Frage oder Frage bearbeiten ----------

function setzeFeldFehler(feld, an) {
  if (an) feld.setAttribute("aria-invalid", "true");
  else feld.removeAttribute("aria-invalid");
}

function oeffneFaqFormular(zeile) {
  faqMeldung();
  faqBearbeiteId = zeile ? zeile.id : null;
  document.getElementById("faq-formular-titel").textContent =
    zeile ? "Frage bearbeiten" : "Neue Frage anlegen";

  faqFeld.bereich.value = zeile ? zeile.bereich : FAQ_BEREICHE[0].wert;
  faqFeld.position.value = zeile ? zeile.position : naechstePosition(faqFeld.bereich.value);
  faqFeld.frage.value = zeile ? zeile.frage : "";
  faqFeld.antwort.value = zeile ? zeile.antwort : "";

  // Ein Link auf eine Seite, die nicht in der Liste steht (z. B. ausgeblendetes Produkt),
  // bekommt eine eigene Auswahl, damit er beim Speichern nicht verloren geht.
  const ziel = zeile && zeile.link_ziel ? zeile.link_ziel : "";
  if (ziel && !Array.from(faqFeld.linkZiel.options).some(function (o) { return o.value === ziel; })) {
    faqFeld.linkZiel.appendChild(new Option(ziel, ziel));
  }
  faqFeld.linkZiel.value = ziel;
  faqFeld.linkText.value = zeile && zeile.link_text ? zeile.link_text : "";

  const status = zeile ? (zeile.aktiv ? "ja" : "nein") : "nein";   // neue Fragen starten als Entwurf
  faqFormular.querySelector('input[name="faq-status"][value="' + status + '"]').checked = true;

  [faqFeld.frage, faqFeld.antwort, faqFeld.linkText].forEach(function (f) {
    setzeFeldFehler(f, false);
    zeigeZaehler(f);
  });
  setzeFeldFehler(faqFeld.position, false);

  faqFormular.hidden = false;
  document.getElementById("faq-neu").hidden = true;
  document.getElementById("faq-formular-titel").focus();
}

function schliesseFaqFormular() {
  faqFormular.hidden = true;
  faqBearbeiteId = null;
  const neuKnopf = document.getElementById("faq-neu");
  neuKnopf.hidden = false;
  neuKnopf.focus();
}

// Prüft die Eingaben, bevor sie zur Datenbank gehen (die Datenbank prüft danach noch einmal).
// Gibt die fertigen Werte zurück oder null bei einem Fehler.
function liesFaqFormular() {
  const werte = {
    bereich:   faqFeld.bereich.value,
    position:  Number(faqFeld.position.value),
    frage:     faqFeld.frage.value.trim(),
    antwort:   faqFeld.antwort.value.trim(),
    aktiv:     faqFormular.querySelector('input[name="faq-status"]:checked').value === "ja",
    link_ziel: faqFeld.linkZiel.value || null,
    link_text: faqFeld.linkText.value.trim() || null
  };

  const fehler = [];
  setzeFeldFehler(faqFeld.position, !(Number.isInteger(werte.position) && werte.position >= 1));
  if (!(Number.isInteger(werte.position) && werte.position >= 1)) fehler.push([faqFeld.position, "Die Nummer muss eine ganze Zahl ab 1 sein."]);
  setzeFeldFehler(faqFeld.frage, werte.frage === "");
  if (werte.frage === "") fehler.push([faqFeld.frage, "Bitte schreibe eine Frage."]);
  setzeFeldFehler(faqFeld.antwort, werte.antwort === "");
  if (werte.antwort === "") fehler.push([faqFeld.antwort, "Bitte schreibe eine Antwort."]);
  // Link: Ziel und Text gehören zusammen (wie die Regel faq_link_vollstaendig)
  const linkHalb = (werte.link_ziel === null) !== (werte.link_text === null);
  setzeFeldFehler(faqFeld.linkText, linkHalb);
  if (linkHalb) {
    fehler.push([werte.link_ziel ? faqFeld.linkText : faqFeld.linkZiel,
      werte.link_ziel ? "Bitte gib einen Linktext ein." : "Bitte wähle eine Seite für den Link oder lösche den Linktext."]);
  }

  if (fehler.length) {
    faqMeldung(fehler.map(function (f) { return f[1]; }).join(" "));
    fehler[0][0].focus();
    return null;
  }
  return werte;
}

async function speichereFaq(ereignis) {
  ereignis.preventDefault();
  faqMeldung();
  const werte = liesFaqFormular();
  if (!werte) return;

  const knopf = document.getElementById("faq-speichern");
  knopf.disabled = true;

  // Neue Frage: insert; bestehende Frage: update. In beiden Fällen die id zurückfragen,
  // damit wir wissen, dass wirklich eine Zeile gespeichert wurde.
  const anfrage = faqBearbeiteId === null
    ? faqVerbindung.from("faq").insert(werte).select("id")
    : faqVerbindung.from("faq").update(werte).eq("id", faqBearbeiteId).select("id");
  const antwort = await anfrage;
  knopf.disabled = false;

  if (antwort.error || !antwort.data || antwort.data.length !== 1) {
    console.warn("Frage nicht gespeichert:", antwort.error);
    faqMeldung(faqFehlerText(antwort.error));
    if (antwort.error && antwort.error.code === "23505") faqFeld.position.focus();
    return;
  }

  const warNeu = faqBearbeiteId === null;
  faqFormular.hidden = true;
  faqBearbeiteId = null;
  document.getElementById("faq-neu").hidden = false;
  await ladeFaqListe().catch(function () {});
  faqMeldung("", (warNeu ? "Die Frage wurde angelegt" : "Die Änderung wurde gespeichert") +
    (werte.aktiv ? " und ist veröffentlicht." : " (als Entwurf, noch nicht sichtbar)."));
  document.getElementById("faq-neu").focus();
}


// ---------- 5. Start (aufgerufen von js/verwaltung.js) ----------

async function ladeFaqPflege(verbindung) {
  faqVerbindung = verbindung;
  try {
    // Auswahl "Bereich"
    FAQ_BEREICHE.forEach(function (b) { faqFeld.bereich.appendChild(new Option(b.name, b.wert)); });

    // Auswahl "Mehr dazu": feste Seiten und die sichtbaren Produkte aus der Datenbank
    faqFeld.linkZiel.appendChild(new Option("Kein Link", ""));
    FAQ_LINKZIELE.forEach(function (z) { faqFeld.linkZiel.appendChild(new Option(z.name, z.wert)); });
    const produkte = await verbindung.from("produkte")
      .select("id, name, aktiv").eq("aktiv", true).order("id", { ascending: true });
    if (!produkte.error) {
      produkte.data.forEach(function (p) {
        faqFeld.linkZiel.appendChild(new Option("Produkt: " + p.name, "produkt.html?id=" + p.id));
      });
    }

    // Beim Wählen einer Seite den Linktext vorschlagen, wenn er noch leer ist
    faqFeld.linkZiel.addEventListener("change", function () {
      const gewaehlt = faqFeld.linkZiel.selectedOptions[0];
      if (faqFeld.linkZiel.value === "") {
        faqFeld.linkText.value = "";
      } else if (faqFeld.linkText.value.trim() === "") {
        faqFeld.linkText.value = gewaehlt.textContent.replace(/^Produkt: /, "").slice(0, 60);
      }
      zeigeZaehler(faqFeld.linkText);
    });

    // Neue Frage: beim Wechsel des Bereichs die nächste freie Nummer vorschlagen
    faqFeld.bereich.addEventListener("change", function () {
      if (faqBearbeiteId === null) faqFeld.position.value = naechstePosition(faqFeld.bereich.value);
    });

    [faqFeld.frage, faqFeld.antwort, faqFeld.linkText].forEach(function (f) {
      f.addEventListener("input", function () { zeigeZaehler(f); });
    });

    document.getElementById("faq-neu").addEventListener("click", function () { oeffneFaqFormular(null); });
    document.getElementById("faq-abbrechen").addEventListener("click", schliesseFaqFormular);
    faqFormular.addEventListener("submit", speichereFaq);

    await ladeFaqListe();
    document.getElementById("faq-neu").hidden = false;
  } catch (fehler) {
    console.warn("Häufige Fragen konnten nicht geladen werden:", fehler);
    document.getElementById("faq-anzahl").textContent = "";
    faqMeldung("Die häufigen Fragen konnten gerade nicht geladen werden. Bitte versuche es später noch einmal.");
  }
}
