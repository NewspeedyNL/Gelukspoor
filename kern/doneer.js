// kern/doneer.js — bescheiden, vrijwillige doneerlink onderaan "Meer". Bron: NewspeedyNL/gelukspoor/kern.
// Pas zichtbaar na een paar afgeronde kaarten, en alleen als DONEER_URL is ingevuld. Geen tracking, geen pop-ups.
import { esc } from "./util.js";
export const DONEER_URL = "https://gelukspoor.nl/doneer.html"; // vaste pagina; betaallink zelf staat in gelukspoor/doneer.html
export const DREMPEL = 5;

export const toonDoneer = (aantalAf, url = DONEER_URL, drempel = DREMPEL) =>
  /^https:\/\/[^\s"'<>]+$/.test(url || "") && Number(aantalAf) >= drempel;

export function doneerHtml(aantalAf, url = DONEER_URL, drempel = DREMPEL) {
  if (!toonDoneer(aantalAf, url, drempel)) return "";
  return `<p class="hint doneer" style="text-align:center;margin:18px 0 6px">☕ Heb je iets aan deze app? <a href="${esc(url)}" target="_blank" rel="noopener">Trakteer op een koffie</a><br>Helemaal vrijwillig, de app blijft gratis.</p>`;
}
