// js/verwaltung.js
// Skript der Seite verwaltung.html (nur für Admins):
// Übersicht über Kundenkonten, Produkte und Bestellungen. Hier wird nur gelesen, nichts geändert.
// Braucht vorher: vendor/supabase-js-2.119.0.js, supabase-config.js, konto.js
//
// Wer darf was sehen?
//   1. Nicht angemeldet       -> weiter zur Anmeldung
//   2. Angemeldet, kein Admin -> Hinweis "Kein Zugriff"
//   3. Admin                  -> die drei Übersichten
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
