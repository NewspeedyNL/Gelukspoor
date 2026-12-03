import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("beheer: profielcode is terug te halen uit het opgeslagen profiel", async () => {
  // heen-en-terug van naarCode/vanCode zelf staat in engine.test.js
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /naarCode\(prof\)/);
  assert.match(app, /kopieer-code/);
});
