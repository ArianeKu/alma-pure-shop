// js/verwaltung.js
// Skript der Seite verwaltung.html (nur für Admins):
// Statistik, A/B-Test und Übersicht über Kundenkonten, Produkte und Bestellungen. Hier wird nur gelesen, nichts geändert.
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
      "Die Statistik konnte gerade nicht geladen werden. Bitte versuchen Sie es später noch einmal.";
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
      "Der A/B-Test konnte gerade nicht geladen werden. Bitte versuchen Sie es später noch einmal.";
  }
}


// ---------- 3. Kein Zugriff ----------
function zeigeKeinZugriff() {
  verwaltungLaden.hidden = true;
  const inhalt = document.getElementById("verwaltung-inhalt");
  inhalt.innerHTML = `
    <div class="wk-leer">
      <h2 id="kein-zugriff-titel" tabindex="-1">Kein Zugriff</h2>
      <p>Diese Seite ist nur für Admins. Ihr Kundenkonto hat keine Admin-Rechte.</p>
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
