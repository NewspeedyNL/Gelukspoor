import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { VRAGEN, volgende, opschonen, voortgang, profiel, naarCode, vanCode, phq9Total, gad7Total, who5, contactScore, isCrisis } from "../vragenlijst.js";
import { deriveTags, gewicht, bouwDeck, verwerkFeedback, gelijkenis, deeltKern, opbouwActief, ACTIEF_DREMPEL } from "../engine.js";
import { pickForMoment } from "../logic.js";
import { CARDS } from "../cards.js";

// Beantwoord de lijst automatisch: kies(q) geeft het antwoord.
function doorloop(kies) {
  let a = {}, n = 0;
  for (let q = volgende(a); q; q = volgende(a)) {
    a[q.id] = kies(q, a); a = opschonen(a);
    if (++n > 200) throw new Error("oneindige lus");
  }
  return a;
}
const eerste = (q) => (q.type === "multi" ? [q.o ? q.o[0][0] : "motor"] : q.type === "text" ? "" : q.o[0][0]);
const laatste = (q) => (q.type === "multi" ? [q.o ? q.o[q.o.length - 1][0] : "motor"] : q.type === "text" ? "" : q.o[q.o.length - 1][0]);

test("vragenlijst: unieke ids en geldige types", () => {
  assert.equal(new Set(VRAGEN.map((q) => q.id)).size, VRAGEN.length);
  for (const q of VRAGEN) assert.ok(["scale", "choice", "multi", "text"].includes(q.type), q.id);
});

test("adaptief: PHQ-2 laag -> geen PHQ-9 vervolgvragen", () => {
  const a = doorloop((q) => (q.id === "phq1" || q.id === "phq2" ? 0 : eerste(q)));
  assert.ok(!("phq3" in a) && !("phq9" in a));
  assert.equal(phq9Total(a), null);
});

test("adaptief: PHQ-2 >= 3 -> volledige PHQ-9", () => {
  const a = doorloop((q) => (q.id === "phq1" ? 2 : q.id === "phq2" ? 1 : q.id.startsWith("phq") ? 1 : eerste(q)));
  for (let i = 3; i <= 9; i++) assert.ok(`phq${i}` in a, `phq${i}`);
  assert.equal(phq9Total(a), 2 + 1 + 7);
});

test("adaptief: GAD-2 >= 3 -> GAD-7, anders niet", () => {
  const hoog = doorloop((q) => (q.id.startsWith("gad") ? 2 : eerste(q)));
  assert.equal(gad7Total(hoog), 14);
  const laag = doorloop((q) => (q.id.startsWith("gad") ? 0 : eerste(q)));
  assert.ok(!("gad3" in laag));
});

test("adaptief: geen kinderen -> geen leeftijdsvraag; relatie uit -> geen partnervraag", () => {
  const a = doorloop((q) => (q.id === "s_kids" ? "nee" : q.id === "s_relatie" ? "uit" : eerste(q)));
  assert.ok(!("s_kids_lft" in a) && !("s_rel_kaarten" in a));
});

test("adaptief: eenzaam -> vervolgvragen over contact", () => {
  const a = doorloop((q) => (q.id === "con_alleen" || q.id === "con_band" ? 3 : q.id === "con_leuk" || q.id === "con_steun" ? 0 : eerste(q)));
  assert.equal(contactScore(a).tot, 6);
  assert.ok("v_contact_spannend" in a && "v_wie_missen" in a);
});

test("adaptief: antwoord wijzigen ruimt overbodige vervolgvragen op", () => {
  let a = { phq1: 3, phq2: 3, phq3: 2 };
  a = opschonen({ ...a, phq1: 0, phq2: 0 });
  assert.ok(!("phq3" in a));
});

test("interesses top-3 alleen bij meer dan 3 interesses, opties uit eerdere keuze", () => {
  const a = doorloop((q) => (q.id === "i_blij" ? ["motor", "auto", "techniek", "koken"] : q.id === "i_top" ? ["motor"] : eerste(q)));
  assert.deepEqual(a.i_top, ["motor"]);
});

test("scoring: WHO-5 x4, crisis bij PHQ-9 item 9", () => {
  assert.equal(who5({ who1: 5, who2: 5, who3: 5, who4: 5, who5: 5 }), 100);
  assert.ok(isCrisis("phq9", 1)); assert.ok(!isCrisis("phq9", 0)); assert.ok(!isCrisis("phq8", 3));
  const a = doorloop((q) => (q.id.startsWith("phq") ? (q.id === "phq9" ? 1 : 2) : eerste(q)));
  const p = profiel(a);
  assert.ok(p.vlaggen.crisis && p.vlaggen.huisarts && p.vlaggen.opbouw);
  assert.match(p.samenvatting.advies, /hulplijn/);
});

test("profielcode: heen en terug, ook met emoji en accenten", () => {
  const a = doorloop((q) => (q.id === "d_dag" ? "Café met vrienden 😀 en motorrit" : eerste(q)));
  const p = profiel(a);
  const back = vanCode("hier is hij:\n" + naarCode(p) + "\n");
  assert.equal(back.open.goede_dag, "Café met vrienden 😀 en motorrit");
  assert.throws(() => vanCode("onzin"));
});

test("voortgang: totaal groeit mee met vertakkingen", () => {
  const laag = voortgang({ phq1: 0, phq2: 0 }).totaal, hoog = voortgang({ phq1: 3, phq2: 3 }).totaal;
  assert.equal(hoog - laag, 7);
});

// ---------- engine ----------
const basisProfiel = (o = {}) => {
  const a = doorloop((q) => (q.id in o ? o[q.id] : q.type === "multi" ? [] : eerste(q)));
  return profiel(opschonen({ ...a, ...o }));
};

test("tags: motor, rijbewijs, sociaal, grootte", () => {
  const motor = CARDS.find((c) => c.titel === "Motor huren");
  const t = deriveTags(motor);
  assert.ok(t.has("int:motor") && t.has("vereist:rijbewijs_a") && t.has("size:groot") && t.has("cat:S"));
  assert.ok(deriveTags(CARDS.find((c) => c.titel === "Bel een oude vriend")).has("sociaal"));
});

test("profiel: geen kids -> kidskaarten uit; geen motorrijbewijs -> motor huren uit", () => {
  const p = basisProfiel({ s_kids: "nee", p_vervoer: ["auto"] });
  const d = bouwDeck(CARDS, p);
  for (const c of CARDS.filter((c) => c.cat === "K")) assert.equal(d.weights[c.nr], 0);
  assert.equal(d.weights[CARDS.find((c) => c.titel === "Motor huren").nr], 0);
  const met = bouwDeck(CARDS, basisProfiel({ s_kids: "thuis", p_vervoer: ["rijbewijs_a"] }));
  assert.ok(met.weights[CARDS.find((c) => c.titel === "Motor huren").nr] > 0);
});

test("profiel: interesse motor -> motorkaarten hoger dan zonder", () => {
  const met = bouwDeck(CARDS, basisProfiel({ i_blij: ["motor"], p_vervoer: ["rijbewijs_a"] }));
  const zonder = bouwDeck(CARDS, basisProfiel({ i_blij: ["lezen"], p_vervoer: ["rijbewijs_a"] }));
  const nr = CARDS.find((c) => c.titel === "Motor huren").nr;
  assert.ok(met.weights[nr] > zonder.weights[nr]);
});

test("profiel: 'liever niet hoogtes' -> boulderen en indoor skydiven uit", () => {
  const d = bouwDeck(CARDS, basisProfiel({ i_nooit: ["hoogte"] }));
  for (const t of ["Boulderen", "Indoor skydiven"]) assert.equal(d.weights[CARDS.find((c) => c.titel === t).nr], 0, t);
});

test("opbouwmodus: zware kaarten lager, kleine hoger; WHO-5 check >= 52 zet hem uit", () => {
  const zwaar = basisProfiel({ who1: 0, who2: 0, who3: 0, who4: 0, who5: 0 });
  assert.ok(opbouwActief(zwaar, []));
  const d = bouwDeck(CARDS, zwaar), licht = bouwDeck(CARDS, zwaar, {}, [{ datum: "2099-01-01", who5: 70 }]);
  const groot = CARDS.find((c) => c.titel === "Offroad").nr, klein = CARDS.find((c) => c.titel === "Tien keer dankbaar").nr;
  assert.ok(d.weights[groot] < licht.weights[groot] && d.weights[klein] > licht.weights[klein]);
  assert.ok(!opbouwActief(zwaar, [{ datum: "2099-01-01", who5: 70 }]));
});

test("feedback 'niets voor mij': kaart uit, vergelijkbare kaarten lager, andere ongemoeid", () => {
  const card = CARDS.find((c) => c.titel === "Racetaxi");
  const { learned, wijzigingen } = verwerkFeedback({}, card, { voor: 5, na: 4, oordeel: "niets", redenen: ["niet_mijn_ding"] }, CARDS);
  assert.ok(learned.retired.includes(card.nr));
  assert.ok(wijzigingen.length > 0);
  for (const w of wijzigingen) assert.ok(w.naar < w.van && w.gelijkenis >= 0.4);
  assert.ok(wijzigingen.every((w) => CARDS.find((c) => c.nr === w.nr).cat === "S" || gelijkenis(card, CARDS.find((c) => c.nr === w.nr)) >= 0.4));
  assert.equal(gewicht(card, null, learned), 0);
  const ver = CARDS.find((c) => c.titel === "Drie goede dingen");
  assert.equal(gewicht(ver, null, learned), gewicht(ver, null, {}));
});

test("feedback positief: kaart en vergelijkbare kaarten omhoog", () => {
  const card = CARDS.find((c) => c.titel === "Outdoor karten");
  const { learned, wijzigingen } = verwerkFeedback({}, card, { voor: 3, na: 8, oordeel: "top", redenen: ["deed_goed"] }, CARDS);
  assert.ok(learned.card[card.nr] > 1 && wijzigingen.every((w) => w.naar > w.van));
  assert.ok(learned.tag["cat:S"] > 1);
});

test("feedback redenen sturen tags: te duur, te lang, te sociaal", () => {
  const card = CARDS.find((c) => c.titel === "Hotelnacht") || CARDS.find((c) => c.titel === "Eén nacht weg");
  const { learned } = verwerkFeedback({}, card, { voor: 5, na: 5, oordeel: "oke", redenen: ["te_duur", "te_lang", "te_sociaal"] }, CARDS);
  assert.ok(learned.tag["bud:3"] < 1 && learned.tag["size:groot"] < 1 && learned.tag["sociaal"] < 1);
});

test("leren is begrensd en muteert invoer niet", () => {
  const card = CARDS[0]; let L = {};
  const orig = JSON.stringify(L);
  for (let i = 0; i < 50; i++) L = verwerkFeedback(L, card, { voor: 1, na: 10, oordeel: "top", redenen: ["deed_goed", "nog_eens"] }, CARDS).learned;
  assert.equal(orig, "{}");
  for (const v of Object.values(L.tag)) assert.ok(v <= 3 && v >= 0.3);
  assert.ok(gewicht(card, null, L) <= 10);
});

test("gewogen loting volgt deck-gewichten", () => {
  const weights = Object.fromEntries(CARDS.map((c) => [c.nr, c.cat === "M" ? 5 : 0.01]));
  let m = 0;
  for (let i = 0; i < 300; i++) if (pickForMoment(CARDS, { ctx: { tijd: 99999, energie: 3, zin: "*", plek: "x", wie: ["kids", "partner"], budget: 3 }, weights }).card.cat === "M") m++;
  assert.ok(m > 240, String(m));
  const nul = Object.fromEntries(CARDS.map((c) => [c.nr, c.cat === "A" ? 0 : 1]));
  for (let i = 0; i < 100; i++) assert.notEqual(pickForMoment(CARDS, { cat: "ALL", weights: nul, ctx: { tijd: 99999, energie: 3, zin: "*", plek: "x", wie: [], budget: 3 } }).card.cat, "A");
});


test("deck: actieve kaarten boven drempel, telling per categorie klopt", () => {
  const d = bouwDeck(CARDS, basisProfiel({}));
  assert.equal(d.actief, d.items.filter((x) => x.w >= ACTIEF_DREMPEL).length);
  assert.equal(Object.values(d.perCat).reduce((a, b) => a + b, 0), d.actief);
});

test("opschonen: top-3 interesses volgen gewijzigde interesses", () => {
  const b = opschonen({ i_blij: ["motor", "koken", "lezen", "foto"], i_top: ["motor", "koken"] });
  assert.deepEqual(opschonen({ ...b, i_blij: ["koken", "lezen", "foto", "film"] }).i_top, ["koken"]);
});


test("feedback: één 'niets voor mij' laat een andere categorie niet instorten", () => {
  const a = CARDS.find((c) => /skydiv/i.test(c.titel)), b = CARDS.find((c) => /karten/i.test(c.titel));
  assert.equal(deeltKern(a, b), false);
  const { learned } = verwerkFeedback({}, a, { oordeel: "niets", redenen: ["niet_mijn_ding"], voor: 6, na: 3 }, CARDS);
  assert.ok(gewicht(b, null, learned) / gewicht(b, null, {}) >= 0.7);
  assert.ok(learned.retired.includes(a.nr));
});

test("feedback: vergelijkbare kaart in dezelfde categorie zakt wel", () => {
  const a = CARDS.find((c) => /skydiv/i.test(c.titel));
  const { learned, wijzigingen } = verwerkFeedback({}, a, { oordeel: "niets", redenen: ["niet_mijn_ding"] }, CARDS);
  assert.ok(wijzigingen.length > 0);
  for (const w of wijzigingen) {
    const c = CARDS.find((x) => x.nr === w.nr);
    assert.ok(deeltKern(a, c));
    assert.ok(gewicht(c, null, learned) < gewicht(c, null, {}));
  }
});

test("feedback: geen kaart zakt onder de helft door één oordeel", () => {
  const a = CARDS[0];
  const { learned } = verwerkFeedback({}, a, { oordeel: "niets", redenen: ["niet_mijn_ding"], voor: 8, na: 2 }, CARDS);
  for (const c of CARDS) if (c.nr !== a.nr) assert.ok(gewicht(c, null, learned) / gewicht(c, null, {}) >= (deeltKern(a, c) ? 0.35 : 0.6), c.titel);
});

test("meerdaags: standaard naar achteren, 'liever niet' eruit, 'graag' normaal", () => {
  const m = CARDS.find((c) => c.titel === "Drie goede dingen"), e = CARDS.find((c) => c.titel === "Tien keer dankbaar");
  const p = (v) => ({ voorkeuren: { meerdaags: v } });
  assert.ok(gewicht(m, null) < ACTIEF_DREMPEL);
  assert.equal(gewicht(m, p(0)), 0);
  assert.equal(gewicht(m, p(2)), gewicht(e, p(2)));
  assert.ok(gewicht(m, p(1)) < gewicht(m, p(2)));
});

// ---------- snelle versie ----------
function doorloopKort(kies) {
  let a = { _modus: "kort" }, n = 0;
  for (let q = volgende(a); q; q = volgende(a)) { a[q.id] = kies(q, a); a = opschonen(a); if (++n > 200) throw new Error("lus"); }
  return a;
}

test("kort: max 38 vragen zonder vervolg, geldig profiel met modus kort", () => {
  const a = doorloopKort((q) => (/^(phq|gad)/.test(q.id) ? 0 : eerste(q)));
  const n = Object.keys(a).length - 1;
  assert.ok(n <= 38 && n >= 20, "aantal " + n);
  assert.ok(!("tipi1" in a) && !("swls1" in a));
  const p = profiel(a);
  assert.equal(p.modus, "kort");
  for (const k of ["E", "A", "C", "ES", "O"]) assert.ok(p.scores.tipi[k] >= 1 && p.scores.tipi[k] <= 7, k);
  assert.ok(p.scores.swls >= 5 && p.scores.swls <= 35);
  for (const v of Object.values(p.scores.behoeften)) assert.ok(v >= 1 && v <= 5);
  assert.deepEqual(vanCode(naarCode(p)).modus, "kort");
  assert.ok(bouwDeck(CARDS, p).actief > 50);
});

test("kort: positieve PHQ-2 vraagt toch de volledige PHQ-9 (crisisvraag)", () => {
  const a = doorloopKort((q) => (q.id === "phq1" || q.id === "phq2" ? 3 : eerste(q)));
  assert.ok("phq9" in a); assert.notEqual(phq9Total(a), null);
  assert.ok(isCrisis("phq9", 1));
});

test("kort: eenzaamheid geschaald, zelfde grenzen als volledig", () => {
  assert.equal(contactScore({ _modus: "kort", con_alleen: 3, con_steun: 0 }).tot, 6);
  assert.equal(contactScore({ _modus: "kort", con_alleen: 0, con_steun: 3 }).tot, 0);
  assert.equal(contactScore({ con_alleen: 3, con_band: 3, con_leuk: 0, con_steun: 0 }).tot, 6);
});

test("aanvullen: kort -> volledig behoudt antwoorden en vraagt alleen de rest", () => {
  const a = doorloopKort((q) => (/^(phq|gad)/.test(q.id) ? 0 : eerste(q)));
  const vol = { ...a, _modus: "vol" };
  const q = volgende(vol); assert.ok(q && !(q.id in a));
  let b = vol, n = 0;
  for (let x = volgende(b); x; x = volgende(b)) { b[x.id] = eerste(x); b = opschonen(b); n++; }
  for (const k of Object.keys(a)) if (k !== "_modus") assert.deepEqual(b[k], a[k], k);
  assert.equal(profiel(b).modus, "volledig");
  assert.ok("tipi1" in b && "swls1" in b);
  assert.ok(n > 20);
});

test("vragenlijst.html biedt snel en volledig aan, app biedt aanvullen", () => {
  const h = readFileSync(new URL("../vragenlijst.html", import.meta.url), "utf8");
  assert.match(h, /Snelle versie/); assert.match(h, /Volledige versie/); assert.match(h, /aanvullen/);
  assert.match(readFileSync(new URL("../app.js", import.meta.url), "utf8"), /vragenlijst\.html\?aanvullen/);
});

test("kort: WHO-5 zit erin (opbouwmodus en 14-dagencheck)", () => {
  const a = doorloopKort((q) => (/^(phq|gad)/.test(q.id) ? 0 : eerste(q)));
  for (let i = 1; i <= 5; i++) assert.ok(`who${i}` in a);
  assert.equal(profiel(a).scores.who5, 100);
});

test("vragenlijst: geen De Jong Gierveld meer, wel bronvermeldingen en WHO-vertaalzin", () => {
  assert.ok(!VRAGEN.some((q) => /^djg/.test(q.id)));
  const h = readFileSync(new URL("../vragenlijst.html", import.meta.url), "utf8");
  assert.doesNotMatch(h, /Gierveld/);
  for (const x of ["WHO-5", "niet gemaakt door de WHO", "Diener", "Gosling", "Bush", "Spitzer"]) assert.ok(h.includes(x), x);
});
