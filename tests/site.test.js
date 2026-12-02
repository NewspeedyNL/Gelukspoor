import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { CARDS, CATS } from "../cards.js";
import { naarCode, vanCode, PREFIX } from "../vragenlijst.js";

const lees = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");

test("kaarten zijn algemeen: geen persoonlijke verwijzingen", () => {
  const tekst = JSON.stringify({ CARDS, CATS }).toLowerCase();
  for (const w of ["vriendin", "huis van je ouders", "de kids", "esp32", "in januari"]) assert.ok(!tekst.includes(w), w);
  assert.equal(CATS.find((c) => c.id === "V").naam, "Met je partner");
});

test("profielcode: Gelukspoor-prefix en round-trip", () => {
  assert.equal(PREFIX, "GS-PROFIEL-1:");
  const p = { app: "gelukspoor", type: "profiel", versie: 1, naam: "é✦" };
  assert.deepEqual(vanCode(naarCode(p)), p);
  assert.throws(() => vanCode("LP-PROFIEL-1:" + naarCode(p).slice(PREFIX.length)));
});

test("service worker cachet alleen bestanden die bestaan, en alle app-modules", () => {
  const sw = lees("sw.js");
  const files = JSON.parse(sw.match(/const FILES = (\[[^\]]*\])/)[1]);
  for (const f of files) if (f !== "./") assert.ok(existsSync(new URL("../" + f, import.meta.url)), f);
  for (const m of ["app.js", "store.js", "engine.js", "logic.js", "cards.js", "vragenlijst.js", "app.html", "vragenlijst.html"]) assert.ok(files.includes(m), m);
  assert.match(sw, /const CACHE = "gelukspoor-v\d+"/);
});

test("manifest: start_url bestaat en naam is Gelukspoor", () => {
  const m = JSON.parse(lees("manifest.webmanifest"));
  assert.equal(m.name, "Gelukspoor");
  assert.ok(existsSync(new URL("../" + m.start_url, import.meta.url)), m.start_url);
  for (const i of m.icons) assert.ok(existsSync(new URL("../" + i.src, import.meta.url)), i.src);
});

test("domein en pagina's aanwezig, geen oude naam meer", () => {
  // Tijdens ontwikkeling draait de site op GitHub Pages zonder eigen domein.
  if (existsSync(new URL("../CNAME", import.meta.url))) assert.equal(lees("CNAME").trim(), "gelukspoor.nl");
  for (const f of ["index.html", "app.html", "vragenlijst.html", "privacy.html", "app.js", "vragenlijst.js", "engine.js", "logic.js", "sw.js"]) {
    assert.ok(!/lichtpuntjes/i.test(lees(f)), f);
  }
});

test("app: treinwoorden in de rit, maar niet in de 113-melding", () => {
  const app = lees("app.js");
  for (const w of ["Inchecken", "Uitchecken", "zijspoor", "Tussenstop"]) assert.match(app, new RegExp(w));
  const crisis = app.split("\n").filter((r) => /113/.test(r)).join("\n");
  assert.doesNotMatch(crisis, /spoor|station|inchecken|uitchecken|trein|rit\b|conducteur|wissel/i);
});
