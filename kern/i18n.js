// kern/i18n.js — talen. Nederlands is de hoofd- en brontaal.
// Een andere taal vertaalt alleen de tekst op het scherm. Opslag (lokaal), layout en werking blijven precies gelijk.
// Bron: NewspeedyNL/gelukspoor/kern.
const KEY = "taal";
export const TALEN = { nl: "Nederlands", en: "English" };
const LOCALE = { nl: "nl-NL", en: "en-GB" };

export function taal() { try { const t = localStorage.getItem(KEY); return TALEN[t] ? t : "nl"; } catch { return "nl"; } }
export function zetTaal(t) { try { if (t === "nl") localStorage.removeItem(KEY); else localStorage.setItem(KEY, t); } catch {} location.reload(); }

const norm = (s) => s.replace(/\s+/g, " ").trim();
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Vertaler uit een woordenboek { nl: vertaling }. Sleutels met {} zijn patronen. Puur, getest. */
export function maakVertaler(dict) {
  const exact = new Map(), pat = [];
  // __deel: woorden/namen die ook midden in een langere tekst vertaald worden (bijv. categorienamen)
  const deel = Object.entries(dict.__deel || {}).sort((a, b) => b[0].length - a[0].length)
    .map(([k, v]) => [new RegExp("(^|[^\\p{L}])" + reEsc(k) + "(?=$|[^\\p{L}])", "gu"), v]);
  for (const [k, v] of Object.entries(dict)) {
    if (k === "__deel") continue;
    if (!v) continue;
    if (k.includes("{}")) pat.push([new RegExp("^" + norm(k).split("{}").map((x) => reEsc(x)).join("([\\s\\S]*?)") + "$"), v, k.length]);
    else exact.set(norm(k), v);
  }
  pat.sort((a, b) => b[2] - a[2]);
  // stukjes binnen een patroon worden zelf ook vertaald (exact of via een kleiner patroon)
  const los = (x) => (x.length < 400 ? vertaal(x) : x);
  const vertaal = (s) => {
    if (typeof s !== "string") return s;
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/); const k = norm(m[2]);
    if (!k || !/[a-zA-Zà-ÿ]/.test(k)) return s;
    let t = exact.get(k);
    if (t == null) for (const [re, v] of pat) { const r = k.match(re); if (r) { let i = 1; t = v.replace(/\{\}/g, () => los(r[i++] ?? "")); break; } }
    if (t == null && deel.length) { let x = k; for (const [re, v] of deel) x = x.replace(re, (_, a) => a + v); if (x !== k) t = x; }
    return t == null ? s : m[1] + t + m[3];
  };
  return vertaal;
}

const OVERSLAAN = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "INPUT"]);
const ATTRS = ["placeholder", "title", "aria-label", "alt"];

/** Vertaal alle tekst in een DOM-boom. Elementen met data-nv (eigen invoer) blijven zoals ze zijn. */
export function vertaalBoom(root, v) {
  if (root.nodeType === 3) { const n = v(root.nodeValue); if (n !== root.nodeValue) root.nodeValue = n; return; }
  if (root.nodeType !== 1 || root.closest?.("[data-nv]")) return;
  for (const a of ATTRS) if (root.hasAttribute?.(a)) { const o = root.getAttribute(a), n = v(o); if (n !== o) root.setAttribute(a, n); }
  if (OVERSLAAN.has(root.tagName)) return;
  for (const c of [...root.childNodes]) vertaalBoom(c, v);
}

/**
 * Start vertalen. laad(taal) geeft het woordenboek (async). Bij Nederlands gebeurt er niets.
 * Geeft de vertaalfunctie terug (of null bij Nederlands).
 */
export async function startI18n(laad) {
  const t = taal();
  document.documentElement.lang = t;
  if (t === "nl") return null;
  let dict; try { dict = await laad(t); } catch (e) { console.warn("taal laden mislukt", e); return null; }
  const v = maakVertaler(dict);
  const regels = (s) => (typeof s === "string" ? s.split("\n").map(v).join("\n") : s);
  document.title = v(document.title);
  const doe = () => vertaalBoom(document.body, v);
  doe();
  new MutationObserver((ms) => { for (const m of ms) {
    if (m.type === "characterData") vertaalBoom(m.target, v);
    else if (m.type === "attributes") vertaalBoom(m.target, v);
    else for (const n of m.addedNodes) vertaalBoom(n, v);
  } }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  for (const f of ["alert", "confirm", "prompt"]) { const o = window[f].bind(window); window[f] = (msg, ...r) => o(regels(msg), ...r); }
  for (const f of ["toLocaleDateString", "toLocaleString", "toLocaleTimeString"]) {
    const o = Date.prototype[f];
    Date.prototype[f] = function (l, opt) { return o.call(this, l == null || /^nl/.test(l) ? LOCALE[t] : l, opt); };
  }
  return v;
}

/** Taalkeuze: knopjes NL | EN. koppel() maakt ze werkend. */
export const taalKeuzeHtml = () => `<span class="taalkeuze" data-nv>🌐 ${Object.keys(TALEN).map((k) => `<button type="button" data-taal="${k}" aria-pressed="${k === taal()}" title="${TALEN[k]}">${k.toUpperCase()}</button>`).join("")}</span>`;
const CSS = ".taalkeuze{display:inline-flex;gap:4px;align-items:center;font:600 13px system-ui}.taalkeuze button{border:1px solid currentColor;background:transparent;color:inherit;border-radius:8px;padding:3px 7px;font:inherit;cursor:pointer;opacity:.7}.taalkeuze button[aria-pressed=true]{opacity:1;background:rgba(127,127,127,.2)}";
export function koppelTaalKeuze(root = document) {
  if (!document.getElementById("taalkeuze-css")) { const s = document.createElement("style"); s.id = "taalkeuze-css"; s.textContent = CSS; document.head.append(s); } root.querySelectorAll("[data-taal]").forEach((b) => (b.onclick = () => { if (b.dataset.taal !== taal()) zetTaal(b.dataset.taal); })); }
