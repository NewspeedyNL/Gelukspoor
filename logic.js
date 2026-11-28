// Pure logica, zonder DOM: getest met node --test

export const STYLE = {
  A: { kleur: "#3B4A7A", icoon: "🌙" }, K: { kleur: "#D99A00", icoon: "🏠" },
  V: { kleur: "#C2185B", icoon: "❤️" }, F: { kleur: "#2E7D6B", icoon: "👥" },
  N: { kleur: "#7B4FA0", icoon: "✨" }, B: { kleur: "#4F8A2E", icoon: "☀️" },
  S: { kleur: "#D84315", icoon: "⚡" }, M: { kleur: "#455A64", icoon: "⚙️" },
  G: { kleur: "#1E88E5", icoon: "⭐" }, T: { kleur: "#8D6E63", icoon: "🕰️" },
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
  return !!obj && obj.app === "lichtpuntjes" && Array.isArray(obj.logs) && Array.isArray(obj.custom);
}
