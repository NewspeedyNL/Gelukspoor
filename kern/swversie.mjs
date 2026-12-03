// kern/swversie.mjs — cache-versie van sw.js = hash van alle gecachete bestanden.
// Bijwerken: npm run versie. De test faalt als je het vergeet.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

export function nieuweSw(root = new URL("../", import.meta.url)) {
  const lees = (f) => readFileSync(new URL(f, root));
  const sw = lees("sw.js").toString();
  const files = JSON.parse(sw.match(/const FILES = (\[[^\]]*\])/)[1]).filter((f) => f !== "./");
  const h = createHash("sha256");
  for (const f of files) h.update(f + "\0").update(lees(f));
  const naam = sw.match(/const CACHE = "([a-z]+)-/)[1];
  return { oud: sw, nieuw: sw.replace(/const CACHE = "[^"]*"/, `const CACHE = "${naam}-${h.digest("hex").slice(0, 10)}"`) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { oud, nieuw } = nieuweSw();
  if (oud !== nieuw) { writeFileSync(new URL("../sw.js", import.meta.url), nieuw); console.log("sw.js bijgewerkt:", nieuw.match(/const CACHE = "[^"]*"/)[0]); }
  else console.log("sw.js is actueel");
}
