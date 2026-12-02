import { test } from "node:test";
import assert from "node:assert/strict";
import { pickCard, categoryStats, catsThisWeek, clampScore, progress, validBackup, STYLE } from "../logic.js";
import { CARDS, CATS } from "../cards.js";

const fixed = (v) => () => v;

test("data: 290+ kaarten, 15 categorieën, unieke nummers en titels, vooral eendaags", () => {
  assert.ok(CARDS.length >= 290);
  assert.equal(CATS.length, 15);
  for (const c of CATS) { assert.ok(CARDS.filter((k) => k.cat === c.id).length >= 16, c.id); assert.ok(STYLE[c.id], c.id); }
  assert.equal(new Set(CARDS.map((c) => c.nr)).size, CARDS.length);
  assert.equal(new Set(CARDS.map((c) => c.titel)).size, CARDS.length);
  CARDS.forEach((c, i) => assert.equal(c.nr, i + 1));
  assert.ok(CARDS.filter((c) => dagenVan(c) > 1).length / CARDS.length < 0.05);
  for (const c of CARDS.slice(100)) assert.equal(dagenVan(c), 1, c.titel);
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
  const card = pickCard(CARDS, { cat: "A", parkedNrs: s.slice(0, 5), skipNrs: s.slice(5, -1), rng: fixed(0.99) });
  assert.equal(card.nr, s.at(-1));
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
  assert.deepEqual(progress(CARDS, [{ nr: 1 }, { nr: 1 }, { nr: 2 }]), { gedaan: 2, totaal: CARDS.length });
  assert.ok(validBackup({ app: "gelukspoor", logs: [], custom: [] }));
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
  const c = ctx({ tijd: 99999, energie: 3, plek: "o", budget: 3, wie: ["kids", "partner"] });
  let buiten = 0;
  for (let i = 0; i < 300; i++) if (pickForMoment(CARDS, { ctx: c, hour: 12 }).card.plek !== "i") buiten++;
  assert.ok(buiten === 300, `buiten ${buiten}`);
});

test("binnen: nooit een buitenkaart", () => {
  const c = ctx({ tijd: 99999, energie: 3, plek: "i", budget: 3, wie: ["kids", "partner"] });
  for (let i = 0; i < 300; i++) assert.notEqual(pickForMoment(CARDS, { ctx: c, hour: 20 }).card.plek, "o");
});

test("zin wordt gevolgd als er een passende kaart is", () => {
  const c = ctx({ tijd: 99999, energie: 3, budget: 3, zin: "v", wie: ["kids", "partner"] });
  for (let i = 0; i < 100; i++) assert.equal(pickForMoment(CARDS, { ctx: c, hour: 12 }).card.zin, "v");
});

test("kids- en partnerkaarten alleen als die erbij zijn", () => {
  assert.ok(!pastNu(CARDS.find((c) => c.cat === "K"), ctx({ tijd: 99999, energie: 3, budget: 3 }), 12));
  assert.equal(pickForMoment(CARDS, { cat: "V", ctx: ctx({ tijd: 99999, energie: 3, budget: 3, wie: ["partner"] }), hour: 12 }).relaxed, false);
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

import { dagenVan, dagNummer, lopendStatus, isoDag, telbaar } from "../logic.js";

test("dagenVan: leest meerdaagse kaarten uit de duur", () => {
  assert.equal(dagenVan({ duur: "5 min x 7" }), 7);
  assert.equal(dagenVan({ duur: "15 min x 14" }), 14);
  assert.equal(dagenVan({ duur: "5 dagen" }), 5);
  assert.equal(dagenVan({ duur: "1 week" }), 7);
  assert.equal(dagenVan({ duur: "30 min + week" }), 7);
  assert.equal(dagenVan({ duur: "weken" }), 28);
  assert.equal(dagenVan({ duur: "2 uur" }), 1);
  assert.equal(dagenVan({ duur: "1 uur", dagen: 3 }), 3);
  const meer = CARDS.filter((c) => dagenVan(c) > 1).map((c) => c.titel);
  for (const t of ["Drie goede dingen", "Ochtendlicht", "Tien minuten stil", "Koud einde", "Stappen", "Een nieuwe taal"]) assert.ok(meer.includes(t), t);
});

test("dagNummer: kalenderdagen, startdag = 1", () => {
  assert.equal(dagNummer("2027-01-01T23:50:00", new Date("2027-01-01T23:59:00")), 1);
  assert.equal(dagNummer("2027-01-01T23:50:00", new Date("2027-01-02T00:10:00")), 2);
  assert.equal(dagNummer("2027-01-01T08:00:00", new Date("2027-01-07T20:00:00")), 7);
});

test("lopendStatus: tussenstanden, vandaag ingevuld, afronden na N dagen", () => {
  const item = { start: "2027-01-01T08:00:00", dagen: 7, checkins: [
    { datum: "2027-01-01T21:00:00", gedaan: "ja" }, { datum: "2027-01-02T21:00:00", gedaan: "deels" }, { datum: "2027-01-03T21:00:00", gedaan: "nee" }] };
  const s3 = lopendStatus(item, new Date("2027-01-03T22:00:00"));
  assert.equal(s3.dag, 3); assert.ok(s3.vandaagIngevuld); assert.equal(s3.gedaanDagen, 1.5); assert.ok(!s3.afronden); assert.ok(s3.meerdaags);
  const s4 = lopendStatus(item, new Date("2027-01-04T09:00:00"));
  assert.ok(!s4.vandaagIngevuld);
  assert.ok(lopendStatus(item, new Date("2027-01-07T09:00:00")).afronden);
  assert.ok(lopendStatus(item, new Date("2027-01-09T09:00:00")).overtijd);
  assert.ok(lopendStatus({ start: "2027-01-01T08:00:00", dagen: 1 }, new Date("2027-01-01T10:00:00")).afronden);
});

test("isoDag en telbaar", () => {
  assert.equal(isoDag("2027-03-04T10:00:00"), "2027-03-04");
  const w = { 1: 0, 2: 1 };
  assert.deepEqual(telbaar([{ nr: 1 }, { nr: 2 }, { nr: 3 }], w).map((c) => c.nr), [2, 3]);
  assert.equal(telbaar([{ nr: 1 }], null).length, 1);
});
