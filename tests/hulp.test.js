import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { HULP, hulpTekst, hulpKnoppen } from "../kern/hulp.js";
import { TALEN } from "../kern/i18n.js";
const lees = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");

test("hulp: elke taal heeft eigen hulpnummers, bellen, chat en noodnummer", () => {
  for (const t of Object.keys(TALEN)) {
    const h = HULP[t]; assert.ok(h, t);
    assert.ok(h.bellen.length && h.chat.url && /112/.test(h.nood + h.tekst), t);
  }
});

test("hulp: Nederlands = 113 en 0800-0113; Engels = 113 met Engelse chat plus hulplijnen buiten NL", () => {
  assert.match(hulpTekst("nl"), /tel:113"/); assert.match(hulpTekst("nl"), /tel:08000113/); assert.match(hulpTekst("nl"), /lang="nl"/);
  const en = hulpTekst("en") + hulpKnoppen(undefined, "en");
  for (const x of ["tel:113\"", "113.nl/english", "tel:116123", "tel:988", "findahelpline.com", 'lang="en"']) assert.ok(en.includes(x), x);
  assert.doesNotMatch(hulpKnoppen(undefined, "en"), /Bel |gratis/);
  assert.doesNotMatch(hulpKnoppen(undefined, "nl"), /Call |free/);
});

test("hulp: hulptekst wordt niet door de vertaler aangeraakt (data-nv)", () => {
  assert.match(hulpTekst("en"), /^<span data-nv/); assert.match(hulpKnoppen(undefined, "en"), /^<span data-nv/);
});

test("hulp: nummers staan alleen in kern/hulp.js, nergens hard in de app", () => {
  const bestanden = readdirSync(new URL("../", import.meta.url)).filter((f) => /\.(js|html)$/.test(f) && f !== "cards.js");
  for (const f of [...bestanden, "taal/en.js"]) {
    const s = lees(f).replace(/<span data-hulp>[\s\S]*?<\/span><\/p>/g, ""); // statische NL-terugval, wordt door start.js vervangen
    assert.doesNotMatch(s, /tel:113|tel:0800|0800-0113|Bel 113|Call 113/, f);
  }
  for (const f of ["index.html", "privacy.html"]) assert.match(lees(f), /data-hulp/, f);
  assert.match(lees("taal/start.js"), /vulHulp\(\)/);
});
