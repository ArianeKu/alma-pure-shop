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
//   - Spracheingabe (Tag 57, Plan: sprachfunktion-plan.md): Knopf "Sprechen" neben
//     "Senden", nur wenn der Browser Spracherkennung kann (nicht in Firefox).
//     Die Erkennung macht der Browser selbst (Web Speech API), nicht unsere Seite:
//     kein Schlüssel, keine Kosten, keine neue Adresse in der CSP. Vor dem ersten
//     Start im Besuch ein Hinweis, wohin die Aufnahme geht. Der erkannte Text
//     kommt nur ins Textfeld und wird NICHT automatisch abgeschickt.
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

  // ---------- Mikrofon-Zeichen für den Knopf "Sprechen" ----------
  // Selbst gezeichnet als SVG im Skript (keine Bilddatei, nichts von fremden Servern).
  // Reine Verzierung: aria-hidden, der Knopf hat den Text "Sprechen".
  function mikrofonZeichen() {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "18");
    svg.setAttribute("height", "18");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("class", "chat-sprechen-zeichen");
    // Kapsel des Mikrofons, Bügel und Fuß
    [
      ["rect", { x: "9", y: "3", width: "6", height: "11", rx: "3" }],
      ["path", { d: "M6 11a6 6 0 0 0 12 0" }],
      ["path", { d: "M12 17v4M9 21h6" }]
    ].forEach(function (teil) {
      const form = document.createElementNS(NS, teil[0]);
      Object.keys(teil[1]).forEach(function (name) { form.setAttribute(name, teil[1][name]); });
      form.setAttribute("fill", "none");
      form.setAttribute("stroke", "currentColor");
      form.setAttribute("stroke-width", "2");
      form.setAttribute("stroke-linecap", "round");
      svg.appendChild(form);
    });
    return svg;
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
  const zeileKnoepfe = element("div", "chat-zeile-knoepfe");
  const sendenKnopf = element("button", "chat-senden", "Senden");
  sendenKnopf.type = "submit";

  // Spracheingabe: Gibt es die Spracherkennung im Browser? (Chrome, Edge und
  // Safari nennen sie webkitSpeechRecognition; Firefox hat sie nicht.)
  // Das Mikrofon geht nur auf sicheren Seiten (https oder localhost).
  const Erkennung = window.isSecureContext
    ? (window.SpeechRecognition || window.webkitSpeechRecognition || null)
    : null;
  // Statuszeile unter dem Textfeld ("Ich höre zu …", Fehlermeldungen);
  // role="status": Vorleseprogramme sagen den Text an
  const sprachStatus = element("p", "chat-sprach-status");
  sprachStatus.setAttribute("role", "status");
  let sprechenKnopf = null;
  let sprechenText = null;
  if (Erkennung) {
    sprechenKnopf = element("button", "chat-sprechen");
    sprechenKnopf.type = "button";
    sprechenKnopf.setAttribute("aria-pressed", "false");
    sprechenKnopf.appendChild(mikrofonZeichen());
    sprechenText = element("span", null, "Sprechen");
    sprechenKnopf.appendChild(sprechenText);
    zeileKnoepfe.appendChild(sprechenKnopf);
  }

  zeileKnoepfe.appendChild(sendenKnopf);
  zeile.appendChild(zaehler);
  zeile.appendChild(zeileKnoepfe);
  formular.appendChild(label);
  formular.appendChild(eingabe);
  formular.appendChild(sprachStatus);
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
    aufnahmeAbbrechen();              // Mikrofon aus, wenn das Fenster zugeht
    fenster.hidden = true;
    knopf.setAttribute("aria-expanded", "false");
    knopf.focus();
  }
  knopf.addEventListener("click", function () {
    if (fenster.hidden) oeffnen(); else schliessenFenster();
  });
  schliessen.addEventListener("click", schliessenFenster);
  fenster.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    // Läuft gerade eine Aufnahme, beendet Escape nur die Aufnahme
    if (hoertZu) {
      e.preventDefault();
      aufnahmeBeenden();
      return;
    }
    schliessenFenster();
  });

  // ---------- Zeichenzähler ----------
  function zaehlerAktualisieren() {
    zaehler.textContent = eingabe.value.length + " / " + MAX_ZEICHEN;
  }
  eingabe.addEventListener("input", zaehlerAktualisieren);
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

  // ---------- Spracheingabe (Tag 57) ----------
  // Ablauf: Klick auf "Sprechen" → beim ersten Mal im Besuch ein Hinweis mit zwei
  // gleichwertigen Knöpfen → der Browser fragt nach dem Mikrofon → der erkannte Text
  // erscheint im Textfeld → die Person prüft ihn und klickt selbst auf "Senden".
  // Nichts wird gespeichert: Die Zustimmung gilt nur bis zum Neuladen der Seite.
  let hoertZu = false;            // läuft gerade eine Aufnahme?
  let erkennung = null;           // die laufende Spracherkennung
  let abgebrochen = false;        // Aufnahme bewusst abgebrochen (Senden, Fenster zu)?
  let hinweisBestaetigt = false;  // Hinweis in diesem Besuch schon bestätigt? (nur im Arbeitsspeicher)
  let offenerSprachHinweis = null;

  // Kann der Browser die Sprache auf dem Gerät erkennen (ohne Server)?
  // Neuere Chrome/Edge-Versionen bieten das an ("processLocally", noch experimentell).
  // Wir nutzen es nur, wenn die deutsche Erkennung schon fertig auf dem Gerät liegt;
  // sonst erkennt der Browser über den Server seines Herstellers.
  const modusErmittelt = (async function () {
    if (!Erkennung || typeof Erkennung.available !== "function") return "server";
    try {
      const stand = await Erkennung.available({ langs: ["de-DE"], processLocally: true });
      return stand === "available" ? "lokal" : "server";
    } catch (fehler) {
      return "server";
    }
  })();

  function sprachStatusZeigen(text) {
    sprachStatus.textContent = text;
  }

  // Text ins Feld schreiben, höchstens 500 Zeichen, Zähler mitführen
  function textInsFeld(text) {
    eingabe.value = text.slice(0, MAX_ZEICHEN);
    zaehlerAktualisieren();
  }

  function knopfZustand(aktiv) {
    if (!sprechenKnopf) return;
    sprechenKnopf.setAttribute("aria-pressed", aktiv ? "true" : "false");
    sprechenKnopf.classList.toggle("chat-sprechen-aktiv", aktiv);
    sprechenText.textContent = aktiv ? "Stopp" : "Sprechen";
  }

  // Fehler der Spracherkennung in ruhige, verständliche Sätze übersetzen
  const SPRACH_FEHLER = {
    "not-allowed": "Das Mikrofon ist nicht freigegeben. Du kannst es in den Einstellungen deines Browsers erlauben oder deine Frage tippen.",
    "service-not-allowed": "Die Spracheingabe ist in deinem Browser gerade nicht erlaubt. Bitte tippe deine Frage.",
    "audio-capture": "Ich finde kein Mikrofon. Bitte prüfe dein Mikrofon oder tippe deine Frage.",
    "no-speech": "Ich habe nichts gehört. Versuche es noch einmal oder tippe deine Frage.",
    "network": "Die Spracherkennung ist gerade nicht erreichbar. Bitte prüfe deine Internetverbindung oder tippe deine Frage.",
    "language-not-supported": "Dein Browser erkennt leider kein Deutsch. Bitte tippe deine Frage."
  };

  async function aufnahmeStarten() {
    if (hoertZu) return;
    const modus = await modusErmittelt;
    const textVorher = eingabe.value.trim();   // schon Getipptes bleibt stehen
    let gehoert = false;
    abgebrochen = false;

    erkennung = new Erkennung();
    erkennung.lang = "de-DE";
    erkennung.interimResults = true;     // Text erscheint schon beim Sprechen
    erkennung.continuous = false;        // endet nach einer Sprechpause
    erkennung.maxAlternatives = 1;
    if (modus === "lokal") erkennung.processLocally = true;

    erkennung.onstart = function () {
      hoertZu = true;
      knopfZustand(true);
      sprachStatusZeigen("Ich höre zu … Sprich jetzt deine Frage. Zum Beenden: Stopp oder Escape.");
    };
    erkennung.onresult = function (ereignis) {
      let erkannt = "";
      for (let i = 0; i < ereignis.results.length; i++) {
        erkannt += ereignis.results[i][0].transcript;
      }
      erkannt = erkannt.trim();
      if (erkannt !== "") gehoert = true;
      textInsFeld(textVorher && erkannt ? textVorher + " " + erkannt : (textVorher || erkannt));
    };
    erkennung.onerror = function (ereignis) {
      if (ereignis.error === "aborted") return;   // selbst abgebrochen: keine Meldung
      gehoert = true;                              // Fehlermeldung nicht überschreiben
      sprachStatusZeigen(SPRACH_FEHLER[ereignis.error] ||
        "Die Spracheingabe hat gerade nicht geklappt. Versuche es noch einmal oder tippe deine Frage.");
    };
    erkennung.onend = function () {
      hoertZu = false;
      erkennung = null;
      knopfZustand(false);
      if (abgebrochen) {                 // gesendet oder Fenster zu: keine Meldung
        sprachStatusZeigen("");
        return;
      }
      if (gehoert && sprachStatus.textContent.indexOf("Ich höre zu") === 0) {
        sprachStatusZeigen("Bitte prüfe den Text und klicke dann auf „Senden“.");
      } else if (!gehoert) {
        sprachStatusZeigen(SPRACH_FEHLER["no-speech"]);
      }
      if (!fenster.hidden) {
        eingabe.focus();
        eingabe.setSelectionRange(eingabe.value.length, eingabe.value.length);
      }
    };

    try {
      erkennung.start();
    } catch (fehler) {
      erkennung = null;
      sprachStatusZeigen("Die Spracheingabe hat gerade nicht geklappt. Bitte tippe deine Frage.");
    }
  }

  // Aufnahme normal beenden: Das bis dahin Erkannte bleibt im Feld
  function aufnahmeBeenden() {
    if (erkennung) erkennung.stop();
  }
  // Aufnahme sofort abbrechen (Fenster zu, Frage wird gesendet)
  function aufnahmeAbbrechen() {
    if (!erkennung) return;
    abgebrochen = true;
    erkennung.abort();
  }

  // Hinweis vor dem ersten Start im Besuch (Datenschutz: wohin geht die Aufnahme?)
  async function sprachHinweisZeigen() {
    if (offenerSprachHinweis) {
      offenerSprachHinweis.querySelector("button").focus();
      return;
    }
    const modus = await modusErmittelt;
    const kasten = element("div", "chat-anfrage chat-sprach-hinweis");
    kasten.setAttribute("role", "group");
    kasten.setAttribute("aria-labelledby", "chat-sprach-hinweis-titel");
    const ueberschrift = element("p", "chat-anfrage-titel", "Spracheingabe");
    ueberschrift.id = "chat-sprach-hinweis-titel";

    const info = element("p", "chat-anfrage-hinweis");
    if (modus === "lokal") {
      info.appendChild(document.createTextNode(
        "Dein Browser wandelt deine Sprache direkt auf deinem Gerät in Text um. " +
        "Die Aufnahme verlässt dein Gerät nicht. "));
    } else {
      info.appendChild(document.createTextNode(
        "Dein Browser wandelt deine Sprache in Text um. Dazu schickt er die Aufnahme an " +
        "seinen Hersteller (bei Chrome an Google, bei Edge an Microsoft, bei Safari an Apple), " +
        "auch in die USA. "));
    }
    info.appendChild(document.createTextNode(
      "Wir bekommen keine Aufnahme, nur den Text, den du danach selbst absendest. " +
      "Bitte nenne keine persönlichen Daten. "));
    const infoLink = element("a", null, "Mehr im Datenschutz");
    infoLink.href = "datenschutz.html#spracheingabe";
    info.appendChild(infoLink);
    info.appendChild(document.createTextNode("."));

    // Zwei gleichwertige Knöpfe (gleiches Aussehen, nichts vorausgewählt)
    const knoepfe = element("div", "chat-anfrage-knoepfe");
    const tippen = element("button", "chat-anfrage-abbrechen", "Lieber tippen");
    tippen.type = "button";
    const starten = element("button", "chat-anfrage-abbrechen", "Verstanden, Mikrofon starten");
    starten.type = "button";
    knoepfe.appendChild(tippen);
    knoepfe.appendChild(starten);

    kasten.appendChild(ueberschrift);
    kasten.appendChild(info);
    kasten.appendChild(knoepfe);
    verlaufBereich.appendChild(kasten);
    verlaufBereich.scrollTop = verlaufBereich.scrollHeight;
    offenerSprachHinweis = kasten;
    tippen.focus();

    function hinweisSchliessen() {
      kasten.remove();
      offenerSprachHinweis = null;
    }
    tippen.addEventListener("click", function () {
      hinweisSchliessen();
      sprachStatusZeigen("");
      eingabe.focus();
    });
    starten.addEventListener("click", function () {
      hinweisBestaetigt = true;
      hinweisSchliessen();
      aufnahmeStarten();
    });
  }

  if (sprechenKnopf) {
    sprechenKnopf.addEventListener("click", function () {
      if (hoertZu) {
        aufnahmeBeenden();
      } else if (hinweisBestaetigt) {
        aufnahmeStarten();
      } else {
        sprachHinweisZeigen();
      }
    });
  }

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

    aufnahmeAbbrechen();                  // läuft noch eine Spracheingabe: beenden
    sprachStatusZeigen("");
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
