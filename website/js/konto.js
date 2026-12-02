// js/konto.js
// Kundenkonto von Alma Pure: Anmelden, Registrieren und "Mein Konto" mit Supabase Auth
// (Supabase Auth ist der Login-Dienst von Supabase).
//
// Wird auf ALLEN Seiten geladen, direkt vor app.js.
//
// Was steckt hier drin?
//   1. Menüpunkt "Anmelden" oder "Mein Konto" (auf jeder Seite)
//   2. Die Verbindung zum Login-Dienst (nur auf den Konto-Seiten, die supabase-js laden)
//   3. Fehlermeldungen des Login-Dienstes auf Deutsch
//   4. Button "Bitte warten …", solange der Login-Dienst antwortet
//
// Wo bleibt die Anmeldung gespeichert?
//   Nach dem Anmelden legt supabase-js einen "Ausweis" (Token) im Speicher des Browsers
//   (localStorage) unter dem Namen "alma-pure-anmeldung" ab. So bleibt man auch auf der
//   nächsten Seite angemeldet. Das Passwort wird NICHT gespeichert.
//   Beim Abmelden wird der Ausweis gelöscht.
//
// Welche Daten darf die angemeldete Person sehen und ändern?
//   Das regelt die Datenbank selbst (RLS, siehe supabase/schema.sql):
//   nur das eigene Profil, und ändern nur Name und Adresse.


// Name, unter dem der Ausweis im Browser gespeichert wird
const ANMELDE_SPEICHER = "alma-pure-anmeldung";


// ===== 1. Menüpunkt "Anmelden" oder "Mein Konto" =====
// Damit nicht jede Seite die große Supabase-Bibliothek laden muss, schaut das Menü
// nur nach, ob im Browser ein Ausweis gespeichert ist. Ob er noch gültig ist,
// prüft erst die Seite "Mein Konto" (sonst schickt sie zur Anmeldung).

function istAnmeldungGespeichert() {
  try {
    return localStorage.getItem(ANMELDE_SPEICHER) !== null;
  } catch (fehler) {
    return false;   // Speicher gesperrt (z. B. strenge Datenschutz-Einstellungen)
  }
}

function aktualisiereKontoLink() {
  const angemeldet = istAnmeldungGespeichert();
  document.querySelectorAll(".konto-link").forEach(function (link) {
    link.textContent = angemeldet ? "Mein Konto" : "Anmelden";
    link.href = angemeldet ? "konto.html" : "anmelden.html";
  });
}

aktualisiereKontoLink();


// ===== 2. Verbindung zum Login-Dienst =====
// Es gibt nur EINE Verbindung pro Seite. Sie entsteht beim ersten Aufruf.
// Braucht vorher: vendor/supabase-js-2.119.0.js und supabase-config.js

let kontoVerbindung = null;

function holeKontoVerbindung() {
  if (kontoVerbindung) return kontoVerbindung;

  if (typeof supabase === "undefined") {
    throw new Error("supabase-js wurde nicht geladen.");
  }
  // Sicherheitsbremse: Ein Secret Key hat in der Website nichts zu suchen
  if (SUPABASE_PUBLISHABLE_KEY.startsWith("sb_secret_")) {
    throw new Error("In supabase-config.js steht ein Secret Key. Abgebrochen.");
  }

  kontoVerbindung = supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      storageKey: ANMELDE_SPEICHER,   // eigener Name für den gespeicherten Ausweis
      persistSession: true,           // angemeldet bleiben, auch auf der nächsten Seite
      autoRefreshToken: true,         // Ausweis rechtzeitig verlängern
      detectSessionInUrl: true        // Link aus der Bestätigungs-E-Mail verstehen
    }
  });

  // Meldet sich jemand an oder ab: Menüpunkt sofort anpassen
  kontoVerbindung.auth.onAuthStateChange(function () {
    aktualisiereKontoLink();
  });

  return kontoVerbindung;
}


// ===== 3. Fehlermeldungen auf Deutsch =====
// Der Login-Dienst antwortet auf Englisch und mit einem Fehler-Code
// (z. B. "invalid_credentials"). Hier steht für jeden Code ein deutscher Satz.

const FEHLER_TEXTE = {
  invalid_credentials: "E-Mail-Adresse oder Passwort stimmen nicht. Bitte prüfen Sie Ihre Eingaben.",
  email_not_confirmed: "Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse. Den Link dazu finden Sie in der E-Mail, die wir Ihnen geschickt haben.",
  user_already_exists: "Mit dieser E-Mail-Adresse gibt es bereits ein Konto. Bitte melden Sie sich an.",
  email_exists: "Mit dieser E-Mail-Adresse gibt es bereits ein Konto. Bitte melden Sie sich an.",
  weak_password: "Dieses Passwort ist zu unsicher. Bitte wählen Sie ein längeres Passwort mit Buchstaben und Ziffern.",
  email_address_invalid: "Diese E-Mail-Adresse wird nicht angenommen. Bitte prüfen Sie die Schreibweise oder nutzen Sie eine andere Adresse.",
  email_address_not_authorized: "An diese E-Mail-Adresse kann im Moment keine Bestätigungs-E-Mail gesendet werden. Bitte versuchen Sie es später noch einmal.",
  over_email_send_rate_limit: "Es wurden gerade zu viele E-Mails verschickt. Bitte versuchen Sie es in etwa einer Stunde noch einmal.",
  over_request_rate_limit: "Zu viele Versuche in kurzer Zeit. Bitte warten Sie einen Moment und versuchen Sie es dann noch einmal.",
  signup_disabled: "Neue Kundenkonten können im Moment nicht angelegt werden.",
  email_provider_disabled: "Die Anmeldung mit E-Mail-Adresse ist im Moment ausgeschaltet.",
  user_banned: "Dieses Kundenkonto ist gesperrt.",
  session_not_found: "Ihre Anmeldung ist abgelaufen. Bitte melden Sie sich erneut an.",
  refresh_token_not_found: "Ihre Anmeldung ist abgelaufen. Bitte melden Sie sich erneut an."
};

function fehlerAufDeutsch(fehler) {
  const code = fehler && fehler.code;
  if (code && FEHLER_TEXTE[code]) return FEHLER_TEXTE[code];

  // Keine Verbindung: Internet weg oder der Dienst antwortet nicht
  const keineVerbindung = fehler && (
    fehler.name === "AuthRetryableFetchError" ||
    fehler.name === "TypeError" ||
    String(fehler.message).includes("Failed to fetch")
  );
  if (keineVerbindung) {
    return "Der Anmeldedienst ist gerade nicht erreichbar. Bitte prüfen Sie Ihre Internetverbindung und versuchen Sie es später noch einmal.";
  }

  // Alles andere: Für uns in der Konsole (F12) die Originalmeldung, für die Besucherin ein ruhiger Satz
  console.warn("Fehler vom Login-Dienst:", fehler);
  return "Das hat leider nicht geklappt. Bitte versuchen Sie es später noch einmal.";
}


// ===== 4. Button "Bitte warten …" =====
// Solange der Login-Dienst antwortet, ist der Button gesperrt und zeigt einen
// anderen Text. So schickt niemand das Formular aus Versehen zweimal ab.

function setzeWartend(button, wartend, wartetext) {
  if (wartend) {
    button.dataset.text = button.textContent;   // ursprünglichen Text merken
    button.textContent = wartetext || "Bitte warten …";
    button.disabled = true;
  } else {
    button.textContent = button.dataset.text || button.textContent;
    button.disabled = false;
  }
}
