// kern/kaart.js — gedeelde kaartinteractie voor Gelukspoor, Vonk en Slaap.
// Bron: NewspeedyNL/gelukspoor/kern. Pas alleen daar aan en kopieer naar de andere repo's.
export const KERN_VERSIE = 1;
const MAX_X = 12, MAX_Y = 14;

/** Kanteling (graden) en glanspositie (%) voor een aanraakpunt; px/py relatief 0..1. Puur, getest. */
export function tiltVan(px, py) {
  const cx = Math.min(1, Math.max(0, px)), cy = Math.min(1, Math.max(0, py));
  return { rx: +((0.5 - cy) * 2 * MAX_X).toFixed(2), ry: +((cx - 0.5) * 2 * MAX_Y).toFixed(2), gx: Math.round(cx * 100), gy: Math.round(cy * 100) };
}

/** Richting en afstand van n vonkjes, gelijk verdeeld over een cirkel. Puur, getest. */
export function vonkjes(n = 12, r = 150) {
  return Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; const d = r * (0.6 + ((i * 7) % 5) / 10); return { dx: Math.round(Math.cos(a) * d), dy: Math.round(Math.sin(a) * d) }; });
}

const rustig = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Maak van een .flip-element een speelkaart: tik/Enter draait om met effect.
 * Opties: onOpen() na het omdraaien, open:true toont meteen de voorkant (zonder effect).
 */
export function maakKaart(flip, { onOpen = () => {}, open = false } = {}) {
  if (!flip) return null;
  const stage = flip.parentElement;
  flip.setAttribute("role", "button");
  flip.tabIndex = 0;
  flip.setAttribute("aria-label", "Kaart omdraaien");
  for (const f of flip.querySelectorAll(".face")) if (!f.querySelector(".glans")) { const g = document.createElement("i"); g.className = "glans"; g.ariaHidden = "true"; f.append(g); }
  const voor = flip.querySelector(".frontf");
  if (flip.dataset.icoon && voor && !voor.querySelector(".wm")) { const w = document.createElement("span"); w.className = "wm"; w.ariaHidden = "true"; w.textContent = flip.dataset.icoon; voor.append(w); }

  if (!rustig()) {
    const zet = (t) => { flip.style.setProperty("--rx", t.rx + "deg"); flip.style.setProperty("--ry", t.ry + "deg"); stage.style.setProperty("--gx", t.gx + "%"); stage.style.setProperty("--gy", t.gy + "%"); };
    stage.addEventListener("pointermove", (e) => { const b = stage.getBoundingClientRect(); stage.classList.add("raak"); zet(tiltVan((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height)); });
    stage.addEventListener("pointerleave", () => { stage.classList.remove("raak"); zet(tiltVan(0.5, 0.5)); });
  }

  const draai = () => {
    if (flip.classList.contains("open")) return;
    flip.setAttribute("aria-label", "Kaart is open");
    if (rustig()) { flip.classList.add("open"); return onOpen(); }
    flip.classList.add("draait", "open");
    stage.classList.add("lift");
    navigator.vibrate?.(15);
    setTimeout(() => {
      for (const v of vonkjes()) { const s = document.createElement("i"); s.className = "vonkje"; s.style.setProperty("--dx", v.dx + "px"); s.style.setProperty("--dy", v.dy + "px"); stage.append(s); setTimeout(() => s.remove(), 950); }
    }, 420);
    setTimeout(() => { flip.classList.remove("draait"); stage.classList.remove("lift"); }, 980);
    setTimeout(onOpen, 450);
  };
  flip.addEventListener("click", draai);
  flip.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); draai(); } });
  if (open) { flip.classList.add("open"); flip.setAttribute("aria-label", "Kaart is open"); onOpen(); }
  return { draai };
}
