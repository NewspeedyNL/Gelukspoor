// Dagboek: dagstemming (1-5) gekoppeld aan kaarten. Pure functies, getest met node --test.
// Privacy: de engine krijgt alleen stemmingsgetallen per dag. Dagboeknotities en foto's worden hier nooit gelezen.
import { isoDag } from "./logic.js";

export const SMILEYS = [[1, "😞", "slecht"], [2, "🙁", "matig"], [3, "😐", "gewoon"], [4, "🙂", "goed"], [5, "😄", "top"]];
export const STEMKLEUR = { 1: "#C62828", 2: "#EF6C00", 3: "#B0A47A", 4: "#7CB342", 5: "#2E7D32" };
export const smiley = (s) => SMILEYS.find((x) => x[0] === s)?.[1] || "";

const gem = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const r1 = (x) => (x == null ? null : Math.round(x * 10) / 10);
const geldig = (s) => Number.isInteger(s) && s >= 1 && s <= 5;

/** Alleen de stemmingen: { "YYYY-MM-DD": 1..5 }. Dit is het enige dat de engine ziet. */
export function stemmingen(dagboek) {
  const out = {};
  for (const d of dagboek || []) if (d?.dag && geldig(d.stemming)) out[d.dag] = d.stemming;
  return out;
}

/** Kalenderdagen waarop een kaart liep: start t/m afronding (max 14 dagen). */
export function kaartDagen(log) {
  const eind = isoDag(log.datum);
  const start = isoDag(log.start || log.datum);
  const dagen = [];
  const d = new Date(start + "T12:00:00"), e = new Date(eind + "T12:00:00");
  while (d <= e && dagen.length < 14) { dagen.push(isoDag(d)); d.setDate(d.getDate() + 1); }
  return dagen.length ? dagen : [eind];
}

/** Alles wat er op een dag met kaarten gebeurde. */
export function kaartenOpDag(dag, logs = [], lopend = []) {
  const af = logs.filter((l) => isoDag(l.datum) === dag).map((l) => ({ soort: "af", nr: l.nr, cat: l.cat, titel: l.titel, voor: l.voor, na: l.na, oordeel: l.oordeel, id: l.id }));
  const bezig = lopend.filter((it) => it.voor != null && kaartDagen({ start: it.start, datum: new Date() }).includes(dag))
    .map((it) => ({ soort: "bezig", nr: it.nr, cat: it.cat, titel: it.titel, voor: it.voor, id: it.id }));
  return [...af, ...bezig];
}

/**
 * Effect van kaarten op de dagstemming.
 * basis = gemiddelde op dagen zonder kaart (min. 3), anders over alle dagen.
 * Effect van een kaart = gemiddelde stemming op zijn dagen - basis.
 */
export function stemmingsEffect(stem, logs = []) {
  const dagen = Object.keys(stem);
  const kaartDag = new Set(logs.flatMap(kaartDagen));
  const zonder = dagen.filter((d) => !kaartDag.has(d)).map((d) => stem[d]);
  const basis = gem(zonder.length >= 3 ? zonder : dagen.map((d) => stem[d]));
  const perCat = {}, perKaart = {};
  if (basis == null) return { basis: null, dagen: 0, perCat, perKaart };
  for (const l of logs) {
    const s = kaartDagen(l).filter((d) => stem[d] != null).map((d) => stem[d]);
    if (!s.length) continue;
    const eff = gem(s) - basis;
    (perCat[l.cat] ??= []).push(eff);
    (perKaart[l.nr] ??= { nr: l.nr, cat: l.cat, titel: l.titel, eff: [], delta: [], oordeel: [] }).eff.push(eff);
  }
  for (const l of logs) {
    const k = (perKaart[l.nr] ??= { nr: l.nr, cat: l.cat, titel: l.titel, eff: [], delta: [], oordeel: [] });
    if (l.voor != null && l.na != null) k.delta.push(l.na - l.voor);
    if (l.oordeel) k.oordeel.push(l.oordeel);
  }
  const cats = Object.fromEntries(Object.entries(perCat).map(([c, e]) => [c, { n: e.length, effect: r1(gem(e)) }]));
  const kaarten = Object.fromEntries(Object.values(perKaart).map((k) => [k.nr, {
    nr: k.nr, cat: k.cat, titel: k.titel, n: k.eff.length, effect: r1(gem(k.eff)), delta: r1(gem(k.delta)), keer: Math.max(k.delta.length, k.eff.length, k.oordeel.length), niets: k.oordeel.includes("niets"),
  }]));
  return { basis: r1(basis), dagen: dagen.length, perCat: cats, perKaart: kaarten };
}

export const MIN_DAGEN = 7;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** Gewichtsfactoren voor de engine. Pas actief na MIN_DAGEN dagen stemming; mild begrensd. */
export function stemmingsFactoren(effect) {
  const cat = {}, card = {};
  if (!effect || effect.dagen < MIN_DAGEN) return { cat, card };
  for (const [c, v] of Object.entries(effect.perCat)) if (v.n >= 3) cat[c] = Math.round(clamp(1 + 0.15 * v.effect, 0.8, 1.3) * 100) / 100;
  for (const [nr, v] of Object.entries(effect.perKaart)) if (v.n >= 2 && v.effect != null) card[nr] = Math.round(clamp(1 + 0.2 * v.effect, 0.8, 1.3) * 100) / 100;
  return { cat, card };
}

/** Score per kaart: voor/na-verschil (op 10) half meegeteld + stemmingseffect (op 5). */
const kaartScore = (k) => (k.delta ?? 0) / 2 + (k.effect ?? 0);
export function topFlop(effect, n = 3) {
  const lijst = Object.values(effect?.perKaart || {}).filter((k) => k.delta != null || k.effect != null).map((k) => ({ ...k, score: r1(kaartScore(k)) }));
  const top = lijst.filter((k) => k.score > 0 && !k.niets).sort((a, b) => b.score - a.score).slice(0, n);
  const flop = lijst.filter((k) => k.score < 0 || k.niets).sort((a, b) => a.score - b.score).slice(0, n);
  return { top, flop };
}

/** Maand als weken (maandag eerst). maand: 0-11. Cellen: null of { dag, d, stemming }. */
export function maandKalender(jaar, maand, stem = {}) {
  const eerste = new Date(jaar, maand, 1, 12), aantal = new Date(jaar, maand + 1, 0).getDate();
  const cellen = Array((eerste.getDay() + 6) % 7).fill(null);
  for (let d = 1; d <= aantal; d++) { const dag = isoDag(new Date(jaar, maand, d, 12)); cellen.push({ dag, d, stemming: stem[dag] ?? null }); }
  while (cellen.length % 7) cellen.push(null);
  return Array.from({ length: cellen.length / 7 }, (_, i) => cellen.slice(i * 7, i * 7 + 7));
}

/** Terugblik op de 7 dagen t/m `nu`, vergeleken met de 7 dagen ervoor. */
export function weekTerugblik(stem = {}, logs = [], nu = new Date()) {
  const dagenTerug = (van, tot) => Array.from({ length: tot - van }, (_, i) => { const d = new Date(nu); d.setHours(12); d.setDate(d.getDate() - van - i); return isoDag(d); });
  const deze = dagenTerug(0, 7), vorige = dagenTerug(7, 14);
  const s = deze.filter((d) => stem[d] != null), v = vorige.filter((d) => stem[d] != null);
  const wk = new Set(deze);
  const kaarten = logs.filter((l) => wk.has(isoDag(l.datum)));
  const beste = [...kaarten].filter((l) => l.na != null && l.voor != null).sort((a, b) => (b.na - b.voor) - (a.na - a.voor))[0] || null;
  const besteDag = s.length ? s.reduce((a, b) => (stem[b] > stem[a] ? b : a)) : null;
  return {
    ingevuld: s.length, gemiddeld: r1(gem(s.map((d) => stem[d]))), vorige: r1(gem(v.map((d) => stem[d]))),
    besteDag, kaarten: kaarten.length, cats: new Set(kaarten.map((l) => l.cat)).size, besteKaart: beste && { titel: beste.titel, delta: beste.na - beste.voor },
  };
}

/** ISO-weeknummer als "YYYY-Www", om de zondagse terugblik één keer per week te tonen. */
export function weekId(d = new Date()) {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dn = x.getUTCDay() || 7; x.setUTCDate(x.getUTCDate() + 4 - dn);
  const j = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
  return `${x.getUTCFullYear()}-W${String(Math.ceil(((x - j) / 864e5 + 1) / 7)).padStart(2, "0")}`;
}

// ---------- voorstellen: de app stelt een profielaanpassing voor, jij beslist ----------
export const SUGGESTIE_DREMPEL = 0.5, SUGGESTIE_PAUZE = 30, SUGGESTIE_FACTOR = { vaker: 1.3, minder: 0.75 };

/**
 * Eén voorstel tegelijk, of null. Score per categorie: stemmingseffect (n>=3, na MIN_DAGEN dagboek),
 * anders gemiddeld voor/na-verschil / 2 (n>=3). Categorieën met een besluit < 30 dagen oud slaan we over.
 * besluiten: [{ cat, richting, keuze: "ja"|"nee", datum }]
 */
export function profielSuggestie(effect, logs = [], besluiten = [], nu = new Date()) {
  const recent = new Set(besluiten.filter((b) => (nu - new Date(b.datum)) / 864e5 < SUGGESTIE_PAUZE).map((b) => b.cat));
  const delta = {};
  for (const l of logs) if (l.voor != null && l.na != null) (delta[l.cat] ??= []).push(l.na - l.voor);
  const cats = new Set([...Object.keys(effect?.perCat || {}), ...Object.keys(delta)]);
  let best = null;
  for (const cat of cats) {
    if (recent.has(cat)) continue;
    const st = effect?.perCat?.[cat];
    const bron = st && st.n >= 3 && effect.dagen >= MIN_DAGEN ? "stemming" : (delta[cat]?.length ?? 0) >= 3 ? "kaart" : null;
    if (!bron) continue;
    const waarde = bron === "stemming" ? st.effect : r1(gem(delta[cat]) / 2);
    if (Math.abs(waarde) < SUGGESTIE_DREMPEL) continue;
    if (!best || Math.abs(waarde) > Math.abs(best.waarde)) best = { cat, waarde, bron, n: bron === "stemming" ? st.n : delta[cat].length, richting: waarde > 0 ? "vaker" : "minder" };
  }
  return best;
}

/** Past een geaccepteerd voorstel toe op learned (categorie-tag), zonder te muteren. */
export function pasSuggestieToe(learned = {}, s) {
  const tag = `cat:${s.cat}`, oud = learned.tag?.[tag] ?? 1;
  return { ...learned, tag: { ...(learned.tag || {}), [tag]: Math.round(clamp(oud * SUGGESTIE_FACTOR[s.richting], 0.3, 3) * 1000) / 1000 } };
}

/** Draait een eerder geaccepteerd voorstel terug. */
export const draaiSuggestieTerug = (learned = {}, s) => pasSuggestieToe(learned, { cat: s.cat, richting: s.richting === "vaker" ? "terugVaker" : "terugMinder" });
SUGGESTIE_FACTOR.terugVaker = 1 / SUGGESTIE_FACTOR.vaker; SUGGESTIE_FACTOR.terugMinder = 1 / SUGGESTIE_FACTOR.minder;
