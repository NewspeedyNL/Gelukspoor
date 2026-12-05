import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { magTellen, padVoor, tel, startTeller } from "../kern/teller.js";

const lees = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");

test("teller: alleen op gelukspoor.nl en niet bij Do Not Track", () => {
  for (const h of ["gelukspoor.nl", "www.gelukspoor.nl", "vonk.gelukspoor.nl", "slaap.gelukspoor.nl"]) assert.ok(magTellen(h, null), h);
  for (const h of ["localhost", "newspeedynl.github.io", "gelukspoor.nl.evil.com", "nepgelukspoor.nl", ""]) assert.ok(!magTellen(h, null), h);
  assert.ok(!magTellen("www.gelukspoor.nl", "1"));
});

test("teller: pad bevat app-host en markeert geïnstalleerde app", () => {
  assert.equal(padVoor("vonk.gelukspoor.nl", "/app.html", false), "vonk.gelukspoor.nl/app.html");
  assert.equal(padVoor("www.gelukspoor.nl", "", true), "www.gelukspoor.nl/ (app)");
});

test("teller: doet niets buiten de browser", () => { tel("x"); startTeller(); });

test("teller: elke pagina start de teller en sw cachet hem", () => {
  assert.match(lees("taal/start.js"), /startTeller\(\)/);
  assert.ok(JSON.parse(lees("sw.js").match(/const FILES = (\[[^\]]*\])/)[1]).includes("kern/teller.js"));
});
