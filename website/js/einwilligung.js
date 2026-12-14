// js/einwilligung.js
// Einwilligung zur Statistik bei Alma Pure (Demo-Shop): der Banner mit
// "Alles ablehnen" und "Alle akzeptieren" und der Widerruf über den Link
// "Datenschutz-Einstellungen" in der Fußzeile.
//
// Wird auf ALLEN Seiten geladen, und zwar seit 14.12.2026 direkt VOR <main>
// (nicht mehr am Ende der Seite). Grund: PageSpeed hat gemessen, dass der Banner
// den schon sichtbaren Inhalt nach unten geschoben hat ("Layout Shift", Wert 0,82).
// Jetzt steht der Banner schon fest, bevor der Inhalt gezeichnet wird: nichts springt.
// Darum darf hier oben nichts stehen, was <main> oder die Fußzeile braucht.
//
// Warum überhaupt fragen?
//   Für eine Statistik darf der Browser erst etwas speichern oder senden,
//   wenn die Besucherin ausdrücklich zugestimmt hat (§ 25 TDDDG). Bis zur
//   Entscheidung wird nichts gezählt. Ohne JavaScript erscheint kein Banner,
//   dann wird aber auch nichts gezählt (die Statistik braucht JavaScript).
//
// Was wird gespeichert?
//   Nur die Entscheidung selbst, im localStorage unter "alma-pure-einwilligung":
//   { "statistik": true oder false, "zeitpunkt": "...", "version": 2 }
//   Keine Kennung, kein Name, keine Sitzungsnummer.
//
// Was bekommt die Statistik (js/tracking.js)?
//   Die Frage istStatistikErlaubt(). Sie sagt nur dann "ja", wenn ausdrücklich
//   zugestimmt wurde, und zwar zum aktuellen Banner-Text (Version).
//
// Der Banner wird hier im Skript gebaut (nicht in jeder HTML-Seite), damit der
// Text nur an EINER Stelle steht. Alle Texte kommen mit textContent auf die Seite,
// nie mit innerHTML.


// Name im localStorage und Version des Banner-Textes.
// Ändert sich der Text, Version um 1 erhöhen: Dann fragt der Banner alle noch einmal.
// Den Text mit Version und Datum auch in implementierungsplan.md festhalten (Nachweis).
//   Version 1 (04.12.2026): erster Banner-Text
//   Version 2 (07.12.2026): ein Satz zum A/B-Test dazu (ab-test.md); alle werden neu gefragt
//   Version 3 (09.12.2026): Anrede "du" statt "Sie", Inhalt gleich; alle werden neu gefragt
const EINWILLIGUNG_SPEICHER = "alma-pure-einwilligung";
const EINWILLIGUNG_VERSION = 3;

// Name der Sitzungsnummer im sessionStorage (legt js/tracking.js an, erst nach "Alle akzeptieren").
// Hier steht er, weil sie beim Ablehnen oder Widerrufen gelöscht werden muss.
const SITZUNG_SPEICHER = "alma-pure-sitzung";

// Falls der Browser-Speicher gesperrt ist (z. B. strenger privater Modus):
// Dann merken wir uns die Wahl nur, bis die Seite neu geladen wird.
let einwilligungOhneSpeicher = null;


// ===== 1. Entscheidung lesen und speichern =====

// Gibt die gespeicherte Entscheidung zurück, oder null, wenn es keine gibt
// (oder nur eine zu einem älteren Banner-Text).
function ladeEinwilligung() {
  let text;
  try {
    text = localStorage.getItem(EINWILLIGUNG_SPEICHER);
  } catch (fehler) {
    return einwilligungOhneSpeicher;   // Speicher gesperrt
  }
  if (!text) return einwilligungOhneSpeicher;

  try {
    const daten = JSON.parse(text);
    // Nur gelten lassen, wenn alles stimmt und die Version passt
    if (typeof daten.statistik !== "boolean" || daten.version !== EINWILLIGUNG_VERSION) {
      return null;
    }
    return daten;
  } catch (fehler) {
    return null;   // Inhalt kaputt: so tun, als gäbe es keine Entscheidung
  }
}

// Speichert die Entscheidung: true = "Alle akzeptieren", false = "Alles ablehnen"
function speichereEinwilligung(erlaubt) {
  const daten = {
    statistik: erlaubt,
    zeitpunkt: new Date().toISOString(),
    version: EINWILLIGUNG_VERSION
  };
  einwilligungOhneSpeicher = daten;
  try {
    localStorage.setItem(EINWILLIGUNG_SPEICHER, JSON.stringify(daten));
  } catch (fehler) {
    // Speicher gesperrt: Die Wahl gilt dann nur bis zum Neuladen der Seite
  }

  // Abgelehnt oder widerrufen: Die Sitzungsnummer der Statistik sofort löschen
  if (!erlaubt) {
    try {
      sessionStorage.removeItem(SITZUNG_SPEICHER);
    } catch (fehler) {
      // Speicher gesperrt: dann gibt es auch keine Sitzungsnummer
    }
  }
}

// Die Frage für die Statistik: Darf gezählt werden?
function istStatistikErlaubt() {
  const daten = ladeEinwilligung();
  return daten !== null && daten.statistik === true;
}


// ===== 2. Den Banner bauen =====

let einwilligungsBanner = null;   // der ganze Bereich
let einwilligungsTitel = null;    // die Überschrift (bekommt beim Öffnen den Fokus)
let einwilligungsStand = null;    // Zeile "Zurzeit: …"
let einwilligungsLink = null;     // der Fußzeilen-Link, über den der Banner geöffnet wurde

// Kleine Hilfe: ein Element mit Klasse und Text anlegen
function neuesElement(art, klasse, text) {
  const element = document.createElement(art);
  if (klasse) element.className = klasse;
  if (text) element.textContent = text;
  return element;
}

function baueEinwilligungsBanner() {
  // Eigener Bereich mit Überschrift: Vorleseprogramme finden ihn als "Region"
  const bereich = neuesElement("section", "einwilligung");
  bereich.setAttribute("aria-labelledby", "einwilligung-titel");
  bereich.hidden = true;

  const container = neuesElement("div", "container");
  const karte = neuesElement("div", "einwilligung-karte");

  const titel = neuesElement("h2", "", "Deine Zustimmung zur Statistik");
  titel.id = "einwilligung-titel";
  titel.tabIndex = -1;   // darf per Skript den Fokus bekommen, ist aber kein Tab-Halt

  const absatz1 = neuesElement("p", "",
    "Wir möchten verstehen, wie unser Demo-Shop genutzt wird, um ihn zu verbessern. " +
    "Dafür würden wir zählen, welche Seiten und Produkte angesehen, in den Warenkorb gelegt " +
    "und bestellt werden. Außerdem zeigen wir manchmal zufällig eine von zwei Fassungen einer " +
    "Seite, um zu vergleichen, welche verständlicher ist. Deinen Namen, deine E-Mail-Adresse oder " +
    "dein Kundenkonto speichern wir dabei nicht. Dein Browser merkt sich dafür nur für die Dauer " +
    "des Besuchs eine Zufallsnummer und die Fassung, die du siehst.");

  // Zweiter Absatz mit Link zur Datenschutzerklärung
  const absatz2 = neuesElement("p", "",
    "Die Angaben liegen bei unserem Datenbank-Anbieter Supabase in Irland (EU), der in unserem " +
    "Auftrag arbeitet. Einsehen können sie nur wir als Betreiber. Nach 30 Tagen werden sie gelöscht. " +
    "Deine Wahl kannst du jederzeit unter „Datenschutz-Einstellungen“ im Fuß jeder Seite ändern. " +
    "Mehr dazu in der ");
  const link = neuesElement("a", "", "Datenschutzerklärung");
  link.href = "datenschutz.html";
  absatz2.appendChild(link);
  absatz2.appendChild(document.createTextNode("."));

  // "Zurzeit: …" (nur sichtbar, wenn schon entschieden wurde)
  const stand = neuesElement("p", "einwilligung-stand");
  stand.hidden = true;

  // Zwei gleich große, gleich gestaltete Buttons. Nichts ist vorausgewählt,
  // es gibt kein Schließen-Kreuz.
  const buttons = neuesElement("div", "einwilligung-buttons");
  const ablehnen = neuesElement("button", "button einwilligung-button", "Alles ablehnen");
  ablehnen.type = "button";
  const akzeptieren = neuesElement("button", "button einwilligung-button", "Alle akzeptieren");
  akzeptieren.type = "button";
  buttons.appendChild(ablehnen);
  buttons.appendChild(akzeptieren);

  ablehnen.addEventListener("click", function () { entscheideStatistik(false); });
  akzeptieren.addEventListener("click", function () { entscheideStatistik(true); });

  karte.appendChild(titel);
  karte.appendChild(absatz1);
  karte.appendChild(absatz2);
  karte.appendChild(stand);
  karte.appendChild(buttons);
  container.appendChild(karte);
  bereich.appendChild(container);

  // Im Seitenfluss direkt vor dem Inhalt (unter der Kopfzeile), nicht schwebend:
  // So verdeckt der Banner nichts, auch nicht beim Tippen mit der Tastatur.
  // Der Banner kommt genau an die Stelle dieses Skripts (direkt vor <main>), solange
  // die Seite noch aufgebaut wird. Reserve, falls das Skript doch woanders steht: vor <main>.
  const skript = document.currentScript;
  const inhalt = document.querySelector("main");
  if (skript && skript.parentNode && !inhalt) {
    skript.parentNode.insertBefore(bereich, skript);
  } else if (inhalt) {
    inhalt.parentNode.insertBefore(bereich, inhalt);
  } else {
    document.body.prepend(bereich);
  }

  einwilligungsBanner = bereich;
  einwilligungsTitel = titel;
  einwilligungsStand = stand;
}


// ===== 3. Öffnen, entscheiden, schließen =====

// Banner öffnen. link = der Fußzeilen-Link (oder null beim ersten Besuch)
function oeffneEinwilligung(link) {
  einwilligungsLink = link;

  // Aktuelle Wahl anzeigen, falls es schon eine gibt
  const daten = ladeEinwilligung();
  if (daten) {
    const datum = new Date(daten.zeitpunkt).toLocaleDateString("de-DE");
    einwilligungsStand.textContent = "Zurzeit: Statistik " +
      (daten.statistik ? "erlaubt" : "abgelehnt") + " (gewählt am " + datum + ").";
    einwilligungsStand.hidden = false;
  } else {
    einwilligungsStand.hidden = true;
  }

  einwilligungsBanner.hidden = false;

  // Über den Link geöffnet: Fokus auf die Überschrift, damit man gleich weiterlesen
  // und mit Tab zu den Buttons springen kann. Beim ersten Besuch nicht (das würde
  // die Seite für Vorleseprogramme unerwartet verspringen lassen).
  if (link) einwilligungsTitel.focus();
}

// Ein Button wurde gedrückt
function entscheideStatistik(erlaubt) {
  const vorherErlaubt = istStatistikErlaubt();
  speichereEinwilligung(erlaubt);
  einwilligungsBanner.hidden = true;

  // Gerade erst zugestimmt? Dann zählt auch die Seite, auf der man gerade ist
  // (sonst fehlte die erste Seite jedes neuen Besuchs). Wer nur noch einmal
  // bestätigt, wird nicht doppelt gezählt.
  if (erlaubt && !vorherErlaubt && typeof zaehleEreignis === "function") {
    zaehleEreignis("page_view");
  }

  if (einwilligungsLink) {
    // Zurück dorthin, wo man herkam
    einwilligungsLink.focus();
  } else {
    // Erster Besuch: Fokus an den Anfang des Inhalts, sonst wäre er "verloren"
    const inhalt = document.querySelector("main");
    if (inhalt) {
      inhalt.tabIndex = -1;
      inhalt.focus({ preventScroll: true });
    }
  }
  einwilligungsLink = null;
}


// ===== 4. Start =====

baueEinwilligungsBanner();

// Fußzeilen-Links "Datenschutz-Einstellungen": öffnen den Banner statt zur
// Datenschutzseite zu springen (ohne JavaScript führen sie einfach dorthin).
// Die Fußzeile gibt es erst, wenn die Seite fertig gelesen ist (das Skript steht
// ja vor <main>), darum werden die Links erst dann verbunden.
function verbindeEinwilligungsLinks() {
  document.querySelectorAll(".einwilligung-oeffnen").forEach(function (link) {
    link.addEventListener("click", function (ereignis) {
      ereignis.preventDefault();
      oeffneEinwilligung(link);
    });
  });
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", verbindeEinwilligungsLinks);
} else {
  verbindeEinwilligungsLinks();
}

// Noch keine Entscheidung (oder eine zu einem älteren Text): Banner zeigen
if (ladeEinwilligung() === null) {
  oeffneEinwilligung(null);
}
