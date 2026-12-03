// js/kontoseite.js
// Skript der Seite konto.html ("Mein Konto"):
// Name und E-Mail zeigen, Adresse ändern, abmelden.
// Braucht vorher: formular.js, vendor/supabase-js-2.119.0.js, supabase-config.js, konto.js
//
// Wichtig: Namen und Adressen können beliebige Zeichen enthalten, auch HTML.
// Darum zeigen wir sie immer mit textContent (als reinen Text), nie mit innerHTML.

const kontoInhalt = document.getElementById("konto-inhalt");
const kontoLaden = document.getElementById("konto-laden");
const kontoFehler = document.getElementById("konto-fehler");
const kontoBereich = document.getElementById("konto-bereich");

const formular = document.getElementById("adress-formular");
const meldung = document.getElementById("formular-meldung");
const gespeichert = document.getElementById("adresse-gespeichert");
const speichernButton = formular.querySelector('button[type="submit"]');
const abmeldenButton = document.getElementById("abmelden");

const HOECHSTLAENGE = 100;

// ID der angemeldeten Person (aus dem Login), wird beim Laden gesetzt
let nutzerId = null;


// ---------- 1. Beim Öffnen: angemeldet? Dann Profil laden ----------
async function ladeKonto() {
  const verbindung = holeKontoVerbindung();

  // Gibt es einen gültigen Ausweis? Wenn nicht: zur Anmeldung
  const sitzung = await verbindung.auth.getSession();
  const session = sitzung.data.session;
  if (!session) {
    location.replace("anmelden.html");
    return;
  }
  nutzerId = session.user.id;

  // Profil lesen. Die Datenbank-Regel (RLS) gibt ohnehin nur das eigene Profil heraus.
  // maybeSingle: genau eine Zeile erwartet, keine ist auch in Ordnung (dann null)
  const antwort = await verbindung
    .from("profiles")
    .select("vorname, nachname, strasse, hausnummer, plz, ort, rolle")
    .eq("id", nutzerId)
    .maybeSingle();

  if (antwort.error) {
    console.warn("Profil konnte nicht geladen werden:", antwort.error);
    zeigeLadeFehler("Ihre Angaben konnten gerade nicht geladen werden. Bitte versuchen Sie es später noch einmal.");
    return;
  }

  zeigeKonto(session.user.email, antwort.data);
}

function zeigeLadeFehler(text) {
  kontoLaden.hidden = true;
  kontoFehler.textContent = text;
}


// ---------- 2. Name, E-Mail und Adresse anzeigen ----------
function zeigeKonto(email, profil) {
  const name = profil ? [profil.vorname, profil.nachname].filter(Boolean).join(" ") : "";
  document.getElementById("konto-name").textContent = name || "keine Angabe";
  document.getElementById("konto-email").textContent = email;

  if (profil) {
    // Gespeicherte Adresse ins Formular eintragen (leere Felder bleiben leer)
    formular.strasse.value = profil.strasse || "";
    formular.hausnummer.value = profil.hausnummer || "";
    formular.plz.value = profil.plz || "";
    formular.ort.value = profil.ort || "";

    // Admins sehen zusätzlich den Weg zur Verwaltung.
    // Das ist nur die Anzeige; welche Daten jemand bekommt, entscheidet die Datenbank (RLS).
    document.getElementById("verwaltung-karte").hidden = profil.rolle !== "admin";
  } else {
    // Sollte nicht vorkommen: Das Profil legt die Datenbank beim Registrieren an
    formular.hidden = true;
    kontoFehler.textContent = "Zu Ihrem Konto wurde kein Profil gefunden. Die Adresse kann deshalb nicht gespeichert werden.";
  }

  kontoLaden.hidden = true;
  kontoBereich.hidden = false;
}


// ---------- 3. Adresse ändern ----------
function pflichtfeld(meldungLeer) {
  return function (wert) {
    if (!wert) return meldungLeer;
    if (wert.length > HOECHSTLAENGE) return "Bitte höchstens " + HOECHSTLAENGE + " Zeichen.";
    return "";
  };
}

const regeln = [
  { id: "strasse",    pruefe: pflichtfeld("Bitte geben Sie Ihre Straße ein.") },
  { id: "hausnummer", pruefe: pflichtfeld("Bitte geben Sie Ihre Hausnummer ein.") },
  { id: "plz", pruefe: function (wert) {
      if (!wert) return "Bitte geben Sie Ihre Postleitzahl ein.";
      if (!/^\d{5}$/.test(wert)) return "Eine Postleitzahl hat genau 5 Ziffern, z. B. 01099.";
      return "";
    } },
  { id: "ort",        pruefe: pflichtfeld("Bitte geben Sie Ihren Ort ein.") }
];

async function speichereAdresse() {
  gespeichert.textContent = "";
  setzeWartend(speichernButton, true, "Wird gespeichert …");

  try {
    // Nur diese vier Spalten darf eine angemeldete Person ändern (siehe supabase/schema.sql).
    // .select("id"): Die Datenbank meldet zurück, welche Zeile sie geändert hat.
    const antwort = await holeKontoVerbindung()
      .from("profiles")
      .update({
        strasse: wertVon(formular.strasse),
        hausnummer: wertVon(formular.hausnummer),
        plz: wertVon(formular.plz),
        ort: wertVon(formular.ort)
      })
      .eq("id", nutzerId)
      .select("id");

    if (antwort.error) throw antwort.error;
    // Keine Zeile geändert: z. B. weil die Anmeldung inzwischen abgelaufen ist
    if (!antwort.data || antwort.data.length === 0) throw { code: "keine_zeile" };

    gespeichert.textContent = "Ihre Adresse wurde gespeichert.";   // wird vorgelesen (role="status")
  } catch (fehler) {
    console.warn("Adresse konnte nicht gespeichert werden:", fehler);
    if (fehler.code === "23514") {
      // Prüfregel der Datenbank verletzt (z. B. Postleitzahl nicht 5 Ziffern)
      meldung.textContent = "Bitte prüfen Sie Ihre Angaben: Die Postleitzahl muss aus genau 5 Ziffern bestehen.";
    } else if (fehler.code === "keine_zeile" || fehler.code === "PGRST301" || fehler.code === "PGRST303") {
      meldung.textContent = "Ihre Anmeldung ist abgelaufen. Bitte melden Sie sich erneut an.";
    } else {
      meldung.textContent = "Ihre Adresse konnte gerade nicht gespeichert werden. Bitte versuchen Sie es später noch einmal.";
    }
  } finally {
    setzeWartend(speichernButton, false);
  }
}

// Prüfen, Fehler zeigen, bei Erfolg speichern: siehe js/formular.js
richteFormularEin(formular, regeln, meldung, speichereAdresse);

// Wer nach dem Speichern weitertippt, soll nicht mehr "gespeichert" lesen
formular.addEventListener("input", function () { gespeichert.textContent = ""; });


// ---------- 4. Abmelden ----------
abmeldenButton.addEventListener("click", async function () {
  setzeWartend(abmeldenButton, true, "Sie werden abgemeldet …");

  const antwort = await holeKontoVerbindung().auth.signOut();
  if (antwort.error) {
    // Login-Dienst nicht erreichbar: Ausweis trotzdem hier im Browser löschen
    console.warn("Abmelden beim Login-Dienst fehlgeschlagen:", antwort.error);
    try { localStorage.removeItem(ANMELDE_SPEICHER); } catch (fehler) { /* nichts zu tun */ }
  }
  aktualisiereKontoLink();

  kontoInhalt.innerHTML = `
    <div class="wk-leer wk-bestaetigung">
      <h2 id="abgemeldet-titel" tabindex="-1">Sie haben sich abgemeldet</h2>
      <p>Vielen Dank für Ihren Besuch. Bis zum nächsten Mal.</p>
      <a class="button" href="index.html">Zur Startseite</a>
      <p class="konto-wechsel"><a href="anmelden.html">Wieder anmelden</a></p>
    </div>`;
  // Fokus auf die Überschrift: Screenreader lesen die Meldung sofort vor
  document.getElementById("abgemeldet-titel").focus();
});


// ---------- Start ----------
ladeKonto().catch(function (fehler) {
  zeigeLadeFehler(fehlerAufDeutsch(fehler));
});
