// js/registrieren.js
// Skript der Seite registrieren.html: ein neues Kundenkonto anlegen.
// Braucht vorher: formular.js, vendor/supabase-js-2.119.0.js, supabase-config.js, konto.js
//
// Was passiert beim Registrieren?
//   1. Der Login-Dienst (Supabase Auth) legt das Konto mit E-Mail und Passwort an.
//      Das Passwort speichert er nur verschlüsselt (als Hashwert), wir sehen es nie.
//   2. Vor- und Nachname gehen als "Registrierungsangaben" mit (options.data),
//      ebenso die freiwillige Adresse (Straße, Hausnummer, PLZ, Ort), falls angegeben.
//      Das Land wird nicht gespeichert: Es gibt nur "Deutschland".
//   3. Die Datenbank legt daraus automatisch das Profil an (Trigger in supabase/schema.sql).
//      Die Website schreibt selbst NICHTS in die Tabelle profiles.

const formular = document.getElementById("registrier-formular");
const meldung = document.getElementById("formular-meldung");
const absendeButton = formular.querySelector('button[type="submit"]');
const bereich = document.getElementById("registrier-inhalt");

const MINDESTLAENGE_PASSWORT = 8;
const HOECHSTLAENGE_PASSWORT = 72;   // mehr nimmt der Login-Dienst nicht an
const HOECHSTLAENGE_NAME = 100;      // längere Namen würde die Datenbank kürzen


// ---------- 1. Wer schon angemeldet ist, kommt direkt zu "Mein Konto" ----------
holeKontoVerbindung().auth.getSession().then(function (antwort) {
  if (antwort.data.session) location.replace("konto.html");
});


// ---------- 2. Regeln: Was muss in welchem Feld stehen? ----------
function nameRegel(wert, feldname) {
  if (!wert) return "Bitte geben Sie Ihren " + feldname + " ein.";
  if (wert.length > HOECHSTLAENGE_NAME) return "Bitte höchstens " + HOECHSTLAENGE_NAME + " Zeichen.";
  return "";
}

const regeln = [
  { id: "vorname",  pruefe: function (wert) { return nameRegel(wert, "Vornamen"); } },
  { id: "nachname", pruefe: function (wert) { return nameRegel(wert, "Nachnamen"); } },
  { id: "email", pruefe: function (wert) {
      if (!wert) return "Bitte geben Sie Ihre E-Mail-Adresse ein.";
      if (!istEmail(wert)) return "Bitte prüfen Sie die E-Mail-Adresse, z. B. name@example.com.";
      return "";
    } },
  { id: "passwort", pruefe: function (wert, feld) {
      // feld.value statt wert: Beim Passwort zählen auch Leerzeichen am Anfang und Ende
      const passwort = feld.value;
      if (!passwort) return "Bitte wählen Sie ein Passwort.";
      if (passwort.length < MINDESTLAENGE_PASSWORT) {
        return "Das Passwort ist zu kurz: Bitte mindestens " + MINDESTLAENGE_PASSWORT + " Zeichen (bisher " + passwort.length + ").";
      }
      if (passwort.length > HOECHSTLAENGE_PASSWORT) return "Bitte höchstens " + HOECHSTLAENGE_PASSWORT + " Zeichen.";
      return "";
    } },

  // Adresse: freiwillig. Leer ist immer in Ordnung, geprüft wird nur, was ausgefüllt ist.
  { id: "strasse",    pruefe: freiwilligeAngabe },
  { id: "hausnummer", pruefe: freiwilligeAngabe },
  { id: "plz", pruefe: function (wert) {
      if (!wert) return "";
      if (!/^\d{5}$/.test(wert)) return "Eine Postleitzahl hat genau 5 Ziffern, z. B. 12345. Sie können das Feld auch leer lassen.";
      return "";
    } },
  { id: "ort",        pruefe: freiwilligeAngabe }
];

// Für die freiwilligen Adressfelder: leer erlaubt, nur nicht zu lang
function freiwilligeAngabe(wert) {
  if (wert.length > HOECHSTLAENGE_NAME) return "Bitte höchstens " + HOECHSTLAENGE_NAME + " Zeichen.";
  return "";
}


// ---------- 3. Hinweis: Bitte E-Mail bestätigen ----------
// Nur nötig, wenn in Supabase "Confirm email" eingeschaltet ist. Dann ist man nach dem
// Registrieren noch NICHT angemeldet, sondern muss erst auf den Link in der E-Mail klicken.
function zeigeBestaetigungsHinweis(email) {
  bereich.innerHTML = `
    <div class="wk-leer wk-bestaetigung">
      <h2 id="bestaetigung-titel" tabindex="-1">Fast geschafft</h2>
      <p>Wir haben eine E-Mail an <strong id="bestaetigung-email"></strong> geschickt.
        Bitte klicken Sie auf den Link in dieser E-Mail, um Ihr Kundenkonto zu bestätigen.
        Danach können Sie sich anmelden.</p>
      <a class="button" href="anmelden.html">Zur Anmeldung</a>
    </div>`;
  // textContent: Die Adresse wird als reiner Text gezeigt, nie als Code
  document.getElementById("bestaetigung-email").textContent = email;
  document.getElementById("bestaetigung-titel").focus();
}


// ---------- 4. Registrieren ----------
async function registrieren() {
  setzeWartend(absendeButton, true, "Ihr Konto wird angelegt …");
  const email = wertVon(formular.email);

  try {
    const antwort = await holeKontoVerbindung().auth.signUp({
      email: email,
      password: formular.passwort.value,
      options: {
        // Registrierungsangaben: Daraus legt die Datenbank das Profil an.
        // Leere Adressfelder bleiben in der Datenbank leer (siehe Trigger in supabase/schema.sql).
        data: {
          vorname: wertVon(formular.vorname),
          nachname: wertVon(formular.nachname),
          strasse: wertVon(formular.strasse),
          hausnummer: wertVon(formular.hausnummer),
          plz: wertVon(formular.plz),
          ort: wertVon(formular.ort)
        },
        // Hierhin führt der Link in der Bestätigungs-E-Mail (falls eingeschaltet)
        emailRedirectTo: new URL("konto.html", location.href).href
      }
    });
    if (antwort.error) throw antwort.error;

    const nutzer = antwort.data.user;

    // Ist "Confirm email" eingeschaltet, meldet der Dienst ein schon vorhandenes Konto
    // nicht als Fehler, sondern schickt ein Konto ohne Anmeldewege (identities) zurück.
    if (nutzer && nutzer.identities && nutzer.identities.length === 0) {
      throw { code: "user_already_exists" };
    }

    if (antwort.data.session) {
      // Sofort angemeldet ("Confirm email" ist ausgeschaltet): weiter zu "Mein Konto"
      location.href = "konto.html";
    } else {
      zeigeBestaetigungsHinweis(email);
    }
  } catch (fehler) {
    meldung.textContent = fehlerAufDeutsch(fehler);
    setzeWartend(absendeButton, false);
  }
}

// Prüfen, Fehler zeigen, bei Erfolg registrieren: siehe js/formular.js
richteFormularEin(formular, regeln, meldung, registrieren);
