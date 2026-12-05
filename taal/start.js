// Start de taal (alleen als iemand niet-Nederlands koos) en toon de taalkeuze in #taal als die er is.
import { startTeller } from "../kern/teller.js";
startTeller();
import { startI18n, taalKeuzeHtml, koppelTaalKeuze } from "../kern/i18n.js";
import { vulHulp } from "../kern/hulp.js";
vulHulp();
const plek = document.getElementById("taal");
if (plek) { plek.innerHTML = taalKeuzeHtml(); koppelTaalKeuze(plek); }
startI18n(async (t) => (await import(`./${t}.js`)).woordenboek());
