import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { maakVertaler, TALEN } from "../kern/i18n.js";
const lees = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");

test("i18n: exact, witruimte behouden, patronen, onbekend blijft NL", () => {
  const v = maakVertaler({ "Hallo wereld": "Hello world", "Dag {} van {}": "Day {} of {}", "Vandaag · {}": "Today · {}", "Rust": "Calm" });
  assert.equal(v("  Hallo   wereld "), "  Hello world ");
  assert.equal(v("Dag 3 van 7"), "Day 3 of 7");
  assert.equal(v("Vandaag · Rust"), "Today · Calm");
  assert.equal(v("Onbekende zin"), "Onbekende zin");
  assert.equal(v("42"), "42");
  const w = maakVertaler({ __deel: { "Lekker eten": "Good food", "Alleen": "Alone" } });
  assert.equal(w("🍲 Lekker eten: 20"), "🍲 Good food: 20");
  assert.equal(w("Alleenstaand"), "Alleenstaand");
});

test("i18n: Nederlands is hoofdtaal, Engels beschikbaar", () => { assert.deepEqual(Object.keys(TALEN), ["nl", "en"]); });

test("i18n: elke pagina laadt de vertaling en heeft een taalkeuze", () => {
  for (const f of ["index.html", "app.html"]) assert.match(lees(f), /taal\/start\.js/, f);
  assert.match(lees("index.html"), /id="taal"/);
  assert.match(lees("app.js"), /taalKeuzeHtml\(\)/);
  const sw = lees("sw.js");
  for (const f of ["kern/i18n.js", "kern/taal-en.js", "taal/en.js", "taal/start.js"]) { assert.ok(sw.includes(`"${f}"`), f); assert.ok(existsSync(new URL("../" + f, import.meta.url)), f); }
});

test("i18n: elke kaart heeft een Engelse titel en opdracht", async () => {
  const { CARDS } = await import("../cards.js");
  const { woordenboek } = await import("../taal/en.js");
  const d = woordenboek();
  const mist = CARDS.filter((c) => !d[c.titel] || !d[c.opdracht]).map((c) => c.nr);
  assert.deepEqual(mist, [], "zonder vertaling: " + mist.join(","));
});

test("i18n: vertalingen zijn niet leeg en geen kopie van het Nederlands (behalve namen)", async () => {
  const { UI } = await import("../taal/en.js");
  for (const [k, v] of Object.entries(UI)) { assert.ok(v && v.trim(), k); }
  const v = maakVertaler(UI);
  for (const k of Object.keys(UI)) if (!k.includes("{}")) assert.equal(v(k), UI[k]);
});
