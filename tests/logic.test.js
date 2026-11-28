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
