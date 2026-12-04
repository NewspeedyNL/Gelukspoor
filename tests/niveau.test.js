import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CARDS } from "../cards.js";
import { niveauVan, bouwDeck, standaardPlafond } from "../engine.js";
import { nieuwComfort } from "../kern/comfort.js";
const lees = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");

test("niveau: elke kaart 1-3, genoeg rustige kaarten, S en G nooit niveau 1, eigen kaart 1", () => {
  const n = { 1: 0, 2: 0, 3: 0 };
  for (const c of CARDS) n[niveauVan(c)]++;
  assert.equal(n[1] + n[2] + n[3], CARDS.length);
  assert.ok(n[1] >= 150 && n[3] >= 5, JSON.stringify(n));
  assert.ok(CARDS.filter((c) => ["S", "G"].includes(c.cat)).every((c) => niveauVan(c) > 1));
  assert.equal(niveauVan({ nr: 1001, cat: "E", titel: "x", opdracht: "y" }), 1);
  assert.equal(niveauVan({ ...CARDS[0], niveau: 3 }), 3);
});

test("deck: eerste week alleen niveau 1; daarna tot het plafond", () => {
  const nu = new Date("2026-12-01T12:00:00Z");
  const c = nieuwComfort(nu);
  const week1 = bouwDeck(CARDS, null, {}, [], null, c, nu);
  assert.equal(week1.maxNiveau, 1);
  assert.ok(CARDS.filter((k) => niveauVan(k) > 1).every((k) => week1.weights[k.nr] === 0));
  const later = bouwDeck(CARDS, null, {}, [], null, { ...c, plafond: 3 }, new Date(+nu + 8 * 864e5));
  assert.equal(later.maxNiveau, 3);
  assert.ok(CARDS.filter((k) => niveauVan(k) === 3).some((k) => later.weights[k.nr] > 0));
  assert.equal(bouwDeck(CARDS, null).maxNiveau, 3);
});

test("standaardplafond volgt de vragenlijst", () => {
  assert.equal(standaardPlafond(null), 2);
  assert.equal(standaardPlafond({ voorkeuren: { uitdaging: 1 } }), 1);
  assert.equal(standaardPlafond({ voorkeuren: { uitdaging: 5 } }), 3);
});

test("app: grens-check, check na 3 kaarten, uitdaging en back-up van comfort", () => {
  const app = lees("app.js");
  for (const re of [/screenGrens/, /checkNodig\(/, /uitdagingMogelijk\(/, /verwerkUitdaging\(/, /comfort: await kvGet\("comfort"/, /"comfort"\]\) if/, /id="next">Andere kaart/]) assert.match(app, re);
  assert.ok(lees("sw.js").includes('"kern/comfort.js"'));
});
