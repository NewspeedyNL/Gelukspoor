import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { tiltVan, vonkjes, maakKaart, KERN_VERSIE } from "../kern/kaart.js";
const lees = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");

test("kern: tilt is 0 in het midden en begrensd aan de randen", () => {
  assert.deepEqual(tiltVan(0.5, 0.5), { rx: 0, ry: 0, gx: 50, gy: 50 });
  assert.deepEqual(tiltVan(5, -5), tiltVan(1, 0));
  const t = tiltVan(1, 0); assert.equal(t.rx, 12); assert.equal(t.ry, 14);
});

test("kern: vonkjes verdeeld rondom", () => {
  const v = vonkjes(12, 100); assert.equal(v.length, 12);
  assert.ok(v.some((x) => x.dx > 0) && v.some((x) => x.dx < 0) && v.some((x) => x.dy > 0) && v.some((x) => x.dy < 0));
});

test("kern: maakKaart zonder element doet niets", () => { assert.equal(maakKaart(null), null); assert.ok(KERN_VERSIE >= 1); });

test("kern: app laadt kaart.css, gebruikt maakKaart en sw cachet de kern", () => {
  assert.match(lees("app.html"), /href="kern\/kaart\.css"/);
  const app = lees("app.js");
  assert.match(app, /from "\.\/kern\/kaart\.js"/);
  assert.doesNotMatch(app, /\$\("#flip"\)\.classList\.add\("open"\)|flip\.onclick/);
  assert.match(app, /data-icoon=/);
  const files = JSON.parse(lees("sw.js").match(/const FILES = (\[[^\]]*\])/)[1]);
  for (const f of ["kern/kaart.css", "kern/kaart.js"]) { assert.ok(files.includes(f), f); assert.ok(existsSync(new URL("../" + f, import.meta.url)), f); }
});

test("licenties aanwezig", () => {
  assert.match(lees("LICENSE"), /MIT License/);
  assert.match(lees("LICENSE-INHOUD.md"), /CC BY-NC-SA 4\.0/);
});

test("professionals-pagina bestaat en is gelinkt", () => {
  const p = lees("professionals.html");
  for (const w of ["CC BY-NC-SA", "info@gelukspoor.nl", "113", "privacy.html"]) assert.ok(p.includes(w), w);
  assert.match(lees("index.html"), /href="professionals\.html"/);
});
