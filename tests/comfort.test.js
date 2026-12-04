import { test } from "node:test";
import assert from "node:assert/strict";
import * as C from "../kern/comfort.js";

const T0 = new Date("2026-12-01T12:00:00Z");
const dag = (n) => new Date(+T0 + n * 864e5);

test("comfort: eerste week alleen niveau 1, daarna het plafond", () => {
  const c = C.nieuwComfort(T0);
  assert.equal(C.maxNiveau(c, dag(0)), 1);
  assert.equal(C.maxNiveau(c, dag(6.9)), 1);
  assert.equal(C.maxNiveau(c, dag(7)), 2);
  assert.equal(C.maxNiveau(c, dag(7), 1), 1);
  assert.equal(C.maxNiveau(null), 3);
});

test("comfort: bestaande gebruikers slaan comfortweek en check over", () => {
  const logs = [{ datum: "2026-10-01T10:00:00Z" }, { datum: "2026-10-02T10:00:00Z" }, { datum: "2026-10-03T10:00:00Z" }];
  const c = C.nieuwComfort(T0, logs);
  assert.equal(C.inComfortWeek(c, T0), false);
  assert.equal(C.checkNodig(c, 3), false);
});

test("comfort: grens-check bepaalt plafond, aaneengesloten vanaf 1", () => {
  assert.equal(C.grensPlafond({ 2: "ja", 3: "ja" }), 3);
  assert.equal(C.grensPlafond({ 2: "ja", 3: "nee" }), 2);
  assert.equal(C.grensPlafond({ 2: "nee", 3: "ja" }), 1);
  assert.equal(C.grensPlafond({ 2: "later", 3: "later" }), 1);
  const c = C.verwerkGrens(C.nieuwComfort(T0), { 2: "ja", 3: "later" }, T0);
  assert.equal(c.plafond, 2);
  assert.ok(c.later);
  assert.equal(C.grensNodig(c, dag(1)), false);
  assert.equal(C.grensNodig(c, dag(C.HERVRAAG_DAGEN)), true);
  assert.equal(C.verwerkGrens(C.nieuwComfort(T0), { 2: "ja", 3: "nee" }, T0).later, null);
});

test("comfort: grens-check uitstellen vraagt over 3 dagen opnieuw", () => {
  const c = C.grensUitstellen(C.nieuwComfort(T0), T0);
  assert.equal(C.grensNodig(c, dag(1)), false);
  assert.equal(C.grensNodig(c, dag(3)), true);
});

test("comfort: twee partners -> voorzichtigste antwoord telt", () => {
  assert.deepEqual(C.combineerGrens({ 1: "ja", 2: "ja", 3: "later" }, { 1: "ja", 2: "later", 3: "ja" }), { 1: "ja", 2: "later", 3: "later" });
  assert.deepEqual(C.combineerGrens({ 2: "nee" }, { 2: "ja" })[2], "nee");
});

test("comfort: check na 3 kaarten; 'te makkelijk' beëindigt de comfortweek", () => {
  const c = C.nieuwComfort(T0);
  assert.equal(C.checkNodig(c, 2), false);
  assert.equal(C.checkNodig(c, 3), true);
  const m = C.verwerkCheck(c, "makkelijk", dag(2));
  assert.equal(C.checkNodig(m, 5), false);
  assert.equal(C.inComfortWeek(m, dag(2)), false);
  assert.equal(C.maxNiveau(m, dag(2), 1), 2);
  assert.equal(C.maxNiveau(C.verwerkCheck(c, "ja", dag(2)), dag(2)), 1);
});

test("comfort: uitdaging alleen na comfortweek, niet bij 'nee', max 1x per week; positief verhoogt plafond", () => {
  let c = C.verwerkGrens(C.nieuwComfort(T0), { 2: "ja", 3: "later" }, T0);
  assert.equal(C.uitdagingMogelijk(c, dag(3)), false);
  assert.equal(C.uitdagingMogelijk(c, dag(8)), true);
  c = C.antwoordAanbod(c, true, dag(8));
  assert.equal(C.uitdagingNiveau(c), 3);
  assert.equal(C.uitdagingMogelijk(c, dag(9)), false);
  c = C.uitdagingGetrokken(c);
  assert.equal(C.uitdagingNiveau(c), null);
  assert.equal(C.uitdagingMogelijk(c, dag(10)), false);
  assert.equal(C.uitdagingMogelijk(c, dag(15)), true);
  const neg = C.verwerkUitdaging(c, 3, false, dag(10));
  assert.equal(C.plafondVan(neg), 2);
  const pos = C.verwerkUitdaging(c, 3, true, dag(10));
  assert.equal(C.plafondVan(pos), 3);
  assert.equal(C.uitdagingMogelijk(pos, dag(30)), false);
  const nee = C.verwerkGrens(C.nieuwComfort(T0), { 2: "ja", 3: "nee" }, T0);
  assert.equal(C.uitdagingMogelijk(nee, dag(8)), false);
  // verdiend niveau blijft staan na een nieuwe grens-check
  assert.equal(C.plafondVan(C.verwerkGrens(pos, { 2: "nee", 3: "nee" }, dag(40))), 3);
});

test("comfort: voorbeelden één per niveau, gewicht 0 doet niet mee; alternatieven uit andere groepen", () => {
  const cards = [1, 2, 3, 4, 5, 6].map((nr) => ({ nr, g: nr % 3, n: ((nr - 1) % 3) + 1 }));
  const niv = (c) => c.n;
  const vb = C.kiesVoorbeelden(cards, niv, { weights: { 3: 0 }, rng: () => 0 });
  assert.deepEqual(vb.map((c) => c?.n), [1, 2, 3]);
  assert.equal(vb[2].nr, 6);
  const alt = C.kiesAlternatieven(cards, niv, (c) => c.g, { vermijd: [0], max: 3, rng: () => 0.5 });
  assert.equal(alt.length, 2);
  assert.ok(alt.every((c) => c.g !== 0));
  assert.equal(new Set(alt.map((c) => c.g)).size, 2);
  assert.ok(C.kiesAlternatieven(cards, niv, (c) => c.g, { max: 1 }).every((c) => c.n === 1));
});
