import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { nieuweSw } from "../kern/swversie.mjs";
import { esc, backupNodig, lokaalHtml } from "../kern/util.js";
const lees = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");

test("sw.js: cache-versie hoort bij de inhoud (anders: npm run versie)", () => {
  const { oud, nieuw } = nieuweSw();
  assert.equal(oud, nieuw, "Draai: npm run versie");
});

test("kern/util: esc en backupNodig", () => {
  assert.equal(esc('<a href="x">&'), "&lt;a href=&quot;x&quot;&gt;&amp;");
  const nu = Date.parse("2026-12-01");
  assert.equal(backupNodig(4, null, nu), false);
  assert.equal(backupNodig(5, null, nu), true);
  assert.equal(backupNodig(5, "2026-11-20", nu), false);
  assert.equal(backupNodig(5, "2026-10-01", nu), true);
});

test("lokaal-melding: in landingspagina en app", () => {
  assert.match(lokaalHtml({ app: "X" }), /apparaat waarmee je daarna blijft werken/);
  assert.match(lees("index.html"), /Alles blijft op dit apparaat/);
  assert.match(lees("app.js"), /lokaalHtml\(/);
});

test("basisstijl gedeeld: app.html laadt kern/basis.css", () => {
  assert.match(lees("app.html"), /href="kern\/basis\.css"/);
  const sw = lees("sw.js");
  for (const f of ["kern/basis.css", "kern/store.js", "kern/util.js"]) assert.ok(sw.includes(`"${f}"`), f);
});
