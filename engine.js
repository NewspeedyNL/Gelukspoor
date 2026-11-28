// Engine: profiel -> deck, leren van feedback, evolutie via Claude. Pure functies, getest met node --test.
import { CATS } from "./cards.js";

export const CAT_IDS = [...CATS.map((c) => c.id), "E"];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------- tags ----------
const KW = {
  motor: /motor/, auto: /\bauto|kart|racetaxi|circuit|slipcursus|simrac|offroad|quad/, techniek: /esp32|solder|techniek|elektron|repar|repair|lassen|arduino|metaal/,
  domotica: /home assistant|esp32|programm/, klussen: /\bhout|klus|bouw|opknap|gereedschap|maak .* in het huis/, koken: /kook|recept|burger|dessert|bbq|pannenkoek|keuken|gerecht/,
  muziek: /muziek|playlist|concert|karaoke|nummer/, muziek_maken: /gitaar|ukelele|akkoord/, film: /\bfilm/, gamen: /\bgame|simrac/, lezen: /\blees|boek\b/,
  natuur: /\bbos|wandel|natuur|zonsopkomst|sterren|daglicht/, fietsen: /fiets|mountainbike/, water: /zwem|wakeboard|waterski/, sport: /sport|boulder|kickbox|training|proefles|zwem|stappen/,
  foto: /foto|filmpje/, reizen: /reis|nacht|hotel|slaapplek|nooit was/, uitgaan: /pubquiz|karaoke|concert|comedy|kroeg/, creatief: /teken|schilder|pottenbak|workshop|creatief|collage/,
  dieren: /dier|hond|kinderboerderij/,
};
const AVOID = {
  hoogte: /klim|boulder|skydiv|hoogte/, water: /zwem|wakeboard|waterski/, groep: /pubquiz|groepsapp|club|meetup|event|concert|groepsles/,
  optreden: /karaoke|zing|open mic/, dansen: /dans/, alcohol: /pubquiz|kroeg|cocktail|borrel/, autorit: /150 km|droomrit|muntje|dobbelrit|rijd een|offroad/,
  alleen_op_pad: /^(?!)/,
};
const SOCIAL_CATS = new Set(["K", "V", "F", "N"]);

export function deriveTags(card) {
  const txt = `${card.titel} ${card.opdracht} ${card.nodig || ""}`.toLowerCase();
  const t = new Set([`cat:${card.cat}`, `zin:${card.zin || "r"}`, `en:${card.energie || 2}`, `bud:${card.budgetNiv ?? 0}`]);
  const m = card.min ?? 30;
  t.add(m <= 30 ? "size:klein" : m <= 120 ? "size:mid" : "size:groot");
  if (SOCIAL_CATS.has(card.cat) || card.zin === "s") t.add("sociaal");
  if (["G", "S"].includes(card.cat) || card.zin === "v") t.add("nieuw");
  if (t.has("sociaal")) t.add("need:verbondenheid");
  if (card.cat === "M" || card.zin === "m") t.add("need:competentie");
  if (["A", "G", "T"].includes(card.cat)) t.add("need:autonomie");
  for (const [k, re] of Object.entries(KW)) if (re.test(txt)) t.add(`int:${k}`);
  for (const [k, re] of Object.entries(AVOID)) if (re.test(txt)) t.add(`avoid:${k}`);
  if (/rijbewijs a/.test(txt)) t.add("vereist:rijbewijs_a");
  for (const x of card.tags || []) t.add(x.includes(":") ? x : `int:${x}`);
  return t;
}

// ---------- profiel -> gewicht ----------
const DOEL_TAGS = {
  plezier: ["zin:v", "zin:a", "cat:G"], verbinding: ["sociaal"], rust: ["cat:A", "zin:r"], avontuur: ["cat:S", "cat:G"], bereiken: ["cat:M", "need:competentie"],
  gezond: ["cat:B", "zin:a"], vader: ["cat:K"], relatie: ["cat:V"], mezelf: ["cat:A", "cat:T"],
};

/** Opbouwmodus: aan volgens profiel, uit zodra de laatste WHO-5 check >= 52 is. */
export function opbouwActief(profile, metingen = []) {
  if (!profile) return false;
  const last = [...metingen].sort((a, b) => a.datum.localeCompare(b.datum)).pop();
  if (last && last.datum > profile.datum) return last.who5 < 52;
  return !!profile.vlaggen?.opbouw;
}

export function gewicht(card, profile, learned = {}, opbouw = false) {
  const tags = deriveTags(card);
  if ((learned.retired || []).includes(card.nr)) return 0;
  let w = 1;
  const mul = (cond, f) => { if (cond) w *= f; };
  if (profile) {
    const s = profile.situatie || {}, v = profile.voorkeuren || {}, sc = profile.scores || {};
    if (card.cat === "K") w *= s.kids === "nee" ? 0 : s.kids === "elders" ? 0.5 : 1;
    if (card.cat === "V") {
      const pk = s.partnerkaarten;
      w *= ["uit", "nee"].includes(s.relatie) || pk === "nee" ? 0 : pk === "klein" ? (card.min <= 60 ? 1 : 0.3) : 1;
    }
    mul(tags.has("vereist:rijbewijs_a") && !(v.vervoer || []).includes("rijbewijs_a"), 0);
    for (const n of v.nooit || []) mul(tags.has(`avoid:${n}`), 0);
    mul(profile.vlaggen?.alcohol && tags.has("avoid:alcohol"), 0.2);
    mul(s.beperking === "hart" && tags.has("en:3"), 0.3);
    mul(s.beperking === "rug" && tags.has("en:3"), 0.6);
    mul(s.beweging === 0 && tags.has("zin:a") && tags.has("en:3"), 0.6);
    // basisbehoeften: tekort -> meer van die soort
    for (const [need, val] of Object.entries(sc.behoeften || {})) mul(tags.has(`need:${need}`), 1 + clamp((3.5 - val) / 2.5, 0, 1));
    // eenzaamheid en drempel
    const een = sc.eenzaamheid?.tot ?? 0, spannend = v.contact_spannend ?? 1;
    mul(een >= 2 && card.cat === "F", 1.3);
    mul(een >= 2 && card.cat === "N", spannend >= 3 ? 0.8 : 1.2);
    mul(spannend >= 3 && tags.has("sociaal") && tags.has("size:klein"), 1.2);
    mul(spannend >= 3 && tags.has("sociaal") && tags.has("size:groot"), 0.7);
    // persoonlijkheid (TIPI 1-7)
    const t = sc.tipi || {};
    mul(t.E < 3.5 && card.cat === "N", 0.8); mul(t.E < 3.5 && tags.has("int:uitgaan"), 0.7); mul(t.E > 5 && tags.has("sociaal"), 1.2);
    mul(t.O > 5 && tags.has("nieuw"), 1.3); mul(t.O < 3.5 && tags.has("nieuw"), 0.8);
    mul(t.ES < 3.5 && tags.has("zin:v") && (v.uitdaging ?? 3) < 4, 0.8);
    mul(tags.has("nieuw"), 0.7 + 0.15 * (v.uitdaging ?? 3));
    mul(v.laden <= 2 && tags.has("sociaal"), 0.85); mul(v.laden <= 2 && card.cat === "A", 1.2); mul(v.laden >= 4 && tags.has("sociaal"), 1.2);
    // interesses
    const ints = v.interesses || [], top = ints.slice(0, 3);
    const hit = [...tags].filter((x) => x.startsWith("int:")).map((x) => x.slice(4));
    if (hit.some((h) => top.includes(h))) w *= 1.8; else if (hit.some((h) => ints.includes(h))) w *= 1.4;
    // doelen
    for (const d of profile.doelen || []) mul((DOEL_TAGS[d] || []).some((x) => tags.has(x)), 1.4);
    // budget en tijd
    mul(v.budget === 0 && tags.has("bud:3"), 0.2); mul(v.budget === 0 && tags.has("bud:2"), 0.6); mul(v.budget === 1 && tags.has("bud:3"), 0.5);
    mul(v.tijd === 1 && tags.has("size:groot"), 0.5);
  }
  if (opbouw) { mul(tags.has("en:3"), 0.4); mul(tags.has("size:groot"), 0.5); mul(tags.has("size:klein"), 1.4); }
  for (const tg of tags) if (learned.tag?.[tg]) w *= learned.tag[tg];
  if (learned.card?.[card.nr]) w *= learned.card[card.nr];
  return clamp(Math.round(w * 1000) / 1000, 0, 10);
}

export const ACTIEF_DREMPEL = 0.35;

export function bouwDeck(cards, profile, learned = {}, metingen = []) {
  const opbouw = opbouwActief(profile, metingen);
  const items = cards.map((c) => ({ card: c, w: gewicht(c, profile, learned, opbouw) })).sort((a, b) => b.w - a.w);
  const actief = items.filter((x) => x.w >= ACTIEF_DREMPEL);
  const perCat = {};
  for (const x of actief) perCat[x.card.cat] = (perCat[x.card.cat] || 0) + 1;
  return { items, weights: Object.fromEntries(items.map((x) => [x.card.nr, x.w])), actief: actief.length, perCat, opbouw };
}

// ---------- leren van feedback ----------
export const REDENEN = [
  ["deed_goed", "Deed me echt goed"], ["nog_eens", "Wil ik vaker"], ["te_lang", "Te lang"], ["te_duur", "Te duur"], ["te_sociaal", "Te veel mensen"],
  ["te_zwaar", "Te zwaar nu"], ["te_spannend", "Te spannend"], ["saai", "Saai"], ["niet_mijn_ding", "Niets voor mij"],
];
export const SIM_DREMPEL = 0.4;
const SIM_KEYS = (tags) => [...tags].filter((t) => /^(cat|zin|int|size):|^sociaal$|^nieuw$/.test(t));
export function gelijkenis(a, b) {
  const A = new Set(SIM_KEYS(deriveTags(a))), B = new Set(SIM_KEYS(deriveTags(b)));
  const inter = [...A].filter((x) => B.has(x)).length;
  return inter / (A.size + B.size - inter || 1);
}

/**
 * Verwerk feedback. fb = { voor, na, oordeel: "top"|"oke"|"niets", redenen: [], tekst }
 * Geeft { learned, wijzigingen } terug; learned wordt niet gemuteerd.
 */
export function verwerkFeedback(learned, card, fb, allCards) {
  const L = { tag: { ...(learned.tag || {}) }, card: { ...(learned.card || {}) }, retired: [...(learned.retired || [])], historie: [...(learned.historie || [])] };
  const tags = deriveTags(card), red = new Set(fb.redenen || []);
  const tagMul = (t, f) => { L.tag[t] = clamp(Math.round((L.tag[t] ?? 1) * f * 1000) / 1000, 0.3, 3); };
  const cardMul = (nr, f) => { L.card[nr] = clamp(Math.round((L.card[nr] ?? 1) * f * 1000) / 1000, 0.15, 3); };
  const delta = fb.na != null && fb.voor != null ? fb.na - fb.voor : 0;
  const u = clamp(delta / 4, -0.75, 0.75) + (fb.oordeel === "top" ? 0.4 : fb.oordeel === "niets" ? -0.6 : 0);
  for (const t of tags) if (!/^(plek|avoid|vereist):/.test(t)) tagMul(t, Math.exp(0.15 * u));
  cardMul(card.nr, Math.exp(0.5 * u));
  const has = (t) => tags.has(t);
  if (red.has("te_lang")) { if (has("size:groot")) tagMul("size:groot", 0.75); if (has("size:mid")) tagMul("size:mid", 0.9); }
  if (red.has("te_duur")) { tagMul("bud:3", 0.6); if (has("bud:2")) tagMul("bud:2", 0.8); }
  if (red.has("te_sociaal")) tagMul("sociaal", 0.8);
  if (red.has("te_zwaar")) { tagMul("en:3", 0.75); if (has("en:2")) tagMul("en:2", 0.9); }
  if (red.has("te_spannend")) { tagMul("nieuw", 0.8); tagMul("zin:v", 0.85); }
  if (red.has("saai")) { tagMul("nieuw", 1.15); tagMul(`cat:${card.cat}`, 0.9); }
  if (red.has("nog_eens")) cardMul(card.nr, 1.5);
  const wijzigingen = [];
  let simFactor = null;
  if (red.has("niet_mijn_ding")) {
    if (!L.retired.includes(card.nr)) L.retired.push(card.nr);
    tagMul(`cat:${card.cat}`, 0.9);
    for (const t of tags) if (t.startsWith("int:")) tagMul(t, 0.8);
    simFactor = 0.6;
  } else if (red.has("deed_goed") || fb.oordeel === "top") simFactor = 1.25;
  else if (fb.oordeel === "niets") simFactor = 0.8;
  if (simFactor) {
    for (const c of allCards) {
      if (c.nr === card.nr || L.retired.includes(c.nr)) continue;
      const g = gelijkenis(card, c);
      if (g >= SIM_DREMPEL) {
        const van = L.card[c.nr] ?? 1; cardMul(c.nr, simFactor);
        wijzigingen.push({ nr: c.nr, titel: c.titel, van, naar: L.card[c.nr], gelijkenis: Math.round(g * 100) / 100 });
      }
    }
  }
  L.historie.push({ datum: new Date().toISOString(), nr: card.nr, oordeel: fb.oordeel || null, redenen: [...red], tekst: fb.tekst || "", delta, aangepast: wijzigingen.length });
  if (L.historie.length > 300) L.historie = L.historie.slice(-300);
  return { learned: L, wijzigingen };
}

// ---------- evolutie via Claude ----------
export function evolutiePakket({ profile, logs = [], learned = {}, cards = [], deck, metingen = [], aantal = 20 }) {
  const byNr = Object.fromEntries(cards.map((c) => [c.nr, c]));
  const perCat = {};
  for (const l of logs) if (l.voor != null && l.na != null) (perCat[l.cat] ??= []).push(l.na - l.voor);
  const catLines = Object.entries(perCat).map(([c, d]) => `- ${c}: ${d.length}x, gemiddeld ${(d.reduce((a, b) => a + b, 0) / d.length).toFixed(1)}`).join("\n") || "- nog geen";
  const sorted = [...logs].filter((l) => l.na != null).sort((a, b) => (b.na - b.voor) - (a.na - a.voor));
  const fmt = (l) => `- #${l.nr} ${l.titel} (${l.cat}): ${l.voor}→${l.na}${l.oordeel ? ", " + l.oordeel : ""}${l.redenen?.length ? ", redenen: " + l.redenen.join("/") : ""}${l.notitie ? ` — "${String(l.notitie).slice(0, 160)}"` : ""}`;
  const tagPref = Object.entries(learned.tag || {}).sort((a, b) => b[1] - a[1]);
  const s = profile?.samenvatting || {};
  const lowCards = (deck?.items || []).filter((x) => x.w > 0 && x.w < ACTIEF_DREMPEL).slice(0, 15).map((x) => `#${x.card.nr} ${x.card.titel}`);
  return `### LICHTPUNTJES EVOLUTIE-PAKKET ###
Je helpt mij (Nederlandstalige man) met mijn persoonlijke geluksapp "Lichtpuntjes". Ontwerp nieuwe opdrachtkaarten op basis van mijn profiel en ervaringen hieronder. Gebruik bewezen principes (gedragsactivatie: plezier + iets onder de knie krijgen; verbinding; nieuwe ervaringen; savoring; dankbaarheid; vriendelijkheid; bewegen; natuur).

PROFIEL (${profile?.datum?.slice(0, 10) || "onbekend"})
- Situatie: ${s.situatie || "-"}
- Gevoel: ${s.gevoel || "-"}
- Behoefte: ${s.behoefte || "-"}
- Doelen: ${s.doel || "-"}
- Stijl: ${s.stijl || "-"}
- Interesses: ${(profile?.voorkeuren?.interesses || []).join(", ") || "-"}
- Liever niet: ${(profile?.voorkeuren?.nooit || []).join(", ") || "-"}
- Budget per maand niveau ${profile?.voorkeuren?.budget ?? "?"} (0=<€25 … 3=>€150), tijd per week niveau ${profile?.voorkeuren?.tijd ?? "?"} (1=<2u … 4=>10u)
- Opbouwmodus (klein en haalbaar): ${deck?.opbouw ? "AAN" : "uit"}
- Open: laatst echt goed: "${profile?.open?.laatst_goed || "-"}" / goede dag over 3 maanden: "${profile?.open?.goede_dag || "-"}"
- WHO-5 verloop: ${metingen.map((m) => `${m.datum.slice(0, 10)}=${m.who5}`).join(", ") || "alleen profielmeting"}

ERVARINGEN (verschil na − voor per categorie)
${catLines}
Beste kaarten:
${sorted.slice(0, 8).map(fmt).join("\n") || "- nog geen"}
Minst goede kaarten:
${sorted.slice(-8).reverse().map(fmt).join("\n") || "- nog geen"}
Afgewezen ("niets voor mij"): ${(learned.retired || []).map((n) => `#${n} ${byNr[n]?.titel || ""}`).join("; ") || "geen"}
Geleerde voorkeuren (hoog = meer): ${tagPref.slice(0, 8).map(([t, v]) => `${t} ${v}`).join(", ") || "-"}
Geleerde afkeren (laag = minder): ${tagPref.slice(-8).map(([t, v]) => `${t} ${v}`).join(", ") || "-"}
Kaarten op de reservebank: ${lowCards.join("; ") || "-"}

OPDRACHT
Maak ${aantal} nieuwe kaarten die beter bij mij passen dan de afgewezen en zwakke kaarten. Concreet, haalbaar, veilig, in het Nederlands, aanspreekvorm "je". Varieer duur en categorie. ${deck?.opbouw ? "Minstens de helft klein (max 30 min, energie 1)." : ""} Geen kaarten met alcohol als middelpunt. Houd rekening met "liever niet". Je mag zwakke kaarten laten uitzetten via "uitzetten".
Categorieën: ${CATS.map((c) => `${c.id}=${c.naam}`).join(", ")}, E=eigen.
Velden: cat, titel (max 5 woorden), opdracht (max 300 tekens), duur (tekst), budget ("gratis"/"tot €25"/"tot €75"/"€75+"), nodig, min (getal, minuten), plek (i=binnen, o=buiten, x=beide), energie (1-3), zin (r=rust, a=bewegen, s=mensen, m=maken, v=spanning), budgetNiv (0-3), moment (""/"o"=ochtend/"a"=middag-avond), dagen (alleen bij meerdaagse opdrachten, bijv. 7), tags (bijv. ["motor","natuur"]).

ANTWOORDFORMAAT: precies één codeblok, zonder uitleg erbij:
\`\`\`lichtpuntjes
{"kaarten":[{"cat":"B","titel":"…","opdracht":"…","duur":"30 min","budget":"gratis","nodig":"…","min":30,"plek":"o","energie":1,"zin":"a","budgetNiv":0,"moment":"","tags":["natuur"]}],"uitzetten":[]}
\`\`\`
### EINDE PAKKET ###`;
}

const BUDNIV = { gratis: 0, "tot €25": 1, "tot €75": 2, "€75+": 3 };
/** Lees het antwoord van Claude in. Geeft { kaarten, uitzetten, fouten }. */
export function leesKaarten(text, bestaandeNrs = []) {
  const fouten = [];
  let raw = String(text);
  const block = raw.match(/```(?:lichtpuntjes|json)?\s*([\s\S]*?)```/);
  if (block) raw = block[1];
  const s = raw.indexOf("{"), e = raw.lastIndexOf("}");
  if (s < 0 || e < 0) return { kaarten: [], uitzetten: [], fouten: ["Geen kaarten gevonden in de tekst."] };
  let data;
  try { data = JSON.parse(raw.slice(s, e + 1)); } catch (err) { return { kaarten: [], uitzetten: [], fouten: ["Kon de tekst niet lezen: " + err.message] }; }
  const lijst = Array.isArray(data) ? data : data.kaarten || [];
  let nr = Math.max(1999, ...bestaandeNrs.filter((n) => n >= 2000));
  const kaarten = [];
  lijst.forEach((k, i) => {
    const str = (v, d = "-", max = 600) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : d);
    if (!k || !CAT_IDS.includes(k.cat) || !str(k.titel, "") || !str(k.opdracht, "")) { fouten.push(`Kaart ${i + 1} overgeslagen (cat/titel/opdracht ontbreekt)`); return; }
    const budget = str(k.budget, "gratis", 20);
    kaarten.push({
      nr: ++nr, cat: k.cat, titel: str(k.titel, "", 60), opdracht: str(k.opdracht, ""), duur: str(k.duur, "-", 40), budget, nodig: str(k.nodig, "-", 120),
      min: clamp(Math.round(Number(k.min) || 30), 1, 10000), plek: ["i", "o", "x"].includes(k.plek) ? k.plek : "x",
      energie: [1, 2, 3].includes(Number(k.energie)) ? Number(k.energie) : 2, zin: "rasmv".includes(k.zin) && k.zin ? k.zin : "r",
      budgetNiv: [0, 1, 2, 3].includes(Number(k.budgetNiv)) ? Number(k.budgetNiv) : BUDNIV[budget] ?? 1,
      moment: ["", "o", "a"].includes(k.moment) ? k.moment : "", ...(Number(k.dagen) > 1 ? { dagen: Math.min(60, Math.round(Number(k.dagen))) } : {}), tags: Array.isArray(k.tags) ? k.tags.filter((t) => typeof t === "string").slice(0, 8) : [],
      bron: "claude", toegevoegd: new Date().toISOString(),
    });
  });
  const uitzetten = (Array.isArray(data.uitzetten) ? data.uitzetten : []).map(Number).filter(Number.isFinite);
  return { kaarten, uitzetten, fouten };
}
