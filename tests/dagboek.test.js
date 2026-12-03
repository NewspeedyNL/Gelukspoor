import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stemmingen, kaartDagen, kaartenOpDag, stemmingsEffect, stemmingsFactoren, topFlop, maandKalender, weekTerugblik, weekId, MIN_DAGEN } from "../dagboek.js";
import { gewicht, bouwDeck } from "../engine.js";
import { isoDag } from "../logic.js";
import { CARDS } from "../cards.js";

const dag = (n) => `2026-11-${String(n).padStart(2, "0")}`;
const log = (nr, cat, d, voor = 5, na = 7, extra = {}) => ({ nr, cat, titel: "K" + nr, voor, na, datum: d + "T15:00:00", start: d + "T10:00:00", ...extra });

test("stemmingen: alleen geldige 1-5, notities komen er niet in", () => {
  const s = stemmingen([{ dag: dag(1), stemming: 4, notitie: "geheim" }, { dag: dag(2), stemming: 9 }, { dag: dag(3), notitie: "x" }]);
  assert.deepEqual(s, { [dag(1)]: 4 });
  assert.ok(!JSON.stringify(s).includes("geheim"));
});

test("kaartDagen: start t/m afronding, max 14", () => {
  assert.deepEqual(kaartDagen({ start: dag(1) + "T09:00", datum: dag(3) + "T20:00" }), [dag(1), dag(2), dag(3)]);
  assert.equal(kaartDagen({ start: "2026-10-01T12:00", datum: dag(30) + "T12:00" }).length, 14);
  assert.deepEqual(kaartDagen({ datum: dag(5) + "T12:00" }), [dag(5)]);
});

test("kaartenOpDag: afgeronde en lopende kaarten", () => {
  const logs = [log(1, "B", dag(4))];
  const vandaag = new Date();
  const lopend = [{ id: "l1", nr: 2, cat: "A", titel: "X", voor: 6, start: vandaag.toISOString() }, { id: "l2", nr: 3, cat: "A", voor: null, start: vandaag.toISOString() }];
  assert.equal(kaartenOpDag(dag(4), logs, []).length, 1);
  assert.equal(kaartenOpDag(dag(4), logs, [])[0].soort, "af");
  const nu = kaartenOpDag(isoDag(vandaag), [], lopend);
  assert.equal(nu.length, 1);
  assert.equal(nu[0].soort, "bezig");
});

test("stemmingsEffect: basis uit dagen zonder kaart, effect per categorie en kaart", () => {
  const stem = {}; for (let i = 1; i <= 10; i++) stem[dag(i)] = 3;
  stem[dag(2)] = 5; stem[dag(4)] = 5; stem[dag(6)] = 2;
  const logs = [log(1, "B", dag(2)), log(2, "B", dag(4)), log(3, "S", dag(6), 6, 4, { oordeel: "niets" })];
  const e = stemmingsEffect(stem, logs);
  assert.equal(e.basis, 3);
  assert.equal(e.dagen, 10);
  assert.deepEqual(e.perCat.B, { n: 2, effect: 2 });
  assert.deepEqual(e.perCat.S, { n: 1, effect: -1 });
  assert.equal(e.perKaart[3].niets, true);
  assert.equal(e.perKaart[1].delta, 2);
});

test("stemmingsEffect: leeg dagboek geeft geen basis", () => {
  const e = stemmingsEffect({}, [log(1, "B", dag(2))]);
  assert.equal(e.basis, null);
  assert.deepEqual(stemmingsFactoren(e), { cat: {}, card: {} });
});

test("stemmingsFactoren: pas na MIN_DAGEN en min. aantallen, mild begrensd", () => {
  const kort = { dagen: MIN_DAGEN - 1, perCat: { B: { n: 5, effect: 2 } }, perKaart: {} };
  assert.deepEqual(stemmingsFactoren(kort).cat, {});
  const f = stemmingsFactoren({ dagen: 20, perCat: { B: { n: 3, effect: 4 }, S: { n: 3, effect: -4 }, A: { n: 2, effect: 2 } },
    perKaart: { 7: { n: 2, effect: 1 }, 8: { n: 1, effect: 2 } } });
  assert.equal(f.cat.B, 1.3); assert.equal(f.cat.S, 0.8); assert.ok(!("A" in f.cat));
  assert.equal(f.card[7], 1.2); assert.ok(!(8 in f.card));
});

test("engine: stemmingsfactor verschuift gewicht, zonder factor gelijk", () => {
  const c = CARDS.find((k) => k.cat === "B");
  const basis = gewicht(c, null, {}, false);
  assert.equal(gewicht(c, null, {}, false, null), basis);
  assert.ok(gewicht(c, null, {}, false, { cat: { B: 1.3 }, card: {} }) > basis);
  assert.ok(gewicht(c, null, {}, false, { cat: {}, card: { [c.nr]: 0.8 } }) < basis);
  const d = bouwDeck(CARDS, null, {}, [], { cat: { B: 1.3 }, card: {} });
  assert.ok(d.weights[c.nr] > bouwDeck(CARDS, null).weights[c.nr]);
});

test("topFlop: top positief, flop negatief of 'niets voor mij'", () => {
  const e = { perKaart: {
    1: { nr: 1, cat: "B", titel: "a", effect: 1, delta: 2 }, 2: { nr: 2, cat: "B", titel: "b", effect: -1, delta: -2 },
    3: { nr: 3, cat: "S", titel: "c", effect: 0.5, delta: 2, niets: true }, 4: { nr: 4, cat: "S", titel: "d", effect: null, delta: 6 } } };
  const { top, flop } = topFlop(e);
  assert.deepEqual(top.map((k) => k.nr), [4, 1]);
  assert.deepEqual(flop.map((k) => k.nr), [2, 3]);
});

test("maandKalender: weken van 7, maandag eerst, juiste dagen", () => {
  const w = maandKalender(2026, 11, { "2026-12-03": 4 }); // december 2026 begint op dinsdag
  assert.ok(w.every((r) => r.length === 7));
  assert.equal(w[0][0], null);
  assert.equal(w[0][1].dag, "2026-12-01");
  assert.equal(w.flat().filter(Boolean).length, 31);
  assert.equal(w.flat().find((c) => c?.dag === "2026-12-03").stemming, 4);
});

test("weekTerugblik: gemiddelde, vorige week, kaarten en beste dag", () => {
  const nu = new Date("2026-11-14T20:00:00");
  const stem = { [dag(14)]: 5, [dag(12)]: 3, [dag(5)]: 2, [dag(1)]: 5 };
  const w = weekTerugblik(stem, [log(1, "B", dag(12), 4, 8), log(2, "A", dag(13), 5, 6), log(3, "A", dag(2))], nu);
  assert.equal(w.ingevuld, 2); assert.equal(w.gemiddeld, 4); assert.equal(w.vorige, 3.5);
  assert.equal(w.kaarten, 2); assert.equal(w.cats, 2); assert.equal(w.besteDag, dag(14));
  assert.deepEqual(w.besteKaart, { titel: "K1", delta: 4 });
});

test("weekId: ISO-week", () => {
  assert.equal(weekId(new Date("2026-12-03T12:00")), "2026-W49");
  assert.equal(weekId(new Date("2027-01-01T12:00")), "2026-W53");
});

test("privacy: dagboeknotities gaan nooit de engine in", () => {
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  const eng = readFileSync(new URL("../engine.js", import.meta.url), "utf8");
  assert.doesNotMatch(eng, /dagboek|notitie/);
  // getDeck krijgt alleen stemmingsfactoren
  assert.match(app, /stemmingsFactoren\(await getEffect\(\)\)/);
  assert.match(app, /const getStem = async \(\) => stemmingen\(await DB\.all\("dagboek"\)\)/);
});

import { profielSuggestie, pasSuggestieToe } from "../dagboek.js";
const eff = (perCat, dagen = 20) => ({ dagen, perCat, perKaart: {} });
const nu = new Date("2026-12-03T12:00:00");

test("profielSuggestie: sterkste categorie op stemming, richting klopt", () => {
  const s = profielSuggestie(eff({ B: { n: 3, effect: 0.8 }, S: { n: 4, effect: -1.2 }, A: { n: 2, effect: 3 } }), [], [], nu);
  assert.deepEqual(s, { cat: "S", waarde: -1.2, bron: "stemming", n: 4, richting: "minder" });
});

test("profielSuggestie: drempel, te weinig data en te kort dagboek geven niets", () => {
  assert.equal(profielSuggestie(eff({ B: { n: 5, effect: 0.4 } }), [], [], nu), null);
  assert.equal(profielSuggestie(eff({ B: { n: 5, effect: 2 } }, 3), [], [], nu), null);
  assert.equal(profielSuggestie(null, [], [], nu), null);
});

test("profielSuggestie: zonder dagboek op voor/na-verschil van kaarten", () => {
  const logs = [log(1, "C", dag(1), 4, 7), log(2, "C", dag(2), 5, 7), log(3, "C", dag(3), 5, 6)];
  const s = profielSuggestie(null, logs, [], nu);
  assert.equal(s.cat, "C"); assert.equal(s.bron, "kaart"); assert.equal(s.richting, "vaker"); assert.equal(s.waarde, 1);
});

test("profielSuggestie: recent besluit (ja of nee) 30 dagen pauze", () => {
  const e = eff({ B: { n: 3, effect: 1 }, S: { n: 3, effect: 0.6 } });
  assert.equal(profielSuggestie(e, [], [{ cat: "B", keuze: "nee", datum: "2026-11-20T12:00:00" }], nu).cat, "S");
  assert.equal(profielSuggestie(e, [], [{ cat: "B", keuze: "ja", datum: "2026-10-01T12:00:00" }], nu).cat, "B");
});

test("pasSuggestieToe: categorie-tag omhoog/omlaag, begrensd, niet muterend", () => {
  const L = { tag: { "cat:B": 2.5 }, card: { 1: 2 } };
  const a = pasSuggestieToe(L, { cat: "B", richting: "vaker" });
  assert.equal(a.tag["cat:B"], 3); assert.equal(L.tag["cat:B"], 2.5); assert.deepEqual(a.card, { 1: 2 });
  assert.equal(pasSuggestieToe({}, { cat: "S", richting: "minder" }).tag["cat:S"], 0.75);
  const c = CARDS.find((k) => k.cat === "B");
  assert.ok(gewicht(c, null, a) > gewicht(c, null, {}));
});

import { draaiSuggestieTerug } from "../dagboek.js";
test("draaiSuggestieTerug: heft toepassen op", () => {
  for (const richting of ["vaker", "minder"]) {
    const L = draaiSuggestieTerug(pasSuggestieToe({ tag: { "cat:B": 1.2 } }, { cat: "B", richting }), { cat: "B", richting });
    assert.ok(Math.abs(L.tag["cat:B"] - 1.2) < 0.002, richting);
  }
});
