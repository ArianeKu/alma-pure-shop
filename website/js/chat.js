// js/chat.js
// Das Chatfenster des KI-Assistenten (Tag 53). Auf allen Shop-Seiten außer
// verwaltung.html und 404.html, nach tracking.js bzw. dem Seitenskript, vor js/app.js.
//
// So funktioniert es:
//   - Unten rechts ein Knopf "Fragen? KI-Chat", der das Fenster öffnet.
//   - Vor der ersten Frage steht sichtbar: Du chattest mit einer KI, keine
//     persönlichen Daten, Speicherdauer 30 Tage (KI-Verordnung, Art. 50).
//   - Die Frage geht an unsere Funktion "chat" bei Supabase, NICHT direkt an
//     Claude. Nur die Funktion kennt den Claude-Schlüssel. In dieser Datei
//     steht kein Schlüssel (und darf nie einer stehen).
//   - Antworten werden nur mit textContent angezeigt, nie als HTML.
//   - Der Verlauf liegt nur im Arbeitsspeicher: Nach dem Neuladen oder auf
//     einer anderen Seite beginnt ein neues Gespräch. Nichts im Browser-Speicher.
//   - Kontaktformular im Chat (Tag 54, Teil B): Antwortet die Funktion mit
//     aktion "kontaktformular", erscheint unter der Antwort ein kleines Formular
//     (Name freiwillig, E-Mail, Anliegen). Es geht als { art: "anfrage" } an
//     dieselbe Funktion, die es in der Tabelle kontaktanfragen speichert.
//
// Regeln des Chatbots: chatbot-regeln.md. Funktion: supabase/functions/chat/index.ts

(function () {
  // Ohne Supabase-Adresse (js/supabase-config.js) gibt es keinen Chat
  if (typeof SUPABASE_URL !== "string") return;

  const CHAT_ADRESSE = SUPABASE_URL + "/functions/v1/chat";
  const MAX_ZEICHEN = 500;       // gleiche Grenze wie in der Funktion
  const MAX_NACHRICHTEN = 10;    // nur die letzten 10 Nachrichten gehen mit
  const MAX_ZEICHEN_ANLIEGEN = 1000;   // gleiche Grenzen wie Funktion und Tabelle
  const MAX_ZEICHEN_NAME = 100;
  const EMAIL_MUSTER = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const BEGRUESSUNG = "Schön, dass du da bist. Ich bin der KI-Assistent von Alma Pure " +
    "und helfe dir gern bei Fragen zu unserer Pflege, zum Versand, zur Rückgabe und zur Bezahlung.";
  const SCHNELLFRAGEN = [
    "Was kostet der Versand?",
    "Welche Pflege passt zu trockener Haut?",
    "Womit fange ich am besten an?"
  ];

  // Gespräch: zufällige Nummer, Zähler und Verlauf (nur im Arbeitsspeicher)
  const gespraechId = crypto.randomUUID();
  let frageNr = 0;
  const verlauf = [];            // [{ rolle: "user" | "assistant", text: "..." }]
  let wartet = false;

  // ---------- Hilfsfunktion: Element mit Klasse und Text bauen ----------
  function element(tag, klasse, text) {
    const el = document.createElement(tag);
    if (klasse) el.className = klasse;
    if (text) el.textContent = text;
    return el;
  }

  // ---------- Knopf unten rechts ----------
  const knopf = element("button", "chat-knopf");
  knopf.type = "button";
  knopf.setAttribute("aria-expanded", "false");
  knopf.setAttribute("aria-controls", "chat-fenster");
  knopf.appendChild(element("span", "chat-knopf-text", "Fragen?"));
  knopf.appendChild(element("span", "chat-knopf-zusatz", "KI-Chat"));

  // ---------- Das Fenster ----------
  const fenster = element("section", "chat-fenster");
  fenster.id = "chat-fenster";
  fenster.setAttribute("role", "dialog");
  fenster.setAttribute("aria-labelledby", "chat-titel");
  fenster.hidden = true;

  // Kopf: Titel, Untertitel "KI-Assistent", Schließen
  const kopf = element("div", "chat-kopf");
  const kopfText = element("div");
  const titel = element("h2", "chat-titel", "Alma-Pure-Assistent");
  titel.id = "chat-titel";
  kopfText.appendChild(titel);
  kopfText.appendChild(element("p", "chat-untertitel", "KI-Assistent"));
  const schliessen = element("button", "chat-schliessen", "×");
  schliessen.type = "button";
  schliessen.setAttribute("aria-label", "Chat schließen");
  kopf.appendChild(kopfText);
  kopf.appendChild(schliessen);

  // KI-Hinweis: sichtbar vor der ersten Frage
  const hinweis = element("p", "chat-hinweis");
  hinweis.appendChild(element("strong", null, "Du chattest mit einer KI."));
  hinweis.appendChild(document.createTextNode(
    " Antworten können Fehler enthalten. Bitte gib keine persönlichen Daten ein " +
    "(Name, E-Mail, Adresse, Bestellnummer). Wir speichern den Chat 30 Tage, ohne IP-Adresse. "));
  const datenschutzLink = element("a", null, "Mehr im Datenschutz");
  datenschutzLink.href = "datenschutz.html#chat-titel";
  hinweis.appendChild(datenschutzLink);
  hinweis.appendChild(document.createTextNode("."));

  // Verlauf: neue Nachrichten werden vorgelesen (role="log")
  const verlaufBereich = element("div", "chat-verlauf");
  verlaufBereich.setAttribute("role", "log");
  verlaufBereich.setAttribute("aria-live", "polite");
  verlaufBereich.setAttribute("aria-label", "Chatverlauf");

  // Schnellfragen als Knöpfe (verschwinden nach der ersten Frage)
  const schnell = element("div", "chat-schnellfragen");
  SCHNELLFRAGEN.forEach(function (frage) {
    const b = element("button", "chat-schnellfrage", frage);
    b.type = "button";
    b.addEventListener("click", function () { senden(frage); });
    schnell.appendChild(b);
  });

  // Eingabe: Textfeld, Zähler, Senden
  const formular = element("form", "chat-formular");
  formular.noValidate = true;
  const label = element("label", "chat-label", "Deine Frage");
  label.htmlFor = "chat-eingabe";
  const eingabe = element("textarea", "chat-eingabe");
  eingabe.id = "chat-eingabe";
  eingabe.rows = 2;
  eingabe.maxLength = MAX_ZEICHEN;
  eingabe.placeholder = "Deine Frage …";
  eingabe.setAttribute("aria-describedby", "chat-zaehler");
  const zeile = element("div", "chat-zeile");
  const zaehler = element("span", "chat-zaehler", "0 / " + MAX_ZEICHEN);
  zaehler.id = "chat-zaehler";
  const sendenKnopf = element("button", "chat-senden", "Senden");
  sendenKnopf.type = "submit";
  zeile.appendChild(zaehler);
  zeile.appendChild(sendenKnopf);
  formular.appendChild(label);
  formular.appendChild(eingabe);
  formular.appendChild(zeile);

  fenster.appendChild(kopf);
  // Der KI-Hinweis steht als Erstes im Verlauf: vor der ersten Frage sichtbar,
  // danach scrollt er mit nach oben und macht Platz für das Gespräch
  verlaufBereich.appendChild(hinweis);
  fenster.appendChild(verlaufBereich);
  fenster.appendChild(schnell);
  fenster.appendChild(formular);

  document.body.appendChild(fenster);
  document.body.appendChild(knopf);

  // Begrüßung (zählt nicht zum Verlauf, geht nicht an Claude)
  nachrichtZeigen("assistant", BEGRUESSUNG);

  // ---------- Öffnen und schließen ----------
  function oeffnen() {
    fenster.hidden = false;
    knopf.setAttribute("aria-expanded", "true");
    eingabe.focus();
  }
  function schliessenFenster() {
    fenster.hidden = true;
    knopf.setAttribute("aria-expanded", "false");
    knopf.focus();
  }
  knopf.addEventListener("click", function () {
    if (fenster.hidden) oeffnen(); else schliessenFenster();
  });
  schliessen.addEventListener("click", schliessenFenster);
  fenster.addEventListener("keydown", function (e) {
    if (e.key === "Escape") schliessenFenster();
  });

  // ---------- Zeichenzähler ----------
  eingabe.addEventListener("input", function () {
    zaehler.textContent = eingabe.value.length + " / " + MAX_ZEICHEN;
  });
  // Eingabetaste sendet, Umschalt + Eingabe macht eine neue Zeile
  eingabe.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      formular.requestSubmit();
    }
  });
  formular.addEventListener("submit", function (e) {
    e.preventDefault();
    senden(eingabe.value);
  });

  // ---------- Nachricht im Verlauf anzeigen (nur als Text) ----------
  function nachrichtZeigen(rolle, text, extraKlasse) {
    const blase = element("p", "chat-nachricht " + (rolle === "user" ? "chat-von-dir" : "chat-von-ki") +
      (extraKlasse ? " " + extraKlasse : ""));
    // Für Vorleseprogramme: wer spricht?
    blase.appendChild(element("span", "visually-hidden", rolle === "user" ? "Du: " : "KI-Assistent: "));
    blase.appendChild(document.createTextNode(text));
    verlaufBereich.appendChild(blase);
    verlaufBereich.scrollTop = verlaufBereich.scrollHeight;
    return blase;
  }

  // ---------- Frage senden ----------
  async function senden(rohtext) {
    const text = rohtext.trim();
    if (wartet || text === "") return;
    if (text.length > MAX_ZEICHEN) {
      nachrichtZeigen("assistant", "Bitte stelle deine Frage mit höchstens " + MAX_ZEICHEN + " Zeichen.", "chat-fehler");
      return;
    }

    wartet = true;
    sendenKnopf.disabled = true;
    schnell.hidden = true;                // Schnellfragen nach der ersten Frage weg
    eingabe.value = "";
    zaehler.textContent = "0 / " + MAX_ZEICHEN;
    nachrichtZeigen("user", text);
    const warteBlase = nachrichtZeigen("assistant", "Einen Moment …", "chat-wartet");

    frageNr += 1;
    const nachrichten = verlauf.concat([{ rolle: "user", text: text }]).slice(-MAX_NACHRICHTEN);

    let antwortText = "";
    let istFehler = false;
    let formularZeigen = false;
    try {
      const antwort = await fetch(CHAT_ADRESSE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gespraech_id: gespraechId,
          frage_nr: frageNr,
          seite: location.pathname,
          geraet: window.matchMedia("(max-width: 800px)").matches ? "handy" : "desktop",
          nachrichten: nachrichten
        })
      });
      const daten = await antwort.json().catch(function () { return {}; });
      if (antwort.ok && typeof daten.antwort === "string") {
        antwortText = daten.antwort;
        // Nur erfolgreiche Fragen und Antworten kommen in den Verlauf
        verlauf.push({ rolle: "user", text: text });
        verlauf.push({ rolle: "assistant", text: antwortText });
        formularZeigen = daten.aktion === "kontaktformular";
      } else {
        istFehler = true;
        antwortText = typeof daten.fehler === "string" ? daten.fehler
          : "Der Chat ist gerade nicht verfügbar. Bitte versuche es später noch einmal.";
      }
    } catch (fehler) {
      istFehler = true;
      antwortText = "Der Chat ist gerade nicht erreichbar. Bitte prüfe deine Internetverbindung " +
        "oder versuche es später noch einmal.";
    }

    warteBlase.remove();
    nachrichtZeigen("assistant", antwortText, istFehler ? "chat-fehler" : "");
    wartet = false;
    sendenKnopf.disabled = false;
    if (formularZeigen) {
      anfrageFormularZeigen(text);
    } else {
      eingabe.focus();
    }
  }

  // ---------- Kontaktformular im Chat (Teil B) ----------
  // Wird nur mit createElement und textContent gebaut, nie mit HTML-Text.
  let offenesAnfrageFormular = null;   // höchstens ein Formular gleichzeitig
  let anfrageZaehler = 0;              // für eindeutige ids der Felder

  // Ein Feld mit sichtbarer Beschriftung bauen
  function anfrageFeld(art, beschriftung, id) {
    const feld = element("div", "chat-anfrage-feld");
    const lbl = element("label", "chat-anfrage-label", beschriftung);
    lbl.htmlFor = id;
    const eingabeFeld = document.createElement(art === "textarea" ? "textarea" : "input");
    eingabeFeld.id = id;
    eingabeFeld.className = "chat-anfrage-eingabe";
    if (art !== "textarea") eingabeFeld.type = art;
    feld.appendChild(lbl);
    feld.appendChild(eingabeFeld);
    return { feld: feld, eingabe: eingabeFeld };
  }

  function anfrageFormularZeigen(letzteFrage) {
    // Ist schon eines offen, nicht ein zweites dazu
    if (offenesAnfrageFormular) {
      offenesAnfrageFormular.querySelector("input").focus();
      return;
    }
    anfrageZaehler += 1;
    const nr = anfrageZaehler;

    const form = element("form", "chat-anfrage");
    form.noValidate = true;
    form.setAttribute("aria-labelledby", "chat-anfrage-titel-" + nr);
    const ueberschrift = element("p", "chat-anfrage-titel", "Nachricht an das Alma-Pure-Team");
    ueberschrift.id = "chat-anfrage-titel-" + nr;

    // Hinweis: Zweck, Speicherdauer, Demo, Link zum Datenschutz
    const info = element("p", "chat-anfrage-hinweis");
    info.appendChild(document.createTextNode(
      "Wir speichern Name (freiwillig), E-Mail und Anliegen nur, um dir zu antworten, " +
      "und löschen sie nach 90 Tagen. Demo-Shop: Bitte gib nur erfundene Daten ein. "));
    const infoLink = element("a", null, "Mehr im Datenschutz");
    infoLink.href = "datenschutz.html#kontaktanfragen-titel";
    info.appendChild(infoLink);
    info.appendChild(document.createTextNode("."));

    const name = anfrageFeld("text", "Name (freiwillig)", "chat-anfrage-name-" + nr);
    name.eingabe.maxLength = MAX_ZEICHEN_NAME;
    name.eingabe.autocomplete = "name";
    const email = anfrageFeld("email", "E-Mail", "chat-anfrage-email-" + nr);
    email.eingabe.maxLength = 254;
    email.eingabe.autocomplete = "email";
    email.eingabe.required = true;
    const anliegen = anfrageFeld("textarea", "Dein Anliegen", "chat-anfrage-anliegen-" + nr);
    anliegen.eingabe.maxLength = MAX_ZEICHEN_ANLIEGEN;
    anliegen.eingabe.rows = 3;
    anliegen.eingabe.required = true;
    anliegen.eingabe.value = letzteFrage.slice(0, MAX_ZEICHEN_ANLIEGEN);   // zum Anpassen vorausgefüllt

    const status = element("p", "chat-anfrage-status");
    status.setAttribute("role", "status");

    const knoepfe = element("div", "chat-anfrage-knoepfe");
    const abbrechen = element("button", "chat-anfrage-abbrechen", "Abbrechen");
    abbrechen.type = "button";
    const absenden = element("button", "chat-senden", "Anfrage senden");
    absenden.type = "submit";
    knoepfe.appendChild(abbrechen);
    knoepfe.appendChild(absenden);

    form.appendChild(ueberschrift);
    form.appendChild(info);
    form.appendChild(name.feld);
    form.appendChild(email.feld);
    form.appendChild(anliegen.feld);
    form.appendChild(status);
    form.appendChild(knoepfe);
    verlaufBereich.appendChild(form);
    verlaufBereich.scrollTop = verlaufBereich.scrollHeight;
    offenesAnfrageFormular = form;
    name.eingabe.focus();

    function formularSchliessen() {
      form.remove();
      offenesAnfrageFormular = null;
      eingabe.focus();
    }
    abbrechen.addEventListener("click", formularSchliessen);

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const nameWert = name.eingabe.value.trim();
      const emailWert = email.eingabe.value.trim();
      const anliegenWert = anliegen.eingabe.value.trim();

      // Vorab prüfen (die Funktion prüft noch einmal)
      if (!EMAIL_MUSTER.test(emailWert)) {
        status.textContent = "Bitte gib eine gültige E-Mail-Adresse an, z. B. name@example.com.";
        email.eingabe.focus();
        return;
      }
      if (anliegenWert === "") {
        status.textContent = "Bitte beschreibe dein Anliegen.";
        anliegen.eingabe.focus();
        return;
      }

      absenden.disabled = true;
      status.textContent = "Wird gesendet …";
      try {
        const antwort = await fetch(CHAT_ADRESSE, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            art: "anfrage",
            gespraech_id: gespraechId,
            name: nameWert,
            email: emailWert,
            anliegen: anliegenWert
          })
        });
        const daten = await antwort.json().catch(function () { return {}; });
        if (antwort.ok && daten.ok === true) {
          form.remove();
          offenesAnfrageFormular = null;
          nachrichtZeigen("assistant", typeof daten.meldung === "string" ? daten.meldung
            : "Danke, deine Anfrage ist angekommen.");
          eingabe.focus();
          return;
        }
        status.textContent = typeof daten.fehler === "string" ? daten.fehler
          : "Die Anfrage konnte gerade nicht gesendet werden. Bitte versuche es später noch einmal.";
      } catch (fehler) {
        status.textContent = "Die Anfrage konnte nicht gesendet werden. Bitte prüfe deine Internetverbindung.";
      }
      absenden.disabled = false;
    });
  }
})();
