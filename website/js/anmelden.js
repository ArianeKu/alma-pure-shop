// js/anmelden.js
// Skript der Seite anmelden.html: mit E-Mail-Adresse und Passwort anmelden.
// Braucht vorher: formular.js, vendor/supabase-js-2.119.0.js, supabase-config.js, konto.js

const formular = document.getElementById("anmelde-formular");
const meldung = document.getElementById("formular-meldung");
const absendeButton = formular.querySelector('button[type="submit"]');


// ---------- 1. Wer schon angemeldet ist, kommt direkt zu "Mein Konto" ----------
// getSession schaut nach dem gespeicherten Ausweis (und verlängert ihn bei Bedarf).
// location.replace: Die Anmeldeseite landet nicht im Verlauf ("Zurück" springt nicht hierher).
holeKontoVerbindung().auth.getSession().then(function (antwort) {
  if (antwort.data.session) location.replace("konto.html");
});


// ---------- 2. Regeln: Was muss in welchem Feld stehen? ----------
const regeln = [
  { id: "email", pruefe: function (wert) {
      if (!wert) return "Bitte geben Sie Ihre E-Mail-Adresse ein.";
      if (!istEmail(wert)) return "Bitte prüfen Sie die E-Mail-Adresse, z. B. name@example.com.";
      return "";
    } },
  { id: "passwort", pruefe: function (wert, feld) {
      // feld.value statt wert: Beim Passwort zählen auch Leerzeichen am Anfang und Ende
      return feld.value ? "" : "Bitte geben Sie Ihr Passwort ein.";
    } }
];


// ---------- 3. Anmelden ----------
// async/await: "warte auf die Antwort des Login-Dienstes, ohne dass die Seite einfriert"
async function melden() {
  setzeWartend(absendeButton, true, "Sie werden angemeldet …");
  try {
    const antwort = await holeKontoVerbindung().auth.signInWithPassword({
      email: wertVon(formular.email),
      password: formular.passwort.value
    });
    if (antwort.error) throw antwort.error;

    // Geklappt: weiter zu "Mein Konto"
    location.href = "konto.html";
  } catch (fehler) {
    meldung.textContent = fehlerAufDeutsch(fehler);   // wird vorgelesen (role="alert")
    setzeWartend(absendeButton, false);
  }
}

// Prüfen, Fehler zeigen, bei Erfolg anmelden: siehe js/formular.js
richteFormularEin(formular, regeln, meldung, melden);
