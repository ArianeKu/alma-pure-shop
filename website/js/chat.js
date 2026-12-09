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
//
// Regeln des Chatbots: chatbot-regeln.md. Funktion: supabase/functions/chat/index.ts

(function () {
  // Ohne Supabase-Adresse (js/supabase-config.js) gibt es keinen Chat
  if (typeof SUPABASE_URL !== "string") return;

  const CHAT_ADRESSE = SUPABASE_URL + "/functions/v1/chat";
  const MAX_ZEICHEN = 500;       // gleiche Grenze wie in der Funktion
  const MAX_NACHRICHTEN = 10;    // nur die letzten 10 Nachrichten gehen mit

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
    eingabe.focus();
  }
})();
