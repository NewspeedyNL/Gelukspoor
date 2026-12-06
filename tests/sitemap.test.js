import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const lees = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const host = lees("CNAME").trim();
const locs = [...lees("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

test("sitemap: geldige URL's op eigen host, bestaand en indexeerbaar", () => {
  assert.ok(locs.length > 0);
  for (const loc of locs) {
    const u = new URL(loc);
    assert.equal(u.protocol, "https:");
    assert.equal(u.host, host, loc);
    const f = u.pathname === "/" ? "index.html" : u.pathname.slice(1);
    assert.ok(existsSync(new URL("../" + f, import.meta.url)), `ontbreekt: ${f}`);
    assert.doesNotMatch(lees(f), /name="robots"[^>]*noindex/, `noindex in sitemap: ${f}`);
  }
});

test("robots.txt verwijst naar sitemap op eigen host", () => {
  assert.match(lees("robots.txt"), new RegExp(`^Sitemap: https://${host.replace(/\./g, "\\.")}/sitemap\\.xml$`, "m"));
});
