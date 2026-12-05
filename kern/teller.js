// kern/teller.js — anonieme bezoekersteller via GoatCounter: geen cookies, geen profiel, nooit wat je invult.
// Telt paginabezoeken per app (host + pad, "(app)" als geïnstalleerd) en losse momenten via tel("naam").
// Telt alleen op *.gelukspoor.nl (niet lokaal of op github.io) en niet bij Do Not Track.
export const GC = "https://newspeedy.goatcounter.com/count";
export const magTellen = (host, dnt) => /(^|\.)gelukspoor\.nl$/.test(host || "") && dnt !== "1";
export const padVoor = (host, pad, app) => `${host}${pad || "/"}${app ? " (app)" : ""}`;

const wacht = [];
const w = typeof window !== "undefined" ? window : null;
const aan = !!w && magTellen(location.hostname, navigator.doNotTrack || w.doNotTrack);

export function tel(naam) {
  if (!aan) return;
  const doe = () => { try { w.goatcounter.count({ path: `${location.hostname}/${naam}`, title: naam, event: true }); } catch {} };
  w.goatcounter && w.goatcounter.count ? doe() : wacht.push(doe);
}

export function startTeller() {
  if (!aan || w.goatcounter) return;
  const app = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  w.goatcounter = { path: (p) => padVoor(location.hostname, p, app) };
  const s = document.createElement("script");
  s.async = true; s.src = "https://gc.zgo.at/count.js"; s.dataset.goatcounter = GC;
  s.onload = () => wacht.splice(0).forEach((f) => f());
  document.head.appendChild(s);
  addEventListener("appinstalled", () => tel("installatie"));
}
