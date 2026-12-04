// kern/comfort.js — comfortzone: eerste week alleen makkelijke kaarten, grens-check met voorbeelden,
// check na de eerste kaarten en een plafond dat meegroeit via uitdagingen. Pure functies, getest met node --test.
// Elke app levert zelf niveauVan(card) -> 1 | 2 | 3. Bron: NewspeedyNL/gelukspoor/kern.
export const COMFORT_DAGEN = 7;     // eerste week: alleen niveau 1
export const CHECK_NA = 3;          // na zoveel kaarten: "Past dit bij je?"
export const HERVRAAG_DAGEN = 21;   // "Misschien later" -> opnieuw vragen
export const UITDAGING_ELKE = 7;    // hoogstens één uitdagingsaanbod per week
export const NIVEAUS = [1, 2, 3];
const DAG = 864e5;
const iso = (d) => new Date(d).toISOString();
const dagenTussen = (a, b) => (new Date(b) - new Date(a)) / DAG;
const RANG = { nee: 0, later: 1, ja: 2 };

/** Nieuwe staat. Bestaande gebruikers (met logboek) slaan de comfortweek en de check na 3 kaarten over. */
export function nieuwComfort(now = new Date(), logs = []) {
  const eerste = logs.map((l) => l.datum).filter(Boolean).sort()[0];
  return { start: eerste ? iso(eerste) : iso(now), plafond: null, verdiend: 1, grens: null, later: null,
    check3: logs.length >= CHECK_NA ? "bestaand" : null, versneld: false, aanbod: null, uitdagingOpen: false, uitdagingen: [] };
}

export const inComfortWeek = (c, now = new Date()) => !!c && !c.versneld && dagenTussen(c.start, now) < COMFORT_DAGEN;
export const plafondVan = (c, standaard = 2) => Math.max(c?.plafond ?? standaard, c?.verdiend ?? 1);
export const maxNiveau = (c, now = new Date(), standaard = 2) => (!c ? 3 : inComfortWeek(c, now) ? 1 : plafondVan(c, standaard));
export const toegestaan = (niveau, c, now, standaard) => niveau <= maxNiveau(c, now, standaard);

/** Combineer twee grens-antwoorden (Vonk): per niveau telt het voorzichtigste antwoord. */
export function combineerGrens(a = {}, b = {}) {
  const r = {};
  for (const n of NIVEAUS) { const x = a[n] ?? "ja", y = b[n] ?? "ja"; r[n] = RANG[x] <= RANG[y] ? x : y; }
  return r;
}

/** Plafond uit antwoorden { 1|2|3: "ja"|"later"|"nee" }: hoogste niveau met "ja", aaneengesloten vanaf 1. Niveau 1 mag altijd. */
export function grensPlafond(antw = {}) {
  let p = 1;
  for (const n of [2, 3]) { if (antw[n] === "ja") p = n; else break; }
  return p;
}

export function verwerkGrens(c, antw, now = new Date()) {
  const p = grensPlafond(antw);
  const later = [2, 3].some((n) => n > p && antw[n] === "later") ? iso(+new Date(now) + HERVRAAG_DAGEN * DAG) : null;
  return { ...c, grens: { ...antw, datum: iso(now) }, plafond: p, later };
}

/** Grens-check nodig: nog nooit gedaan, of "Misschien later" is verlopen. */
export const grensNodig = (c, now = new Date()) => !!c && (!c.grens || (!!c.later && new Date(now) >= new Date(c.later)));

/** Uitstellen van de grens-check (knop "Later"): over 3 dagen opnieuw. */
export const grensUitstellen = (c, now = new Date()) => ({ ...c, grens: c.grens || { overgeslagen: true, datum: iso(now) }, later: iso(+new Date(now) + 3 * DAG) });

export const checkNodig = (c, aantalGedaan) => !!c && !c.check3 && aantalGedaan >= CHECK_NA;

/** keuze: "ja" | "makkelijk" | "niet". "makkelijk" beëindigt de comfortweek en zet het plafond op minstens 2. */
export function verwerkCheck(c, keuze, now = new Date()) {
  const n = { ...c, check3: keuze, checkDatum: iso(now) };
  if (keuze === "makkelijk") { n.versneld = true; n.plafond = Math.max(c.plafond ?? 1, 2); }
  return n;
}

/** Aanbod "Zin in een uitdaging?": na de comfortweek, onder niveau 3, niet als het volgende niveau "nee" kreeg, max 1x per week. */
export function uitdagingMogelijk(c, now = new Date(), standaard = 2) {
  if (!c || inComfortWeek(c, now) || c.uitdagingOpen) return false;
  const volgend = plafondVan(c, standaard) + 1;
  if (volgend > 3 || c.grens?.[volgend] === "nee") return false;
  return !c.aanbod || dagenTussen(c.aanbod, now) >= UITDAGING_ELKE;
}
/** Antwoord op het aanbod. ja -> de volgende kaart mag één niveau hoger. */
export const antwoordAanbod = (c, ja, now = new Date()) => ({ ...c, aanbod: iso(now), uitdagingOpen: !!ja });
export const uitdagingGetrokken = (c) => ({ ...c, uitdagingOpen: false });

/** Uitdaging afgerond. Positief -> plafond één omhoog (verdiend, blijft staan). */
export function verwerkUitdaging(c, niveau, positief, now = new Date(), standaard = 2) {
  const n = { ...c, uitdagingen: [...(c.uitdagingen || []), { datum: iso(now), niveau, positief: !!positief }].slice(-50) };
  if (positief && niveau > plafondVan(c, standaard)) { n.verdiend = Math.min(3, niveau); n.plafond = Math.max(c.plafond ?? 1, n.verdiend); }
  return n;
}

const gewogen = (lijst, w, rng) => {
  if (!lijst.length) return null;
  const ws = lijst.map((c) => Math.max(w(c), 0.01));
  let r = rng() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lijst.length; i++) { r -= ws[i]; if (r < 0) return lijst[i]; }
  return lijst[lijst.length - 1];
};

/** Eén voorbeeldkaart per niveau voor de grens-check. Kaarten met gewicht 0 (nooit-lijst) doen niet mee. */
export function kiesVoorbeelden(cards, niveauVan, { weights = null, rng = Math.random, filter = () => true } = {}) {
  const w = (c) => (weights ? weights[c.nr] ?? 1 : 1);
  const pool = cards.filter((c) => c.nr < 1000 && w(c) > 0 && filter(c));
  return NIVEAUS.map((n) => gewogen(pool.filter((c) => niveauVan(c) === n), w, rng));
}

/** Niveau dat bij een uitdaging hoort, of null. */
export const uitdagingNiveau = (c, standaard = 2) => (c?.uitdagingOpen ? Math.min(3, plafondVan(c, standaard) + 1) : null);

/**
 * Drie alternatieven uit andere groepen (bijv. categorieën), binnen het toegestane niveau.
 * groepVan(card) -> groep; vermijd = groepen die al voorbijkwamen.
 */
export function kiesAlternatieven(cards, niveauVan, groepVan, { weights = null, vermijd = [], max = 1, aantal = 3, rng = Math.random } = {}) {
  const w = (c) => (weights ? weights[c.nr] ?? 1 : 1);
  const weg = new Set(vermijd), uit = [];
  let pool = cards.filter((c) => w(c) > 0 && niveauVan(c) <= max && !weg.has(groepVan(c)));
  if (!pool.length) pool = cards.filter((c) => w(c) > 0 && niveauVan(c) <= max);
  while (uit.length < aantal && pool.length) {
    const k = gewogen(pool, w, rng); uit.push(k);
    const g = groepVan(k); pool = pool.filter((c) => groepVan(c) !== g);
  }
  return uit;
}
