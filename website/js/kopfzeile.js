// js/kopfzeile.js
// Klappt das Hauptmenü auf dem Handy SOFORT zu, bevor die Seite gezeichnet wird.
//
// Warum eine eigene kleine Datei? (seit 14.12.2026)
//   Bisher hat erst js/app.js (ganz am Ende der Seite) die Klasse "menue-bereit" gesetzt.
//   Bis dahin war das Menü auf dem Handy kurz aufgeklappt und klappte dann zu: Alles
//   darunter sprang 88 Pixel nach oben ("Layout Shift", von PageSpeed gemessen).
//   Diese Datei steht direkt NACH der Kopfzeile (</header>) und setzt die Klasse sofort.
//
// Den Knopf "Menü" (auf- und zuklappen, Escape) steuert weiter js/app.js.
// Ohne JavaScript läuft diese Datei nicht: Dann bleibt das Menü sichtbar wie bisher.

(function () {
  const kopfzeile = document.querySelector("header");
  if (kopfzeile && kopfzeile.querySelector(".menue-button")) {
    kopfzeile.classList.add("menue-bereit");
  }
})();
