import { test } from "node:test";
import assert from "node:assert/strict";
import { pickCard, categoryStats, catsThisWeek, clampScore, progress, validBackup } from "../logic.js";
import { CARDS, CATS } from "../cards.js";

const fixed = (v) => () => v;

test("data: 100 kaarten, 10 categorieën van 10, unieke nummers", () => {
  assert.equal(CARDS.length, 100);
  assert.equal(CATS.length, 10);
  for (const c of CATS) assert.equal(CARDS.filter((k) => k.cat === c.id).length, 10, c.id);
  assert.equal(new Set(CARDS.map((c) => c.nr)).size, 100);
  for (const c of CARDS) for (const f of ["titel", "opdracht", "duur", "budget", "nodig"]) assert.ok(c[f], `${c.nr}.${f}`);
});

test("pickCard: alleen uit gekozen categorie", () => {
  for (let i = 0; i < 50; i++) assert.equal(pickCard(CARDS, { cat: "S" }).cat, "S");
});

test("pickCard: voorkeur voor niet-gedane kaarten", () => {
  const s = CARDS.filter((c) => c.cat === "S").map((c) => c.nr);
  const card = pickCard(CARDS, { cat: "S", doneNrs: s.slice(0, 9), rng: fixed(0) });
  assert.equal(card.nr, s[9]);
});

test("pickCard: alles gedaan -> gedane kaart mag terug", () => {
  const s = CARDS.filter((c) => c.cat === "S").map((c) => c.nr);
  assert.ok(pickCard(CARDS, { cat: "S", doneNrs: s }));
});

test("pickCard: geparkeerd en overgeslagen worden vermeden", () => {
  const s = CARDS.filter((c) => c.cat === "A").map((c) => c.nr);
  const card = pickCard(CARDS, { cat: "A", parkedNrs: s.slice(0, 5), skipNrs: s.slice(5, 9), rng: fixed(0.99) });
  assert.equal(card.nr, s[9]);
});

test("pickCard: lege categorie -> null", () => {
  assert.equal(pickCard(CARDS, { cat: "X" }), null);
});

test("pickCard: rng=1 valt niet buiten de pool", () => {
  assert.ok(pickCard(CARDS, { cat: "A", rng: fixed(1) }));
});

test("categoryStats: gemiddeld verschil, beste eerst, onvolledige logs genegeerd", () => {
  const logs = [
    { cat: "S", voor: 3, na: 8 }, { cat: "S", voor: 4, na: 7 },
    { cat: "A", voor: 5, na: 6 }, { cat: "A", voor: 5, na: null },
  ];
  assert.deepEqual(categoryStats(logs), [{ cat: "S", n: 2, avgDelta: 4 }, { cat: "A", n: 1, avgDelta: 1 }]);
});

test("catsThisWeek: telt alleen laatste 7 dagen, uniek", () => {
  const now = new Date("2027-01-10T12:00:00Z").getTime();
  const logs = [
    { cat: "S", datum: "2027-01-09T10:00:00Z" }, { cat: "S", datum: "2027-01-08T10:00:00Z" },
    { cat: "A", datum: "2027-01-05T10:00:00Z" }, { cat: "B", datum: "2026-12-20T10:00:00Z" },
  ];
  assert.equal(catsThisWeek(logs, now), 2);
});

test("clampScore", () => {
  assert.equal(clampScore(0), 1); assert.equal(clampScore(11), 10);
  assert.equal(clampScore("7"), 7); assert.equal(clampScore("x"), null);
});

test("progress en validBackup", () => {
  assert.deepEqual(progress(CARDS, [{ nr: 1 }, { nr: 1 }, { nr: 2 }]), { gedaan: 2, totaal: 100 });
  assert.ok(validBackup({ app: "lichtpuntjes", logs: [], custom: [] }));
  assert.ok(!validBackup({ logs: [] }));
});

import { pickForMoment, pastNu, momentVan, DEFAULT_CTX } from "../logic.js";
const ctx = (o) => ({ ...DEFAULT_CTX, ...o });

test("tags: elke kaart heeft geldige tags", () => {
  for (const c of CARDS) {
    assert.ok(c.min >= 1 && ["i", "o", "x"].includes(c.plek) && [1, 2, 3].includes(c.energie), c.nr);
    assert.ok("rasmv".includes(c.zin) && ["", "o", "a"].includes(c.moment) && [0, 1, 2, 3].includes(c.budgetNiv), c.nr);
  }
});

test("voorbeeld: 8 uur 's ochtends, mooi weer, weinig energie, 1 uur, gratis -> geen leesopdracht van 2 uur", () => {
  const c = ctx({ tijd: 60, energie: 1, plek: "o", budget: 0, zin: "*" });
  for (let i = 0; i < 200; i++) {
    const { card, relaxed } = pickForMoment(CARDS, { ctx: c, hour: 8 });
    assert.equal(relaxed, false);
    assert.ok(card.min <= 60 && card.energie <= 1 && card.budgetNiv === 0, card.titel);
    assert.ok(!card.titel.startsWith("Lees"));
  }
});

test("mooi weer: buitenkaarten krijgen voorrang", () => {
  const c = ctx({ tijd: 99999, energie: 3, plek: "o", budget: 3, wie: ["kids", "vriendin"] });
  let buiten = 0;
  for (let i = 0; i < 300; i++) if (pickForMoment(CARDS, { ctx: c, hour: 12 }).card.plek !== "i") buiten++;
  assert.ok(buiten === 300, `buiten ${buiten}`);
});

test("binnen: nooit een buitenkaart", () => {
  const c = ctx({ tijd: 99999, energie: 3, plek: "i", budget: 3, wie: ["kids", "vriendin"] });
  for (let i = 0; i < 300; i++) assert.notEqual(pickForMoment(CARDS, { ctx: c, hour: 20 }).card.plek, "o");
});

test("zin wordt gevolgd als er een passende kaart is", () => {
  const c = ctx({ tijd: 99999, energie: 3, budget: 3, zin: "v", wie: ["kids", "vriendin"] });
  for (let i = 0; i < 100; i++) assert.equal(pickForMoment(CARDS, { ctx: c, hour: 12 }).card.zin, "v");
});

test("kids- en vriendinkaarten alleen als die erbij zijn", () => {
  assert.ok(!pastNu(CARDS.find((c) => c.cat === "K"), ctx({ tijd: 99999, energie: 3, budget: 3 }), 12));
  assert.equal(pickForMoment(CARDS, { cat: "V", ctx: ctx({ tijd: 99999, energie: 3, budget: 3, wie: ["vriendin"] }), hour: 12 }).relaxed, false);
});

test("ochtendkaart (zonsopkomst) alleen 's ochtends", () => {
  const zon = CARDS.find((c) => c.titel === "Zonsopkomst");
  const c = ctx({ tijd: 99999, energie: 3, budget: 3 });
  assert.ok(pastNu(zon, c, 7)); assert.ok(!pastNu(zon, c, 21));
  assert.equal(momentVan(7), "o"); assert.equal(momentVan(13), "m"); assert.equal(momentVan(20), "a");
});

test("niets past -> eisen loslaten en toch een kaart geven", () => {
  const r = pickForMoment(CARDS, { cat: "S", ctx: ctx({ tijd: 20, energie: 1, budget: 0, plek: "i" }), hour: 12 });
  assert.ok(r.card && r.relaxed && r.card.cat === "S");
});

test("eigen kaarten zonder tags passen altijd", () => {
  assert.ok(pastNu({ nr: 1001, cat: "E" }, ctx({ tijd: 20, energie: 1, budget: 0 }), 3));
});
