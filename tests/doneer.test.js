import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { toonDoneer, doneerHtml, DREMPEL, DONEER_URL } from "../kern/doneer.js";
import { KERN_EN } from "../kern/taal-en.js";
const lees = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const URL_ = "https://ko-fi.com/voorbeeld";

test("doneer: verborgen zonder URL of onder drempel", () => {
  assert.equal(doneerHtml(99, ""), "");
  assert.equal(doneerHtml(DREMPEL - 1, URL_), "");
  assert.equal(toonDoneer(DREMPEL, URL_), true);
});

test("doneer: alleen https en geen HTML-injectie", () => {
  assert.equal(toonDoneer(10, "http://x.nl"), false);
  assert.equal(toonDoneer(10, "javascript:alert(1)"), false);
  assert.equal(toonDoneer(10, 'https://x.nl/"><script>'), false);
  const h = doneerHtml(10, URL_);
  assert.match(h, /target="_blank" rel="noopener"/);
  assert.match(h, /ko-fi\.com\/voorbeeld/);
});

test("doneer: ingestelde URL is leeg of geldig https", () => {
  assert.ok(DONEER_URL === "" || toonDoneer(DREMPEL, DONEER_URL));
});

test("doneer: Engelse vertaling, service worker en Meer-scherm", () => {
  for (const k of ["☕ Heb je iets aan deze app?", "Trakteer op een koffie", "Helemaal vrijwillig, de app blijft gratis."]) assert.ok(KERN_EN[k], k);
  assert.match(lees("sw.js"), /"kern\/doneer\.js"/);
  assert.match(lees("app.js"), /doneerHtml\(\(await DB\.all\("logs"\)\)\.length\)/);
});

test("doneer.html: https-betaallink met geldige einddatum en noindex", () => {
  const h = lees("doneer.html");
  assert.match(h, /data-tot="\d{4}-\d{2}-\d{2}" href="https:\/\/[^"]+"/);
  assert.ok(!Number.isNaN(Date.parse(h.match(/data-tot="([^"]+)"/)[1])));
  assert.match(h, /name="robots" content="noindex"/);
});
