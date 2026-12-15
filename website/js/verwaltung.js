// js/verwaltung.js
// Skript der Seite verwaltung.html (nur für Admins):
// Statistik, A/B-Test, Chat-Assistent (Kosten; seit 15.12.2026 auch die Fragen der letzten 30 Tage),
// Kontaktanfragen und Übersicht über Kundenkonten,
// Produkte und Bestellungen. Hier wird nur gelesen. Einzige Ausnahme: der Status einer
// Kontaktanfrage (neu/erledigt); mehr erlaubt die Datenbank dem Admin dort nicht.
// Seit Tag 56 dazu: die Karte "Inhalte: Häufige Fragen" (CMS). Sie hat eine eigene Datei,
// js/verwaltung-faq.js, und wird unten nach der Admin-Prüfung gestartet.
// Braucht vorher: vendor/supabase-js-2.119.0.js, supabase-config.js, konto.js
//
// Wer darf was sehen?
//   1. Nicht angemeldet       -> weiter zur Anmeldung
//   2. Angemeldet, kein Admin -> Hinweis "Kein Zugriff"
//   3. Admin                  -> Statistik und die drei Übersichten
// Wichtig: Diese Prüfung im Browser ist nur Bequemlichkeit (die richtige Anzeige).
// Der echte Schutz ist die Datenbank (RLS, siehe supabase/schema.sql):
// Sie gibt fremde Profile und Bestellungen nur heraus, wenn profiles.rolle = 'admin' ist.
//
// Namen und Orte können beliebige Zeichen enthalten, auch HTML.
// Darum schreiben wir sie immer mit textContent (als reinen Text) in die Tabelle, nie mit innerHTML.

const verwaltungLaden = document.getElementById("verwaltung-laden");
const verwaltungFehler = document.getElementById("verwaltung-fehler");
const verwaltungBereich = document.getElementById("verwaltung-bereich");


// ---------- 1. Hilfen zum Anzeigen ----------

// Hängt eine Tabellenzeile an. "werte" ist eine Liste von Texten.
// Zellen, deren Index in "rechtsbuendig" steht, werden rechts ausgerichtet (für Geldbeträge).
function fuegeZeileAn(tabelle, werte, rechtsbuendig) {
  const zeile = document.createElement("tr");
  werte.forEach(function (wert, index) {
    const zelle = document.createElement("td");
    zelle.textContent = wert;
    if (rechtsbuendig && rechtsbuendig.includes(index)) zelle.className = "zahl";
    zeile.appendChild(zelle);
  });
  tabelle.appendChild(zeile);
  return zeile;
}

// Leere Tabelle: eine Zeile mit Hinweis über alle Spalten
function zeigeLeer(tabelle, spalten, text) {
  const zeile = document.createElement("tr");
  const zelle = document.createElement("td");
  zelle.colSpan = spalten;
  zelle.textContent = text;
  zeile.appendChild(zelle);
  tabelle.appendChild(zeile);
}

// 4490 -> "44,90 €"
function centAlsEuro(cent) {
  return (cent / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });
}

// Zeitstempel aus der Datenbank -> "03.12.2026"
function alsDatum(zeit) {
  return new Date(zeit).toLocaleDateString("de-DE");
}

// "1 Konto" / "2 Konten"
function anzahlText(anzahl, einzahl, mehrzahl) {
  return anzahl + " " + (anzahl === 1 ? einzahl : mehrzahl);
}


// ---------- 2. Die drei Übersichten ----------

function zeigeKunden(profile) {
  const tabelle = document.getElementById("kunden-liste");
  document.getElementById("kunden-anzahl").textContent = anzahlText(profile.length, "Kundenkonto", "Kundenkonten");
  if (profile.length === 0) return zeigeLeer(tabelle, 5, "Noch keine Kundenkonten.");

  profile.forEach(function (p) {
    const name = [p.vorname, p.nachname].filter(Boolean).join(" ") || "keine Angabe";
    const adresseVollstaendig = p.strasse && p.hausnummer && p.plz && p.ort;
    fuegeZeileAn(tabelle, [
      name,
      p.ort || "–",
      adresseVollstaendig ? "ja" : "nein",
      p.rolle,
      alsDatum(p.erstellt_am)
    ]);
  });
}

function zeigeProdukte(produkte) {
  const tabelle = document.getElementById("produkte-liste");
  const aktive = produkte.filter(function (p) { return p.aktiv; }).length;
  document.getElementById("produkte-anzahl").textContent =
    anzahlText(produkte.length, "Produkt", "Produkte") + ", davon " + aktive + " im Shop sichtbar.";
  if (produkte.length === 0) return zeigeLeer(tabelle, 5, "Noch keine Produkte.");

  produkte.forEach(function (p) {
    const zeile = fuegeZeileAn(tabelle, [
      String(p.id),
      p.name,
      p.kategorie,
      centAlsEuro(p.preis_cent),
      p.aktiv ? "ja" : "nein (ausgeblendet)"
    ], [3]);
    if (!p.aktiv) zeile.className = "inaktiv";
  });
}

function zeigeBestellungen(bestellungen) {
  const tabelle = document.getElementById("bestellungen-liste");
  document.getElementById("bestellungen-anzahl").textContent = anzahlText(bestellungen.length, "Bestellung", "Bestellungen");
  if (bestellungen.length === 0) {
    return zeigeLeer(tabelle, 6, "Noch keine Bestellungen.");
  }

  bestellungen.forEach(function (b) {
    fuegeZeileAn(tabelle, [
      String(b.id),
      alsDatum(b.bestellt_am),
      b.kunden_id ? "Kundenkonto" : "Gast",   // keine Kundennummer = Gastbestellung
      b.status,
      b.liefer_plz + " " + b.liefer_ort,
      centAlsEuro(b.gesamt_cent)
    ], [5]);
  });
}


// ---------- 2b. Statistik ----------
// Alle Zahlen rechnet die Datenbank (Funktion statistik_auswerten, supabase/schema.sql Teil 9b).
// Hier wird NICHTS gerechnet, nur schön geschrieben (z. B. 24 -> "24,0 %").
// Werte kommen immer mit textContent auf die Seite, nie mit innerHTML.

// Namen der Trichter-Schritte (die Datenbank liefert die Fachbegriffe aus dem Messplan)
const SCHRITT_NAMEN = {
  sitzungen: "Besuche insgesamt",
  view_item: "Produkt angesehen",
  add_to_cart: "In den Warenkorb gelegt",
  view_cart: "Warenkorb angesehen",
  begin_checkout: "Kasse geöffnet",
  purchase: "Bestellt"
};

// 24 -> "24,0 %"; leer (Grundlage war 0) -> "–"
function alsProzent(wert) {
  if (wert === null || wert === undefined) return "–";
  return Number(wert).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " %";
}

// Trichter-Zeile: Schritt, Anzahl und Anteil mit einem schmalen Balken
function fuegeTrichterZeileAn(tabelle, schritt) {
  const zeile = fuegeZeileAn(tabelle, [
    SCHRITT_NAMEN[schritt.schritt] || schritt.schritt,
    String(schritt.anzahl),
    ""
  ], [1]);
  const zelle = zeile.lastChild;
  const anteil = document.createElement("span");
  anteil.className = "trichter-anteil";
  const text = document.createElement("span");
  text.textContent = alsProzent(schritt.anteil);
  // Der Balken ist nur Schmuck (aria-hidden): Die Zahl steht ja daneben
  const balken = document.createElement("span");
  balken.className = "trichter-balken";
  balken.setAttribute("aria-hidden", "true");
  const fuellung = document.createElement("span");
  fuellung.style.width = (Number(schritt.anteil) || 0) + "%";
  balken.appendChild(fuellung);
  anteil.appendChild(text);
  anteil.appendChild(balken);
  zelle.appendChild(anteil);
}

function zeigeStatistik(s) {
  const zeitraum = document.getElementById("statistik-zeitraum");
  if (s.eintraege === 0) {
    zeitraum.textContent = "Noch keine Einträge. Sobald Besucher der Statistik zustimmen, erscheinen hier die Zahlen.";
    return;
  }

  zeitraum.textContent = "Zeitraum: " + alsDatum(s.von) + " bis " + alsDatum(s.bis) + " · " +
    anzahlText(s.eintraege, "Eintrag", "Einträge") + " aus " + anzahlText(s.sitzungen, "Besuch", "Besuchen");

  // Die drei Kennzahlen, dazu in Worten, woraus sie bestehen
  const trichter = {};
  s.trichter.forEach(function (schritt) { trichter[schritt.schritt] = schritt.anzahl; });
  document.getElementById("kennzahl-warenkorb").textContent = alsProzent(s.warenkorb_quote);
  document.getElementById("erklaerung-warenkorb").textContent =
    "Bei " + trichter.add_to_cart + " von " + s.sitzungen + " Besuchen kam etwas in den Warenkorb.";
  document.getElementById("kennzahl-bestellung").textContent = alsProzent(s.bestellquote);
  document.getElementById("erklaerung-bestellung").textContent =
    "Bei " + trichter.purchase + " von " + s.sitzungen + " Besuchen wurde bestellt.";
  document.getElementById("kennzahl-abbruch").textContent = alsProzent(s.abbruch_quote);
  document.getElementById("erklaerung-abbruch").textContent =
    "Bei " + s.abgebrochen + " von " + trichter.add_to_cart + " Besuchen mit Warenkorb wurde nicht bestellt.";

  // Trichter
  const trichterTabelle = document.getElementById("trichter-liste");
  s.trichter.forEach(function (schritt) { fuegeTrichterZeileAn(trichterTabelle, schritt); });

  // Zahlen je Produkt
  const produktTabelle = document.getElementById("statistik-produkte-liste");
  if (s.produkte.length === 0) {
    zeigeLeer(produktTabelle, 4, "Noch keine Produkte angesehen oder in den Warenkorb gelegt.");
  } else {
    s.produkte.forEach(function (p) {
      fuegeZeileAn(produktTabelle, [
        p.name || "Produkt " + p.id,
        String(p.angesehen),
        String(p.hineingelegt),
        String(p.entfernt)
      ], [1, 2, 3]);
    });
  }

  document.getElementById("statistik-inhalt").hidden = false;
}

// Lädt die Statistik GETRENNT von den anderen Übersichten:
// Klappt sie nicht, erscheinen Kunden, Produkte und Bestellungen trotzdem.
async function ladeStatistik(verbindung) {
  try {
    const antwort = await verbindung.rpc("statistik_auswerten");
    if (antwort.error) throw antwort.error;
    zeigeStatistik(antwort.data);
  } catch (fehler) {
    console.warn("Statistik konnte nicht geladen werden:", fehler);
    document.getElementById("statistik-zeitraum").textContent = "";
    document.getElementById("statistik-fehler").textContent =
      "Die Statistik konnte gerade nicht geladen werden. Bitte versuche es später noch einmal.";
  }
}


// ---------- 2c. A/B-Test (ab-test.md) ----------
// Alle Zahlen rechnet die Datenbank (Funktion ab_test_auswerten, supabase/schema.sql Teil 9c).
// Hier wird nur geschrieben und mit den vorab festgelegten Grenzen aus ab-test.md
// verglichen (Zuteilung 40 bis 60 %, Intervall über oder unter 0).
// Werte kommen immer mit textContent auf die Seite, nie mit innerHTML.

// 7.5 -> "+7,5 Prozentpunkte"; leer -> "–"
function alsProzentpunkte(wert) {
  if (wert === null || wert === undefined) return "–";
  return Number(wert).toLocaleString("de-DE", {
    minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero"
  }) + " Prozentpunkte";
}

// Quote mit Grundlage: "20,0 % (8 von 40)"; Grundlage 0 -> "–"
function quoteMitGrundlage(quote, teil, ganz) {
  if (!ganz) return "–";
  return alsProzent(quote) + " (" + teil + " von " + ganz + ")";
}

// Eine Zeile der A/B-Tabelle: Name der Kennzahl als Zeilenkopf, dann A und B
function fuegeAbZeileAn(tabelle, name, wertA, wertB) {
  const zeile = document.createElement("tr");
  const kopf = document.createElement("th");
  kopf.scope = "row";
  kopf.textContent = name;
  zeile.appendChild(kopf);
  [wertA, wertB].forEach(function (wert) {
    const zelle = document.createElement("td");
    zelle.textContent = wert;
    zeile.appendChild(zelle);
  });
  tabelle.appendChild(zeile);
}

function zeigeAbTest(r) {
  const zeitraum = document.getElementById("ab-zeitraum");
  const gesamt = r.sitzungen_a + r.sitzungen_b;
  if (gesamt === 0) {
    zeitraum.textContent = "Noch keine Besuche mit Fassung. Gezählt wird, sobald der Test online ist und Besucher der Statistik zustimmen.";
    return;
  }
  zeitraum.textContent = "Zeitraum: " + alsDatum(r.von) + " bis " + alsDatum(r.bis);

  // Zuteilung: Soll etwa 50 : 50
  document.getElementById("ab-zuteilung").textContent =
    "Zuteilung: " + anzahlText(r.sitzungen_a, "Besuch", "Besuche") + " mit Fassung A, " +
    anzahlText(r.sitzungen_b, "Besuch", "Besuche") + " mit Fassung B (Anteil B: " +
    alsProzent(r.anteil_b) + ", Soll: etwa 50 %).";   //  : "50" und "%" nicht trennen

  // Warnzeichen aus ab-test.md, Abschnitt 7
  const warnungen = [];
  if (gesamt >= 100 && (r.anteil_b < 40 || r.anteil_b > 60)) {
    warnungen.push("Die Zuteilung weicht mehr als 10 Prozentpunkte von 50 % ab. Bitte die Technik prüfen.");
  }
  if (r.uneinheitlich > 0) {
    warnungen.push(anzahlText(r.uneinheitlich, "Besuch hat", "Besuche haben") +
      " beide Fassungen gesehen (Soll: 0). Sie zählen nicht mit. Bitte die Technik prüfen.");
  }
  document.getElementById("ab-warnung").textContent =
    warnungen.length > 0 ? "Warnzeichen: " + warnungen.join(" ") : "";

  // Tabelle: Kennzahlen je Fassung
  const a = r.a, b = r.b;
  const tabelle = document.getElementById("ab-liste");
  fuegeAbZeileAn(tabelle, "Besuche mit Produktseite (Grundlage)",
    String(a.produktbesuche), String(b.produktbesuche));
  fuegeAbZeileAn(tabelle, "Warenkorb-Quote (Hauptkennzahl)",
    quoteMitGrundlage(a.warenkorb_quote, a.mit_warenkorb, a.produktbesuche),
    quoteMitGrundlage(b.warenkorb_quote, b.mit_warenkorb, b.produktbesuche));
  fuegeAbZeileAn(tabelle, "Bestellquote (Leitplanke 1, darf nicht sinken)",
    quoteMitGrundlage(a.bestellquote, a.mit_bestellung, a.produktbesuche),
    quoteMitGrundlage(b.bestellquote, b.mit_bestellung, b.produktbesuche));
  fuegeAbZeileAn(tabelle, "Wieder entfernt (Leitplanke 2, darf nicht steigen)",
    quoteMitGrundlage(a.entfernen_quote, a.mit_entfernen, a.mit_add_to_cart),
    quoteMitGrundlage(b.entfernen_quote, b.mit_entfernen, b.mit_add_to_cart));
  fuegeAbZeileAn(tabelle, "Ø Warenwert je Bestellung (nur beobachten)",
    a.warenwert_cent === null ? "–" : centAlsEuro(Number(a.warenwert_cent)) + " (" + anzahlText(a.bestellungen, "Bestellung", "Bestellungen") + ")",
    b.warenwert_cent === null ? "–" : centAlsEuro(Number(b.warenwert_cent)) + " (" + anzahlText(b.bestellungen, "Bestellung", "Bestellungen") + ")");

  // Ergebnis der Hauptkennzahl mit 95-%-Vertrauensintervall
  const unterschied = document.getElementById("ab-unterschied");
  const einordnung = document.getElementById("ab-einordnung");
  if (r.intervall_unten === null || r.intervall_oben === null) {
    unterschied.textContent = "Noch kein Vergleich möglich: Es fehlen Besuche mit Produktseite in einer der beiden Fassungen.";
    einordnung.textContent = "";
  } else {
    unterschied.textContent = "Unterschied B minus A: " + alsProzentpunkte(r.unterschied) +
      ". 95-%-Vertrauensintervall: " + alsProzentpunkte(r.intervall_unten) + " bis " + alsProzentpunkte(r.intervall_oben) + ".";
    let text;
    if (r.intervall_unten > 0) {
      text = "Das Intervall liegt ganz über 0: Bei der Hauptkennzahl ist B nachweislich besser. Für die Entscheidung auch die Leitplanken prüfen.";
    } else if (r.intervall_oben < 0) {
      text = "Das Intervall liegt ganz unter 0: Bei der Hauptkennzahl ist B nachweislich schlechter.";
    } else {
      text = "Das Intervall schließt 0 ein: kein Nachweis eines Unterschieds. Das heißt nicht „kein Unterschied“, sondern: Mit diesen Zahlen lässt sich keiner zeigen.";
    }
    if (Math.min(a.produktbesuche, b.produktbesuche) < 30) {
      text += " Achtung: Unter 30 Produktbesuchen je Fassung ist das Intervall nur grob.";
    }
    einordnung.textContent = text;
  }

  document.getElementById("ab-inhalt").hidden = false;
}

// Lädt den A/B-Test GETRENNT: Klappt er nicht, erscheint der Rest trotzdem.
async function ladeAbTest(verbindung) {
  try {
    const antwort = await verbindung.rpc("ab_test_auswerten");
    if (antwort.error) throw antwort.error;
    zeigeAbTest(antwort.data);
  } catch (fehler) {
    console.warn("A/B-Test konnte nicht geladen werden:", fehler);
    document.getElementById("ab-zeitraum").textContent = "";
    document.getElementById("ab-fehler").textContent =
      "Der A/B-Test konnte gerade nicht geladen werden. Bitte versuche es später noch einmal.";
  }
}


// ---------- 2d. Chat-Assistent: Kosten und Nutzung (Tag 54, Teil C) ----------
// Alle Zahlen rechnet die Datenbank (Funktion chat_auswerten, supabase/chat_auswertung.sql).
// Hier wird nur geschrieben, immer mit textContent.

// 0.0123 -> "0,0123 $" (kleine Beträge mit bis zu 4 Nachkommastellen)
function alsDollar(wert) {
  return Number(wert || 0).toLocaleString("de-DE", {
    style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 4
  });
}

// 12345 -> "12.345"
function alsZahl(wert) {
  return wert === null || wert === undefined ? "–" : Number(wert).toLocaleString("de-DE");
}

// "2026-12-10" -> "10.12.2026" (ohne Umrechnung der Zeitzone)
function tagAlsText(tag) {
  const teile = String(tag).split("-");
  return teile.length === 3 ? teile[2] + "." + teile[1] + "." + teile[0] : String(tag);
}

// Was die Fehlercodes bedeuten (siehe datenmodell.md, chat_protokoll)
const FEHLER_BEDEUTUNG = {
  kein_schluessel: "Claude-Schlüssel fehlt in Supabase (Secrets)",
  keine_produktdaten: "Datenbank lieferte keine Produktdaten, Claude nicht gefragt",
  keine_faq: "Datenbank lieferte keine häufigen Fragen, Claude nicht gefragt",
  abgelehnt: "Claude hat aus Sicherheitsgründen abgelehnt",
  zeitueberschreitung: "Claude hat nicht rechtzeitig geantwortet",
  claude_400: "Anfrage abgelehnt, z. B. Guthaben leer (Logs der Funktion ansehen)",
  claude_401: "Claude-Schlüssel ungültig oder gesperrt",
  claude_429: "Zu viele Anfragen an Claude",
  claude_529: "Claude überlastet",
  unbekannt: "Unbekannter Fehler (Logs der Funktion ansehen)"
};

// Zeile mit Zeilenkopf: "Antworten gesamt | 42"
function fuegeKopfZeileAn(tabelle, name, wert) {
  const zeile = document.createElement("tr");
  const kopf = document.createElement("th");
  kopf.scope = "row";
  kopf.textContent = name;
  const zelle = document.createElement("td");
  zelle.className = "zahl";
  zelle.textContent = wert;
  zeile.appendChild(kopf);
  zeile.appendChild(zelle);
  tabelle.appendChild(zeile);
}

function zeigeChatAuswertung(c) {
  const zeitraum = document.getElementById("chat-zeitraum");
  if (c.gesamt.antworten === 0) {
    zeitraum.textContent = "Noch keine Einträge im Chat-Protokoll.";
    return;
  }
  zeitraum.textContent = "Protokoll seit " + alsDatum(c.von) + " · " +
    anzahlText(c.gesamt.antworten, "Antwort", "Antworten") + " in " +
    anzahlText(c.gesamt.gespraeche, "Gespräch", "Gesprächen") + " · Stand " +
    new Date(c.stand).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) + " Uhr";

  // Kennzahlen
  document.getElementById("chat-kosten-monat").textContent = alsDollar(c.monat.kosten);
  document.getElementById("chat-budget").textContent =
    String(c.monat.budget_anteil).replace(".", ",") + " % vom Budget (" + alsDollar(c.budget_usd) + "), " +
    anzahlText(c.monat.antworten, "Antwort", "Antworten") + ".";
  document.getElementById("chat-hochrechnung").textContent = alsDollar(c.monat.hochrechnung);
  document.getElementById("chat-hochrechnung-text").textContent =
    c.monat.hochrechnung > c.budget_usd
      ? "Achtung: Geht es so weiter, wird das Budget in diesem Monat überschritten."
      : "Geht es so weiter wie bisher, bleibt der Monat im Budget.";
  document.getElementById("chat-kosten-heute").textContent = alsDollar(c.heute.kosten);
  document.getElementById("chat-heute-text").textContent =
    anzahlText(c.heute.antworten, "Antwort", "Antworten") + " heute (UTC), " +
    alsZahl(c.heute.tokens_ein) + " Tokens ein, " + alsZahl(c.heute.tokens_aus) + " aus.";
  document.getElementById("chat-fehlerquote").textContent = alsProzent(c.gesamt.fehler_quote);
  document.getElementById("chat-fehler-text").textContent =
    c.gesamt.fehler + " von " + c.gesamt.antworten + " Anfragen mit Fehler, " +
    c.gesamt.abgeschnitten + " Antworten abgeschnitten (Grenze 400 Tokens).";

  // Tokens und Durchschnitt
  const gesamt = document.getElementById("chat-gesamt-liste");
  fuegeKopfZeileAn(gesamt, "Kosten gesamt", alsDollar(c.gesamt.kosten));
  fuegeKopfZeileAn(gesamt, "Tokens Eingabe gesamt", alsZahl(c.gesamt.tokens_ein));
  fuegeKopfZeileAn(gesamt, "Tokens Ausgabe gesamt", alsZahl(c.gesamt.tokens_aus));
  fuegeKopfZeileAn(gesamt, "Ø Tokens Eingabe je Antwort", alsZahl(c.gesamt.schnitt_tokens_ein));
  fuegeKopfZeileAn(gesamt, "Ø Tokens Ausgabe je Antwort", alsZahl(c.gesamt.schnitt_tokens_aus));
  fuegeKopfZeileAn(gesamt, "Ø Kosten je Antwort", alsDollar(c.gesamt.kosten_je_antwort));
  fuegeKopfZeileAn(gesamt, "Ø Kosten je Gespräch (nur Chat)", alsDollar(c.gesamt.kosten_je_gespraech));
  fuegeKopfZeileAn(gesamt, "Antwortvorschläge (Verwaltung)",
    (c.gesamt.vorschlaege || 0) + " für zusammen " + alsDollar(c.gesamt.kosten_vorschlaege));
  fuegeKopfZeileAn(gesamt, "Ø Antwortzeit",
    c.gesamt.schnitt_antwortzeit_ms === null ? "–"
      : (c.gesamt.schnitt_antwortzeit_ms / 1000).toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " Sekunden");

  // Die letzten 14 Tage
  const tage = document.getElementById("chat-tage-liste");
  c.je_tag.forEach(function (t) {
    fuegeZeileAn(tage, [tagAlsText(t.tag), String(t.antworten), alsDollar(t.kosten), String(t.fehler)], [1, 2, 3]);
  });

  // Je Anweisung und Modell
  const versionen = document.getElementById("chat-version-liste");
  c.je_version.forEach(function (v) {
    fuegeZeileAn(versionen, [(v.art === "vorschlag" ? "Vorschlag " : "Chat ") + v.version, v.modell, String(v.antworten), alsDollar(v.kosten),
      alsZahl(v.schnitt_tokens_ein), alsZahl(v.schnitt_tokens_aus)], [0, 2, 3, 4, 5]);
  });

  // Fehler nach Ursache
  const fehler = document.getElementById("chat-fehlercodes-liste");
  if (c.fehlercodes.length === 0) {
    zeigeLeer(fehler, 3, "Keine Fehler.");
  } else {
    c.fehlercodes.forEach(function (f) {
      fuegeZeileAn(fehler, [f.code, FEHLER_BEDEUTUNG[f.code] || "–", String(f.anzahl)], [2]);
    });
  }

  // Die 5 teuersten Gespräche
  const teuer = document.getElementById("chat-teuer-liste");
  c.teuerste_gespraeche.forEach(function (g) {
    fuegeZeileAn(teuer, [g.kurz + " …", alsDatum(g.beginn), String(g.antworten), alsDollar(g.kosten)], [2, 3]);
  });

  // Seiten und Geräte
  const wo = document.getElementById("chat-wo-liste");
  c.seiten.forEach(function (s) { fuegeZeileAn(wo, [s.seite, String(s.antworten)], [1]); });
  c.geraete.forEach(function (g) {
    fuegeZeileAn(wo, [g.geraet === "handy" ? "Gerät: Handy" : g.geraet === "desktop" ? "Gerät: Computer" : "Gerät: unbekannt",
      String(g.antworten)], [1]);
  });

  document.getElementById("chat-inhalt").hidden = false;
}

async function ladeChatAuswertung(verbindung) {
  try {
    const antwort = await verbindung.rpc("chat_auswerten");
    if (antwort.error) throw antwort.error;
    zeigeChatAuswertung(antwort.data);
  } catch (fehler) {
    console.warn("Chat-Auswertung konnte nicht geladen werden:", fehler);
    document.getElementById("chat-zeitraum").textContent = "";
    document.getElementById("chat-fehler").textContent =
      "Die Zahlen zum Chat-Assistenten konnten gerade nicht geladen werden. Bitte versuche es später noch einmal.";
  }
}


// ---------- 2d2. Chat: Fragen der letzten 30 Tage (15.12.2026, chat-fragen-plan.md) ----------
// Die Fragen gibt die Funktion chat_fragen_lesen heraus (supabase/chat_fragen.sql):
// nur für Admins, nur Fragen (keine Antworten, keine Kosten), höchstens 50, neueste zuerst.
// Die Tabelle chat_protokoll selbst bleibt für die Website gesperrt.
// Kundentexte können HTML oder Skript-Text enthalten. Darum nur textContent (über fuegeZeileAn).

const STATUS_TEXT = { ok: "ok", abgeschnitten: "abgeschnitten", fehler: "Fehler" };
const GERAET_TEXT = { handy: "Handy", desktop: "Computer" };

// Zeitstempel -> "15.12.2026, 14:32" (deutsche Ortszeit)
function alsDatumUhrzeit(zeit) {
  return new Date(zeit).toLocaleString("de-DE", {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
  });
}

function zeigeChatFragen(fragen) {
  const stand = document.getElementById("chat-fragen-stand");
  const tabelle = document.getElementById("chat-fragen-liste");

  if (!Array.isArray(fragen) || fragen.length === 0) {
    stand.textContent = "In den letzten 30 Tagen wurden keine Fragen gestellt.";
    return;
  }

  stand.textContent = anzahlText(fragen.length, "Frage", "Fragen") +
    (fragen.length >= 50 ? " (die neuesten 50)" : "") + " · Stand " +
    new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) + " Uhr";

  fragen.forEach(function (f) {
    const zeile = fuegeZeileAn(tabelle, [
      alsDatumUhrzeit(f.erstellt_am),
      (f.gespraech || "–") + " · Nr. " + f.frage_nr,
      f.frage || "–",
      f.seite || "–",
      GERAET_TEXT[f.geraet] || "–",
      STATUS_TEXT[f.status] || String(f.status)
    ]);
    zeile.children[2].className = "chat-frage-text";
  });

  document.getElementById("chat-fragen-inhalt").hidden = false;
}

async function ladeChatFragen(verbindung) {
  try {
    const antwort = await verbindung.rpc("chat_fragen_lesen");
    if (antwort.error) throw antwort.error;
    zeigeChatFragen(antwort.data);
  } catch (fehler) {
    console.warn("Chat-Fragen konnten nicht geladen werden:", fehler);
    document.getElementById("chat-fragen-stand").textContent = "";
    document.getElementById("chat-fragen-fehler").textContent =
      "Die Fragen aus dem Chat konnten gerade nicht geladen werden. Bitte versuche es später noch einmal.";
  }
}


// ---------- 2e. Kontaktanfragen (Tag 54, Teil B/C) ----------
// Liest die Tabelle kontaktanfragen direkt (RLS: nur der Admin sieht etwas).
// Ändern darf der Admin nur den Status (Spaltenrecht in supabase/kontaktanfragen.sql).
// Bonus 2: Knopf "Antwort vorschlagen". Die Funktion chat bekommt nur die Nummer
// der Anfrage und das Login, lädt das Anliegen selbst und fragt Claude.
// Der Entwurf erscheint in einem Textfeld.
// Bonus 3 (seit 11.12.2026): Knopf "Antwort senden" mit Rückfrage. Die Funktion chat
// bekommt nur die Nummer, den Text und das Login. Die Empfänger-Adresse holt sie selbst
// aus der Datenbank, sendet über Brevo (nur an Test-Adressen) und trägt die Antwort ein.

const entwuerfe = new Map();   // Anfrage-Nummer -> Entwurf (nur im Arbeitsspeicher)

// Login-Token für die Funktion chat (nur Admins kommen damit durch)
async function holeToken(verbindung) {
  const sitzung = await verbindung.auth.getSession();
  const token = sitzung.data.session && sitzung.data.session.access_token;
  if (!token) throw new Error("Nicht angemeldet");
  return token;
}

// Bonus 3: Antwort per E-Mail senden (nach Rückfrage)
async function sendeAntwort(verbindung, anfrage, feld, knopf) {
  const text = feld.value.trim();
  const fehlerText = document.getElementById("anfragen-fehler");
  const erfolgText = document.getElementById("anfragen-erfolg");
  fehlerText.textContent = "";
  erfolgText.textContent = "";
  if (text === "") {
    fehlerText.textContent = "Bitte schreibe zuerst eine Antwort.";
    feld.focus();
    return;
  }
  if (/\[[^\]]*\]/.test(text)) {
    fehlerText.textContent =
      "Im Text stehen noch Lücken in eckigen Klammern. Bitte fülle sie aus oder lösche sie.";
    feld.focus();
    return;
  }
  const ok = window.confirm(
    "Antwort jetzt per E-Mail an " + anfrage.email + " senden?\n\nDas lässt sich nicht rückgängig machen.");
  if (!ok) return;

  knopf.disabled = true;
  const alterText = knopf.textContent;
  knopf.textContent = "Wird gesendet …";
  try {
    const token = await holeToken(verbindung);
    const antwort = await fetch(SUPABASE_URL + "/functions/v1/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
      body: JSON.stringify({ art: "senden", anfrage_id: anfrage.id, antwort_text: text })
    });
    const daten = await antwort.json().catch(function () { return {}; });
    if (!antwort.ok || daten.ok !== true) {
      throw new Error(typeof daten.fehler === "string" ? daten.fehler : "Fehler " + antwort.status);
    }
    entwuerfe.delete(anfrage.id);
    erfolgText.textContent = "Die Antwort an " + anfrage.email + " wurde gesendet.";
    ladeAnfragen(verbindung);
  } catch (fehler) {
    console.warn("Antwort nicht gesendet:", fehler);
    fehlerText.textContent = "Die Antwort wurde nicht gesendet (" + fehler.message + ").";
    knopf.textContent = alterText;
    knopf.disabled = false;
  }
}

// Zeile unter der Anfrage mit Textfeld für den Entwurf
function zeigeEntwurfZeile(verbindung, zeile, anfrage, text) {
  const id = anfrage.id;
  let entwurfZeile = zeile.nextElementSibling;
  if (!entwurfZeile || !entwurfZeile.classList.contains("entwurf-zeile")) {
    entwurfZeile = document.createElement("tr");
    entwurfZeile.className = "entwurf-zeile";
    zeile.after(entwurfZeile);
  }
  entwurfZeile.textContent = "";
  const zelle = document.createElement("td");
  zelle.colSpan = 6;

  const label = document.createElement("label");
  label.htmlFor = "entwurf-" + id;
  label.textContent = "Antwortvorschlag (KI-Entwurf, bitte prüfen und anpassen)";
  const feld = document.createElement("textarea");
  feld.id = "entwurf-" + id;
  feld.className = "entwurf-feld";
  feld.rows = 9;
  feld.maxLength = 3000;
  feld.value = text;
  feld.addEventListener("input", function () { entwuerfe.set(id, feld.value); });

  const hinweis = document.createElement("p");
  hinweis.className = "wk-hinweis";
  hinweis.textContent = "Gesendet wird erst mit „Antwort senden“ (vorbereitet; im Demo-Shop ist kein " +
    "E-Mail-Dienst verbunden). Lücken in eckigen Klammern füllst du vorher selbst aus.";

  // Bonus 3: Antwort senden
  const senden = document.createElement("button");
  senden.type = "button";
  senden.className = "button anfrage-knopf";
  senden.textContent = "Antwort senden";
  senden.addEventListener("click", function () {
    sendeAntwort(verbindung, anfrage, feld, senden);
  });

  const schliessen = document.createElement("button");
  schliessen.type = "button";
  schliessen.className = "button hell anfrage-knopf";
  schliessen.textContent = "Entwurf schließen";
  schliessen.addEventListener("click", function () {
    entwuerfe.delete(id);
    entwurfZeile.remove();
  });

  zelle.appendChild(label);
  zelle.appendChild(feld);
  zelle.appendChild(hinweis);
  zelle.appendChild(senden);
  zelle.appendChild(schliessen);
  entwurfZeile.appendChild(zelle);
  return feld;
}

async function holeVorschlag(verbindung, anfrage, knopf, zeile) {
  const id = anfrage.id;
  knopf.disabled = true;
  const alterText = knopf.textContent;
  knopf.textContent = "Wird erstellt …";
  document.getElementById("anfragen-fehler").textContent = "";
  document.getElementById("anfragen-erfolg").textContent = "";
  try {
    const token = await holeToken(verbindung);
    const antwort = await fetch(SUPABASE_URL + "/functions/v1/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
      body: JSON.stringify({
        art: "vorschlag",
        anfrage_id: id,
        geraet: window.matchMedia("(max-width: 800px)").matches ? "handy" : "desktop"
      })
    });
    const daten = await antwort.json().catch(function () { return {}; });
    if (!antwort.ok || typeof daten.entwurf !== "string") {
      throw new Error(typeof daten.fehler === "string" ? daten.fehler : "Fehler " + antwort.status);
    }
    entwuerfe.set(id, daten.entwurf);
    zeigeEntwurfZeile(verbindung, zeile, anfrage, daten.entwurf).focus();
  } catch (fehler) {
    console.warn("Antwortvorschlag nicht möglich:", fehler);
    document.getElementById("anfragen-fehler").textContent =
      "Der Antwortvorschlag konnte gerade nicht erstellt werden (" + fehler.message + ").";
  }
  knopf.textContent = alterText;
  knopf.disabled = false;
}

function zeigeAnfragen(verbindung, anfragen) {
  const tabelle = document.getElementById("anfragen-liste");
  tabelle.textContent = "";
  const offen = anfragen.filter(function (a) { return a.status === "neu"; }).length;
  document.getElementById("anfragen-anzahl").textContent =
    anzahlText(anfragen.length, "Anfrage", "Anfragen") + ", davon " + offen + " offen.";

  if (anfragen.length === 0) {
    zeigeLeer(tabelle, 6, "Noch keine Kontaktanfragen.");
    return;
  }

  anfragen.forEach(function (a) {
    const zeile = fuegeZeileAn(tabelle, [
      new Date(a.erstellt_am).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" }),
      a.name || "–",
      a.email,
      a.anliegen,
      (a.status === "neu" ? "offen" : "erledigt") +
        (a.beantwortet_am
          ? ", beantwortet am " + new Date(a.beantwortet_am).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" })
          : "")
    ]);
    if (a.status === "erledigt") zeile.className = "inaktiv";

    // Knopf: Status umschalten
    const zelle = document.createElement("td");
    const knopf = document.createElement("button");
    knopf.type = "button";
    knopf.className = "button hell anfrage-knopf";
    knopf.textContent = a.status === "neu" ? "Als erledigt markieren" : "Wieder öffnen";
    knopf.addEventListener("click", async function () {
      knopf.disabled = true;
      const neuerStatus = a.status === "neu" ? "erledigt" : "neu";
      const antwort = await verbindung.from("kontaktanfragen")
        .update({ status: neuerStatus }).eq("id", a.id).select("id");
      if (antwort.error || !antwort.data || antwort.data.length !== 1) {
        console.warn("Status konnte nicht geändert werden:", antwort.error);
        document.getElementById("anfragen-fehler").textContent =
          "Der Status konnte gerade nicht geändert werden. Bitte versuche es später noch einmal.";
        knopf.disabled = false;
        return;
      }
      document.getElementById("anfragen-fehler").textContent = "";
      ladeAnfragen(verbindung);
    });
    zelle.appendChild(knopf);

    if (a.beantwortet_am) {
      // Bonus 3: schon beantwortet -> gesendete Antwort zum Aufklappen, kein zweites Senden
      const gesendet = document.createElement("details");
      gesendet.className = "gesendet";
      const titel = document.createElement("summary");
      titel.textContent = "Gesendete Antwort";
      const text = document.createElement("p");
      text.textContent = a.antwort_text || "";
      gesendet.appendChild(titel);
      gesendet.appendChild(text);
      zelle.appendChild(gesendet);
    } else {
      // Bonus 2: Antwortvorschlag von Claude
      const vorschlagKnopf = document.createElement("button");
      vorschlagKnopf.type = "button";
      vorschlagKnopf.className = "button hell anfrage-knopf";
      vorschlagKnopf.textContent = "Antwort vorschlagen";
      vorschlagKnopf.addEventListener("click", function () {
        holeVorschlag(verbindung, a, vorschlagKnopf, zeile);
      });
      zelle.appendChild(vorschlagKnopf);
    }
    zeile.appendChild(zelle);

    // Ein schon erstellter Entwurf bleibt sichtbar, auch nach "Als erledigt markieren"
    if (entwuerfe.has(a.id) && !a.beantwortet_am) {
      zeigeEntwurfZeile(verbindung, zeile, a, entwuerfe.get(a.id));
    }
  });
}

async function ladeAnfragen(verbindung) {
  try {
    const antwort = await verbindung.from("kontaktanfragen")
      .select("id, erstellt_am, name, email, anliegen, status, antwort_text, beantwortet_am")
      .order("status", { ascending: false })            // "neu" vor "erledigt"
      .order("erstellt_am", { ascending: false });
    if (antwort.error) throw antwort.error;
    zeigeAnfragen(verbindung, antwort.data);
  } catch (fehler) {
    console.warn("Kontaktanfragen konnten nicht geladen werden:", fehler);
    document.getElementById("anfragen-anzahl").textContent = "";
    document.getElementById("anfragen-fehler").textContent =
      "Die Kontaktanfragen konnten gerade nicht geladen werden. Bitte versuche es später noch einmal.";
  }
}


// ---------- 3. Kein Zugriff ----------
function zeigeKeinZugriff() {
  verwaltungLaden.hidden = true;
  const inhalt = document.getElementById("verwaltung-inhalt");
  inhalt.innerHTML = `
    <div class="wk-leer">
      <h2 id="kein-zugriff-titel" tabindex="-1">Kein Zugriff</h2>
      <p>Diese Seite ist nur für Admins. Dein Kundenkonto hat keine Admin-Rechte.</p>
      <a class="button" href="konto.html">Zu Mein Konto</a>
    </div>`;
  // Fokus auf die Überschrift: Screenreader lesen den Hinweis sofort vor
  document.getElementById("kein-zugriff-titel").focus();
}


// ---------- 4. Beim Öffnen: angemeldet? Admin? Dann laden ----------
async function ladeVerwaltung() {
  const verbindung = holeKontoVerbindung();

  // Angemeldet? Wenn nicht: zur Anmeldung
  const sitzung = await verbindung.auth.getSession();
  if (!sitzung.data.session) {
    location.replace("anmelden.html");
    return;
  }

  // Admin? Fragt die Datenbank-Funktion ist_admin() (siehe supabase/schema.sql).
  // Sie antwortet nur mit ja oder nein über das eigene Konto.
  const admin = await verbindung.rpc("ist_admin");
  if (admin.error) throw admin.error;
  if (admin.data !== true) {
    zeigeKeinZugriff();
    return;
  }

  // Statistik und A/B-Test starten sofort und laufen nebenher (eigene Fehlermeldungen, siehe 2b und 2c)
  ladeStatistik(verbindung);
  ladeAbTest(verbindung);
  ladeChatAuswertung(verbindung);
  ladeChatFragen(verbindung);
  ladeAnfragen(verbindung);
  // CMS für die häufigen Fragen (js/verwaltung-faq.js, Tag 56)
  if (typeof ladeFaqPflege === "function") ladeFaqPflege(verbindung);

  // Alle drei Übersichten gleichzeitig laden (schneller als nacheinander)
  const antworten = await Promise.all([
    verbindung.from("profiles")
      .select("vorname, nachname, strasse, hausnummer, plz, ort, rolle, erstellt_am")
      .order("erstellt_am", { ascending: true }),
    verbindung.from("produkte")
      .select("id, name, kategorie, preis_cent, aktiv")
      .order("id", { ascending: true }),
    verbindung.from("bestellungen")
      .select("id, bestellt_am, kunden_id, status, liefer_plz, liefer_ort, gesamt_cent")
      .order("bestellt_am", { ascending: false })
  ]);

  const fehler = antworten.find(function (a) { return a.error; });
  if (fehler) throw fehler.error;

  zeigeKunden(antworten[0].data);
  zeigeProdukte(antworten[1].data);
  zeigeBestellungen(antworten[2].data);

  verwaltungLaden.hidden = true;
  verwaltungBereich.hidden = false;
}


// ---------- Start ----------
ladeVerwaltung().catch(function (fehler) {
  console.warn("Verwaltung konnte nicht geladen werden:", fehler);
  verwaltungLaden.hidden = true;
  verwaltungFehler.textContent = fehlerAufDeutsch(fehler);
});
