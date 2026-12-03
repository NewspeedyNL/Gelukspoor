// Pure logica, zonder DOM: getest met node --test

export const STYLE = {
  A: { kleur: "#3B4A7A", icoon: "🌙" }, K: { kleur: "#D99A00", icoon: "🏠" },
  V: { kleur: "#C2185B", icoon: "❤️" }, F: { kleur: "#2E7D6B", icoon: "👥" },
  N: { kleur: "#7B4FA0", icoon: "✨" }, B: { kleur: "#4F8A2E", icoon: "☀️" },
  S: { kleur: "#D84315", icoon: "⚡" }, M: { kleur: "#455A64", icoon: "⚙️" },
  G: { kleur: "#1E88E5", icoon: "⭐" }, T: { kleur: "#8D6E63", icoon: "🕰️" },
  Z: { kleur: "#00838F", icoon: "🛁" }, C: { kleur: "#6A1B9A", icoon: "🎭" },
  H: { kleur: "#EF6C00", icoon: "🎁" }, L: { kleur: "#AD1457", icoon: "🍲" },
  D: { kleur: "#558B2F", icoon: "🪴" },
  E: { kleur: "#B08D2E", icoon: "💛" },
};

export const clampScore = (v) => {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return null;
  return Math.min(10, Math.max(1, n));
};

/**
 * Kies een kaart. Voorkeur: nog niet gedaan, niet geparkeerd, niet net overgeslagen.
 * Zijn alle kaarten gedaan, dan mag een gedane kaart terugkomen.
 * cat: categorie-id of "ALL".
 */
export function pickCard(cards, { cat = "ALL", doneNrs = [], parkedNrs = [], skipNrs = [], rng = Math.random } = {}) {
  const inCat = cards.filter((c) => cat === "ALL" || c.cat === cat);
  const done = new Set(doneNrs), parked = new Set(parkedNrs), skip = new Set(skipNrs);
  const avail = inCat.filter((c) => !parked.has(c.nr) && !skip.has(c.nr));
  const fresh = avail.filter((c) => !done.has(c.nr));
  const pool = fresh.length ? fresh : avail.length ? avail : inCat.filter((c) => !parked.has(c.nr));
  if (!pool.length) return null;
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
}

// ---------- afstemmen op het moment ----------
export const VRAGEN = [
  { id: "tijd", vraag: "Hoeveel tijd heb je?", opties: [[20, "15 min"], [60, "1 uur"], [180, "2-3 uur"], [300, "Halve dag"], [99999, "Hele dag+"]] },
  { id: "energie", vraag: "Hoeveel energie heb je?", opties: [[1, "Weinig"], [2, "Gewoon"], [3, "Veel"]] },
  { id: "zin", vraag: "Waar heb je zin in?", opties: [["r", "Rust"], ["a", "Bewegen"], ["s", "Mensen"], ["m", "Iets maken"], ["v", "Spanning"], ["*", "Maakt niet uit"]] },
  { id: "plek", vraag: "Binnen of buiten?", opties: [["i", "Binnen"], ["o", "Buiten, mooi weer"], ["x", "Maakt niet uit"]] },
  { id: "wie", vraag: "Wie is er bij je?", multi: true, opties: [["kids", "Kinderen"], ["partner", "Partner"]] },
  { id: "budget", vraag: "Budget nu?", opties: [[0, "Gratis"], [1, "Tot €25"], [2, "Tot €75"], [3, "Mag meer"]] },
];
export const DEFAULT_CTX = { tijd: 60, energie: 2, zin: "*", plek: "x", wie: [], budget: 1 };

/** Ochtend (<11u), middag/avond (>=15u) of anders. */
export const momentVan = (hour) => (hour < 11 ? "o" : hour >= 15 ? "a" : "m");

/** Harde eisen: past de kaart nu? Kaarten zonder tags (eigen kaarten) passen altijd. */
export function pastNu(card, ctx, hour) {
  if (card.min == null) return true;
  if (card.min > ctx.tijd) return false;
  if (card.energie > ctx.energie) return false;
  if ((card.budgetNiv ?? 0) > ctx.budget) return false;
  if (ctx.plek === "i" && card.plek === "o") return false;
  if (card.cat === "K" && !ctx.wie.includes("kids")) return false;
  if (card.cat === "V" && !ctx.wie.includes("partner")) return false;
  if (card.moment === "o" && momentVan(hour) !== "o") return false;
  if (card.moment === "a" && momentVan(hour) !== "a") return false;
  return true;
}

/** Zachte voorkeur: hoger is beter. */
export function score(card, ctx, done) {
  let s = done.has(card.nr) ? 0 : 3;
  if (ctx.zin !== "*" && card.zin === ctx.zin) s += 4;
  if (ctx.plek === "o" && card.plek !== "i") s += 2;
  if (ctx.plek === "i" && card.plek === "i") s += 1;
  return s;
}

/**
 * Kies een kaart die nu past. Geeft { card, relaxed } terug:
 * relaxed=true als niets paste en de eisen zijn losgelaten.
 */
export function pickForMoment(cards, { cat = "ALL", ctx = DEFAULT_CTX, hour = 12, doneNrs = [], parkedNrs = [], skipNrs = [], weights = null, rng = Math.random } = {}) {
  const done = new Set(doneNrs), excl = new Set([...parkedNrs, ...skipNrs]);
  const w = (c) => (weights ? weights[c.nr] ?? 1 : 1);
  const base = cards.filter((c) => (cat === "ALL" || c.cat === cat) && !excl.has(c.nr) && w(c) > 0);
  let fit = base.filter((c) => pastNu(c, ctx, hour));
  if (ctx.plek === "o") { const out = fit.filter((c) => c.plek !== "i"); if (out.length) fit = out; }
  if (ctx.zin !== "*") { const z = fit.filter((c) => c.zin === ctx.zin); if (z.length) fit = z; }
  if (!fit.length) {
    const card = pickCard(cards.filter((c) => w(c) > 0), { cat, doneNrs, parkedNrs, skipNrs, rng }) || pickCard(cards, { cat, doneNrs, parkedNrs, skipNrs, rng });
    return { card, relaxed: !!card };
  }
  // gewogen loting: profielgewicht x (nog niet gedaan = 3x zo kansrijk)
  const ws = fit.map((c) => w(c) * (done.has(c.nr) ? 1 : 3) * (score(c, ctx, done) + 1));
  let r = rng() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < fit.length; i++) { r -= ws[i]; if (r < 0) return { card: fit[i], relaxed: false }; }
  return { card: fit[fit.length - 1], relaxed: false };
}

// ---------- opdrachten van meerdere dagen ----------
/** Aantal dagen van een kaart: expliciet veld, of afgeleid uit de duur ("10 min x 7", "5 dagen", "1 week", "weken"). */
export function dagenVan(card) {
  if (Number.isFinite(card?.dagen) && card.dagen >= 1) return Math.min(60, Math.round(card.dagen));
  const d = String(card?.duur || "").toLowerCase();
  const m = d.match(/x\s*(\d+)/) || d.match(/(\d+)\s*dag/);
  if (m) return Math.min(60, Math.max(1, +m[1]));
  if (/\bweken\b/.test(d)) return 28;
  if (/\bweek\b/.test(d)) return 7;
  return 1;
}

/** Lokale datum als YYYY-MM-DD. */
export const isoDag = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };

/** Dagnummer sinds start (startdag = dag 1), op kalenderdagen in lokale tijd. */
export function dagNummer(start, now = new Date()) {
  const a = new Date(isoDag(start) + "T12:00:00"), b = new Date(isoDag(now) + "T12:00:00");
  return Math.max(1, Math.round((b - a) / 864e5) + 1);
}

/** Status van een lopende opdracht. */
export function lopendStatus(item, now = new Date()) {
  const dag = dagNummer(item.start, now), totaal = item.dagen || 1;
  const vandaag = isoDag(now);
  const checkins = item.checkins || [];
  const gedaan = checkins.reduce((t, c) => t + (c.gedaan === "ja" ? 1 : c.gedaan === "deels" ? 0.5 : 0), 0);
  return {
    dag: Math.min(dag, Math.max(totaal, dag)), totaal, meerdaags: totaal > 1,
    vandaagIngevuld: checkins.some((c) => isoDag(c.datum) === vandaag),
    afronden: dag >= totaal, overtijd: dag > totaal, gedaanDagen: gedaan, tussenstanden: checkins.length,
  };
}

/** Kaarten die meetellen voor voortgang: alleen kaarten met gewicht > 0 (of alle als er geen gewichten zijn). */
export function telbaar(cards, weights) {
  return weights ? cards.filter((c) => (weights[c.nr] ?? 1) > 0) : cards;
}

/** Gemiddeld verschil (na - voor) per categorie, beste eerst. */
export function categoryStats(logs) {
  const by = {};
  for (const l of logs) {
    if (l.voor == null || l.na == null) continue;
    (by[l.cat] ??= []).push(l.na - l.voor);
  }
  return Object.entries(by)
    .map(([cat, d]) => ({ cat, n: d.length, avgDelta: Math.round((d.reduce((a, b) => a + b, 0) / d.length) * 10) / 10 }))
    .sort((a, b) => b.avgDelta - a.avgDelta || b.n - a.n);
}

/** Aantal verschillende categorieën in de laatste 7 dagen (advies: minstens 3). */
export function catsThisWeek(logs, now = Date.now()) {
  const week = 7 * 24 * 3600 * 1000;
  return new Set(logs.filter((l) => now - new Date(l.datum).getTime() < week).map((l) => l.cat)).size;
}

export function progress(cards, logs) {
  const done = new Set(logs.map((l) => l.nr));
  return { gedaan: cards.filter((c) => done.has(c.nr)).length, totaal: cards.length };
}

/** Valideer een backupbestand voor import. */
export function validBackup(obj) {
  return !!obj && obj.app === "gelukspoor" && Array.isArray(obj.logs) && Array.isArray(obj.custom);
}

/** Back-up-herinnering: vanaf 5 logboekregels, als er nog nooit of meer dan `dagen` geleden een back-up is gemaakt. */
export function backupNodig(aantalLogs, laatste, now = Date.now(), dagen = 30) {
  if (aantalLogs < 5) return false;
  return !laatste || now - new Date(laatste).getTime() > dagen * 864e5;
}
