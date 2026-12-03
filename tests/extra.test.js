import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const lees = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");

test("beheer: profielcode is terug te halen uit het opgeslagen profiel", async () => {
  // heen-en-terug van naarCode/vanCode zelf staat in engine.test.js
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /naarCode\(prof\)/);
  assert.match(app, /kopieer-code/);
});

test("uitleg: secties met titel en tekst, en de app toont hem", async () => {
  const { UITLEG } = await import("../uitleg.js");
  assert.ok(UITLEG.length >= 6);
  for (const s of UITLEG) assert.ok(s.titel && s.html.length > 60, s.titel);
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /screenUitleg/);
  assert.match(app, /uitlegGezien/);
});

test("backupNodig: pas vanaf 5 regels, en na 30 dagen opnieuw", async () => {
  const { backupNodig } = await import("../logic.js");
  const nu = Date.parse("2026-12-03T12:00:00Z");
  assert.equal(backupNodig(4, null, nu), false);
  assert.equal(backupNodig(5, null, nu), true);
  assert.equal(backupNodig(9, "2026-11-20T12:00:00Z", nu), false);
  assert.equal(backupNodig(9, "2026-10-01T12:00:00Z", nu), true);
});

test("logo en iconen bestaan en staan in de pagina's", () => {
  for (const f of ["icons/logo.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"]) assert.ok(existsSync(new URL("../" + f, import.meta.url)), f);
  for (const f of ["index.html", "app.html"]) assert.match(readFileSync(new URL("../" + f, import.meta.url), "utf8"), /apple-touch-icon\.png/);
  assert.match(readFileSync(new URL("../sw.js", import.meta.url), "utf8"), /"uitleg\.js"/);
});
