import { tel } from "./kern/teller.js";
import { doneerHtml } from "./kern/doneer.js";
import { taalKeuzeHtml, koppelTaalKeuze } from "./kern/i18n.js";
import { hulpKnoppen, hulpTekst } from "./kern/hulp.js";
import { esc, lokaalHtml } from "./kern/util.js";
import { CATS, CARDS } from "./cards.js";
import { maakKaart } from "./kern/kaart.js";
import { bouwDeck, verwerkFeedback, REDENEN, opbouwActief, niveauVan, standaardPlafond } from "./engine.js";
import { nieuwComfort, inComfortWeek, grensNodig, verwerkGrens, grensUitstellen, checkNodig, verwerkCheck, uitdagingMogelijk, antwoordAanbod, uitdagingGetrokken, uitdagingNiveau, verwerkUitdaging, kiesVoorbeelden, kiesAlternatieven, COMFORT_DAGEN } from "./kern/comfort.js";
import { DB, kvGet, kvSet } from "./store.js";
import { vanCode, naarCode } from "./vragenlijst.js";
import { SMILEYS, STEMKLEUR, smiley, stemmingen, stemmingsEffect, stemmingsFactoren, kaartenOpDag, maandKalender, weekTerugblik, topFlop, weekId, MIN_DAGEN, profielSuggestie, pasSuggestieToe, draaiSuggestieTerug } from "./dagboek.js";
import { STYLE, VRAGEN, DEFAULT_CTX, pickForMoment, categoryStats, catsThisWeek, progress, clampScore, validBackup, dagenVan, lopendStatus, isoDag, telbaar, backupNodig } from "./logic.js";
import { UITLEG } from "./uitleg.js";


// ---------- helpers ----------
const $ = (s) => document.querySelector(s);
const catInfo = (id) => (id === "E" ? { id: "E", naam: "Eigen kaarten", sub: "Wat jij ontdekt hebt" } : CATS.find((c) => c.id === id));
const allCards = async () => [...CARDS, ...(await DB.all("custom"))];
const fmtDate = (d) => new Date(d).toLocaleDateString("nl-NL", { day: "numeric", month: "short", year: "numeric" });
// blob-URL's van het vorige scherm opruimen, die van het nieuwe scherm laten staan
let prevUrls = [], newUrls = [];
const blobUrl = (b) => { const u = URL.createObjectURL(b); newUrls.push(u); return u; };
const freeUrls = () => { prevUrls.forEach((u) => URL.revokeObjectURL(u)); prevUrls = newUrls; newUrls = []; };

async function resizePhoto(file, max = 1600) {
  const img = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob(r, "image/jpeg", 0.82));
}

// ---------- profiel en leren ----------
const getProfiel = () => kvGet("profiel", null);
const getLearned = () => kvGet("learned", {});
const getMetingen = () => kvGet("metingen", []);
const getStem = async () => stemmingen(await DB.all("dagboek"));
const getEffect = async () => stemmingsEffect(await getStem(), await DB.all("logs"));
async function getComfort() {
  let c = await kvGet("comfort", null);
  if (!c) { c = nieuwComfort(new Date(), await DB.all("logs")); await kvSet("comfort", c); }
  return c;
}
const setComfort = (c) => kvSet("comfort", c);
/** comfort: undefined = huidige staat; null = zonder comfortgrens (alle niveaus). */
async function getDeck(comfort) { return bouwDeck(await allCards(), await getProfiel(), await getLearned(), await getMetingen(), stemmingsFactoren(await getEffect()), comfort === undefined ? await getComfort() : comfort); }
const dagenSinds = (iso) => (iso ? (Date.now() - new Date(iso).getTime()) / 864e5 : Infinity);
const ZIN = { r: "rust", a: "bewegen", s: "mensen", m: "maken", v: "spanning" };
function tagLabel(t) {
  const [k, v] = t.includes(":") ? t.split(":") : [t, ""];
  return ({ cat: catInfo(v)?.naam, zin: ZIN[v] && "zin in " + ZIN[v], size: { klein: "korte kaarten", mid: "middellange kaarten", groot: "lange kaarten" }[v],
    en: "energie " + v, bud: ["gratis", "tot €25", "tot €75", "€75+"][v], sociaal: "met mensen", nieuw: "nieuwe ervaringen", int: v, need: v })[k] || t;
}
const helpPanel = () => `<div class="panel" style="border-left:6px solid #C2185B"><b>Je hoeft het niet alleen te doen</b>
  <p class="hint" style="margin:6px 0">Denk je aan doodgaan of jezelf iets aandoen? Praat er vandaag over.</p>
  ${hulpKnoppen('class="btn" style="background:#C2185B;text-align:center;text-decoration:none"')}</div>`;

// ---------- lopende opdrachten (meerdere tegelijk, ook meerdaags) ----------
const getLopend = () => kvGet("lopend", []);
async function saveLopend(item) { const l = await getLopend(); const i = l.findIndex((x) => x.id === item.id); i < 0 ? l.push(item) : (l[i] = item); await kvSet("lopend", l); }
async function delLopend(id) { await kvSet("lopend", (await getLopend()).filter((x) => x.id !== id)); }
// voorkomt dubbel opslaan bij dubbel tikken
let bezigMetOpslaan = false;
async function eenmalig(fn) { if (bezigMetOpslaan) return; bezigMetOpslaan = true; try { await fn(); } finally { bezigMetOpslaan = false; } }

const importProfiel = (code) => bewaarProfiel(vanCode(code));
async function bewaarProfiel(p) {
  await kvSet("profiel", p);
  const hist = await kvGet("profielen", []); hist.push({ datum: p.datum, who5: p.scores.who5, swls: p.scores.swls, phq: p.scores.phq9 ?? p.scores.phq2 });
  await kvSet("profielen", hist);
  return p;
}

async function screenDeckGebouwd(p) {
  const d = await getDeck(); const s = p.samenvatting;
  shell(`${p.vlaggen.crisis ? helpPanel() : ""}
    <div class="panel"><b>Je deck is gebouwd</b><p style="margin:6px 0"><b>${d.actief}</b> kaarten passen bij jou${d.opbouw ? ", in opbouwmodus (klein en haalbaar)" : ""}.</p>
      ${Object.entries(d.perCat).sort((a, b) => b[1] - a[1]).map(([c, n]) => `<div class="d">${STYLE[c].icoon} ${esc(catInfo(c).naam)}: ${n}</div>`).join("")}</div>
    <div class="panel"><b>Situatie</b><p>${esc(s.situatie || "-")}</p><b>Gevoel</b><p>${esc(s.gevoel)}</p><b>Behoefte</b><p>${esc(s.behoefte)}</p>
      <b>Doel</b><p>${esc(s.doel)}</p><b>Stijl</b><p>${esc(s.stijl)}</p><p class="hint">${esc(s.advies)}</p></div>
    <button class="btn gold" id="ok">Naar mijn kaarten</button>`, { title: "Jouw profiel", sub: "de kaarten passen zich aan jou aan", nav: false });
  $("#ok").onclick = async () => { tab = "kaarten"; grensNodig(await getComfort()) ? screenGrens() : route(); };
}

// ---------- comfortzone ----------
const NIV_ANTW = [["ja", "✅ Ja"], ["later", "🤔 Misschien later"], ["nee", "❌ Niet voor mij"]];
const miniKaart = (c, extra = "") => { const st = STYLE[c.cat] || STYLE.E;
  return `<div class="panel" style="border-left:6px solid ${st.kleur}"><small class="d">${st.icoon} ${esc(catInfo(c.cat)?.naam || "")}</small><br><b>${esc(c.titel)}</b>
    <p style="margin:6px 0">${esc(c.opdracht)}</p><div class="hint">${esc([c.duur, c.budget].filter(Boolean).join(" · "))}</div>${extra}</div>`; };

/** Grens-check: drie voorbeeldkaarten (rustig, wat spannender, bijzonder). Alleen om te weten wat past, niet om te doen. */
async function screenGrens() {
  const deck = await getDeck(null);
  const vb = kiesVoorbeelden(await allCards(), niveauVan, { weights: deck.weights });
  const antw = { 1: "ja" };
  const render = () => {
    shell(`<div class="panel"><b>Wat past bij jou?</b><p class="hint" style="margin:6px 0">Hier zie je drie voorbeelden: rustig, wat spannender en bijzonder.
      <b>Dit hoef je niet te doen.</b> We willen alleen weten hoe ver de kaarten mogen gaan. De eerste week krijg je hoe dan ook rustige kaarten.</p></div>
      ${vb.map((c, i) => (!c ? "" : i === 0 ? miniKaart(c, `<div class="hint" style="margin-top:8px">🌱 Rustig: zo zien je eerste kaarten eruit.</div>`) : miniKaart(c, `<b style="display:block;margin-top:8px">Zou je dit ooit doen?</b><div class="opts">${NIV_ANTW.map(([v, l]) =>
        `<button data-n="${i + 1}" data-a="${v}" class="${antw[i + 1] === v ? "on" : ""}">${l}</button>`).join("")}</div>`))).join("")}
      <button class="btn gold" id="ok">Klaar</button><button class="btn ghost" id="later">Nu niet, later vragen</button>`, { title: "Grens-check", sub: "1 minuut, jij bepaalt", nav: false });
    document.querySelectorAll("[data-n]").forEach((b) => (b.onclick = () => { const y = scrollY; antw[b.dataset.n] = b.dataset.a; render(); scrollTo(0, y); }));
    $("#ok").onclick = () => eenmalig(async () => {
      if (vb.some((c, i) => c && i > 0 && !antw[i + 1])) return alert("Kies bij elk voorbeeld een antwoord.");
      for (const n of [2, 3]) antw[n] ??= "nee";
      await setComfort(verwerkGrens(await getComfort(), antw)); tab = "kaarten"; route();
    });
    $("#later").onclick = () => eenmalig(async () => { await setComfort(grensUitstellen(await getComfort())); tab = "kaarten"; route(); });
  };
  render();
}

/** "Niet mijn ding" na de eerste kaarten: drie kaarten uit andere categorieën om uit te kiezen. */
async function screenAlternatieven() {
  const [deck, logs, cards] = [await getDeck(), await DB.all("logs"), await allCards()];
  const alt = kiesAlternatieven(cards.filter((c) => c.cat !== "E"), niveauVan, (c) => c.cat, { weights: deck.weights, vermijd: logs.map((l) => l.cat), max: deck.maxNiveau });
  shell(`<div class="panel"><b>Dan iets heel anders</b><p class="hint" style="margin:6px 0">Kies wat je aanspreekt. Die categorie komt daarna vaker.</p></div>
    ${alt.map((c, i) => miniKaart(c, `<button class="btn ghost" data-alt="${i}" style="margin-top:8px">Deze wil ik</button>`)).join("")}
    <button class="btn ghost" id="terug">Geen van deze</button>`, { title: "Andere kaarten", sub: "uit andere categorieën", nav: false });
  document.querySelectorAll("[data-alt]").forEach((b) => (b.onclick = () => eenmalig(async () => {
    const c = alt[+b.dataset.alt]; const L = await getLearned(); const t = `cat:${c.cat}`;
    await kvSet("learned", { ...L, tag: { ...(L.tag || {}), [t]: Math.min(3, Math.round((L.tag?.[t] ?? 1) * 1.3 * 1000) / 1000) } });
    showCard(c, { cat: c.cat, skip: [] });
  })));
  $("#terug").onclick = route;
}

async function comfortPanels(logs) {
  const [c, prof] = [await getComfort(), await getProfiel()];
  if (!prof) return "";
  if (grensNodig(c)) return `<div class="panel" style="border-left:6px solid var(--gold)"><b>Grens-check (1 minuut)</b>
    <p class="hint" style="margin:6px 0">Bekijk drie voorbeeldkaarten en zeg wat bij je past. Zo gaan de kaarten nooit verder dan jij wilt.</p><button class="btn ghost" id="c-grens">Doe de grens-check</button></div>`;
  if (checkNodig(c, logs.length)) return `<div class="panel" style="border-left:6px solid var(--gold)"><b>Past dit bij je?</b>
    <p class="hint" style="margin:6px 0">Je hebt ${logs.length} kaarten gedaan. Hoe voelen ze tot nu toe?</p>
    <div class="opts"><button data-chk="ja">👍 Ja, ga zo door</button><button data-chk="makkelijk">🚀 Te makkelijk</button><button data-chk="niet">🙅 Niet mijn ding</button></div></div>`;
  const sp = standaardPlafond(prof);
  if (uitdagingMogelijk(c, new Date(), sp)) return `<div class="panel" style="border-left:6px solid var(--gold)"><b>Zin in een uitdaging?</b>
    <p class="hint" style="margin:6px 0">Je volgende kaart mag iets spannender zijn dan je gewend bent. Bevalt het, dan komen zulke kaarten vaker.</p>
    <div class="opts"><button data-uit="1">⚡ Ja, kom maar op</button><button data-uit="0">Nu even niet</button></div></div>`;
  if (c.uitdagingOpen) return `<div class="panel hint">⚡ Je volgende kaart is een uitdaging.</div>`;
  if (inComfortWeek(c)) { const d = Math.max(1, Math.ceil(COMFORT_DAGEN - (Date.now() - new Date(c.start)) / 864e5));
    return `<div class="panel hint">🌱 Je eerste week: rustige, haalbare kaarten. Over ${d} dag${d === 1 ? "" : "en"} komt er meer bij.</div>`; }
  return "";
}
function bindComfort() {
  if ($("#c-grens")) $("#c-grens").onclick = screenGrens;
  document.querySelectorAll("[data-chk]").forEach((b) => (b.onclick = () => eenmalig(async () => {
    await setComfort(verwerkCheck(await getComfort(), b.dataset.chk));
    b.dataset.chk === "niet" ? screenAlternatieven() : route();
  })));
  document.querySelectorAll("[data-uit]").forEach((b) => (b.onclick = () => eenmalig(async () => { await setComfort(antwoordAanbod(await getComfort(), b.dataset.uit === "1")); route(); })));
}

// ---------- weergave ----------
let tab = "kaarten";
function shell(html, { title = "Gelukspoor", sub = "kleine stappen naar wat jou blij maakt", nav = true } = {}) {
  freeUrls();
  $("#app").innerHTML = `
  <header class="top"><img class="hlogo" src="icons/logo.svg" alt="">
    <h1>${esc(title)}</h1><p>${esc(sub)}</p></header>
  <main class="fade">${html}</main>
  ${nav ? `<nav class="bottom">${[["kaarten", "🃏", "Kaarten"], ["dagboek", "📔", "Dagboek"], ["inzicht", "📈", "Inzicht"], ["meer", "⋯", "Meer"]]
    .map(([k, i, l]) => `<button data-tab="${k}" class="${tab === k ? "on" : ""}"><span>${i}</span>${l}</button>`).join("")}</nav>` : ""}`;
  document.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { tab = b.dataset.tab; route(); }));
}

const scoreButtons = (sel) => `<div class="scores">${Array.from({ length: 10 }, (_, i) => i + 1)
  .map((n) => `<button data-score="${n}" class="${sel === n ? "on" : ""}">${n}</button>`).join("")}</div>`;

async function route() {
  ({ kaarten: screenHome, dagboek: screenDagboek, logboek: screenLogboek, inzicht: screenInzicht, meer: screenMeer })[tab]();
}

// ---------- home ----------
async function screenHome() {
  const [alle, logs, parkedRaw, deck, lopend] = [await allCards(), await DB.all("logs"), await kvGet("parked", []), await getDeck(), await getLopend()];
  const cards = telbaar(alle, deck.weights);
  const parked = parkedRaw.filter((nr) => (deck.weights[nr] ?? 1) > 0);
  const p = progress(cards, logs); const wk = catsThisWeek(logs);
  const doneSet = new Set(logs.map((l) => l.nr));
  const cats = [...CATS, ...(cards.some((c) => c.cat === "E") ? [catInfo("E")] : [])];
  const parkedCards = cards.filter((c) => parked.includes(c.nr));
  const [prof, met, comfortNu] = [await getProfiel(), await getMetingen(), await getComfort()];
  const lastCheck = [prof?.datum, ...met.map((m) => m.datum)].filter(Boolean).sort().pop();
  const banner = !prof ? `${lokaalHtml({ app: "Gelukspoor", wat: "je profiel, dagboek, logboek en foto's" })}<div class="panel" style="border-left:6px solid var(--gold)"><b>Eerst jou leren kennen</b>
      <p class="hint" style="margin:6px 0">Doe de vragenlijst (snel ±5 min of volledig ±15 min). Daarna worden de kaarten voor jou gekozen en leren ze van je ervaringen.</p>
      <a class="btn gold" style="text-align:center;text-decoration:none" href="vragenlijst.html">Start de vragenlijst</a>
      <button class="btn ghost" id="heb-code">Ik heb al een profielcode</button></div>`
    : dagenSinds(prof.datum) > 60 ? `<div class="panel"><b>Tijd voor een nieuwe meting</b><p class="hint">Je profiel is ruim 2 maanden oud. Doe de vragenlijst opnieuw om te zien wat er veranderd is.</p>
      <a class="btn ghost" style="text-align:center;text-decoration:none" href="vragenlijst.html">Vragenlijst opnieuw</a></div>`
    : dagenSinds(lastCheck) > 14 ? `<div class="panel"><b>1-minuut check</b><p class="hint">5 korte vragen over de afgelopen 2 weken. Zo zie je of het beter gaat.</p>
      <button class="btn ghost" id="check">Doe de check</button></div>` : "";
  const vandaag = isoDag(new Date()), dagVandaag = await DB.get("dagboek", vandaag);
  const stemPanel = !dagVandaag?.stemming && new Date().getHours() >= 17 ? `<div class="panel"><b>Hoe was je dag?</b>${smileyRow(null)}
      <div class="hint">Eén tik. Meer schrijven kan in je dagboek.</div></div>` : "";
  const wd = new Date().getDay(), wid = weekId(new Date(Date.now() - (wd === 1 ? 864e5 : 0)));
  const weekPanel = (wd === 0 || wd === 1) && (await kvGet("week-gezien", "")) !== wid && logs.length
    ? `<div class="panel" style="border-left:6px solid var(--gold)"><b>Je week in een oogopslag</b><p class="hint" style="margin:6px 0">Kijk terug op je stemming en kaarten van deze week.</p>
      <button class="btn ghost" id="week">Bekijk terugblik</button></div>` : "";
  const sg = prof ? await getSuggestie() : null;
  const banners = prof ? await bannersHtml() : "";
  const comfortHtml = await comfortPanels(logs);
  shell(`${prof?.vlaggen?.crisis ? helpPanel() : ""}${banner}${banners}${comfortHtml}${stemPanel}${weekPanel}${suggestiePanel(sg)}
    <div class="panel"><b>${p.gedaan}</b> van ${p.totaal} kaarten beleefd
      <div class="bar"><i style="width:${(100 * p.gedaan) / p.totaal}%"></i></div>
      <div class="hint" style="margin-top:8px">${wk >= 3 ? `Mooi gemixt: ${wk} categorieën deze week.` : `Deze week ${wk} van de 3 categorieën. Een mix werkt het best.`}</div></div>
    ${lopend.length ? `<div class="panel"><b>Bezig</b>${lopend.map((it) => {
      const c = alle.find((k) => k.nr === it.nr); const st = lopendStatus(it); const kl = STYLE[it.cat]?.kleur || "#888";
      const label = it.voor == null ? "start nog niet ingevuld" : it.stap === "na" || it.stap === "feedback" ? "bijna klaar: resultaat invullen"
        : st.meerdaags ? `dag ${Math.min(st.dag, st.totaal)} van ${st.totaal} · ${st.tussenstanden} tussenstand${st.tussenstanden === 1 ? "" : "en"}${st.afronden ? " · klaar om af te ronden" : !st.vandaagIngevuld ? " · vandaag nog invullen" : " · vandaag ✓"}`
        : "vandaag bezig";
      return `<div class="log" data-lopend="${it.id}" style="margin-top:10px"><div class="dot" style="background:${kl}22">${STYLE[it.cat]?.icoon || "✦"}</div>
        <div><b>${esc(c?.titel || it.titel)}</b><div class="d">${esc(label)}</div>
        ${st.meerdaags ? `<div class="bar" style="width:160px"><i style="width:${(100 * Math.min(st.dag, st.totaal)) / st.totaal}%;background:${kl}"></i></div>` : ""}</div>
        <span class="delta">${st.afronden || (st.meerdaags && !st.vandaagIngevuld) ? "●" : "›"}</span></div>`;
    }).join("")}</div>` : ""}
    <button class="btn gold" id="verras">✦ Verras me, trek uit alles</button>
    ${parkedCards.length ? `<div class="panel"><b>Geparkeerd: eerst iets regelen</b>${parkedCards.map((c) =>
      `<div class="log" data-parked="${c.nr}" style="margin-top:10px"><div class="dot" style="background:${STYLE[c.cat].kleur}22">${STYLE[c.cat].icoon}</div>
       <div><b>${esc(c.titel)}</b><div class="d">${esc(c.nodig)}</div></div><span class="delta">›</span></div>`).join("")}</div>` : ""}
    <div class="grid">${cats.map((c) => {
      const n = cards.filter((k) => k.cat === c.id); const g = n.filter((k) => doneSet.has(k.nr)).length;
      return `<button class="cat" data-cat="${c.id}" style="background:linear-gradient(150deg,${STYLE[c.id].kleur},${STYLE[c.id].kleur}cc)${n.length ? "" : ";opacity:.45"}">
        <span class="ic">${STYLE[c.id].icoon}</span><span class="cnt">${n.length ? `${g}/${n.length}` : "🔒"}</span><b>${esc(c.naam)}</b><small>${esc(c.sub)}</small></button>`;
    }).join("")}</div>`);
  document.querySelectorAll("[data-cat]").forEach((b) => (b.onclick = () => (cards.some((k) => k.cat === b.dataset.cat) ? screenVragen(b.dataset.cat)
    : alert(inComfortWeek(comfortNu) ? "Deze categorie gaat open na je eerste week." : "Deze kaarten gaan verder dan je grens. Je kunt dat aanpassen met de grens-check in Meer → Beheer."))));
  bindBanners(); bindComfort();
  $("#verras").onclick = () => screenVragen("ALL");
  if ($("#heb-code")) $("#heb-code").onclick = () => { tab = "meer"; screenBeheer(); };
  if ($("#check")) $("#check").onclick = screenCheck;
  bindSmileys(async (v) => { await bewaarDag({ ...(dagVandaag || { dag: vandaag, notitie: "", fotos: [] }), stemming: v }); screenHome(); });
  bindSuggestie(sg, screenHome);
  if ($("#week")) $("#week").onclick = async () => { await kvSet("week-gezien", wid); tab = "inzicht"; route(); };
  document.querySelectorAll("[data-lopend]").forEach((b) => (b.onclick = () => openLopend(lopend.find((x) => x.id === b.dataset.lopend))));
  document.querySelectorAll("[data-parked]").forEach((b) => (b.onclick = async () => {
    const c = alle.find((k) => k.nr === +b.dataset.parked); if (c) showCard(c, { cat: c.cat, fromParked: true, skip: [] });
  }));
}

// ---------- even afstemmen ----------
async function screenVragen(cat) {
  const ctx = { ...DEFAULT_CTX, ...(await kvGet("ctx", {})) };
  const ci = cat === "ALL" ? { naam: "Verras me", sub: "uit alle categorieën" } : catInfo(cat);
  const isOn = (q, v) => (q.multi ? ctx[q.id].includes(v) : ctx[q.id] === v);
  const render = () => {
    shell(VRAGEN.map((q) => `<div class="panel"><b>${q.vraag}</b>${q.multi ? `<div class="hint">Tik aan wie er is. Niemand = alleen.</div>` : ""}
      <div class="opts">${q.opties.map(([v, l]) => `<button data-q="${q.id}" data-v="${v}" class="${isOn(q, v) ? "on" : ""}">${l}</button>`).join("")}</div></div>`).join("") +
      `<button class="btn gold" id="trek">✦ Pak een kaartje voor je volgende rit</button>
       <button class="btn ghost" id="zomaar">Overslaan, trek zomaar</button><button class="btn ghost" id="terug">Terug</button>`,
    { title: ci.naam, sub: "even afstemmen op nu", nav: false });
    document.querySelectorAll("[data-q]").forEach((b) => (b.onclick = () => {
      const q = VRAGEN.find((x) => x.id === b.dataset.q);
      const v = typeof q.opties[0][0] === "number" ? +b.dataset.v : b.dataset.v;
      if (q.multi) ctx[q.id] = ctx[q.id].includes(v) ? ctx[q.id].filter((x) => x !== v) : [...ctx[q.id], v];
      else ctx[q.id] = v;
      const y = scrollY; render(); scrollTo(0, y);
    }));
    $("#trek").onclick = async () => { await kvSet("ctx", ctx); draw(cat, [], ctx); };
    $("#zomaar").onclick = () => draw(cat, [], null);
    $("#terug").onclick = route;
  };
  render();
}

// ---------- kaart trekken ----------
async function draw(cat, skip = [], ctx = null) {
  const [cards, logs, parked] = [await allCards(), await DB.all("logs"), await kvGet("parked", [])];
  const loose = { tijd: 99999, energie: 3, zin: "*", plek: "x", wie: ["kids", "partner"], budget: 3 };
  const [comfort, prof] = [await getComfort(), await getProfiel()];
  const running = (await getLopend()).map((x) => x.nr);
  const opts = { cat, ctx: ctx || loose, hour: new Date().getHours(), doneNrs: logs.map((l) => l.nr), parkedNrs: parked, skipNrs: [...skip, ...running] };
  // uitdaging: één kaart van het volgende niveau
  const un = uitdagingNiveau(comfort, standaardPlafond(prof));
  if (un) {
    const vrij = await getDeck({ ...comfort, versneld: true, plafond: un, verdiend: un });
    const w = Object.fromEntries(cards.map((k) => [k.nr, niveauVan(k) === un ? vrij.weights[k.nr] ?? 0 : 0]));
    const { card: u } = pickForMoment(cards, { ...opts, weights: w });
    if (u && w[u.nr] > 0) return showCard(u, { cat, skip, ctx, uitdaging: un });
  }
  const deck = await getDeck();
  const { card: c, relaxed } = pickForMoment(cards, { ...opts, weights: deck.weights });
  if (!c || !(deck.weights[c.nr] > 0)) { alert("Geen kaart beschikbaar in deze categorie."); return route(); }
  showCard(c, { cat, skip, ctx, relaxed });
}

function showCard(c, { cat, skip, ctx = null, relaxed = false, fromParked = false, uitdaging = null }) {
  const st = STYLE[c.cat]; const ci = catInfo(c.cat);
  shell(`
    <div class="stage"><div class="flip" id="flip" data-icoon="${st.icoon}">
      <div class="face back" style="background:linear-gradient(160deg,${st.kleur},#111a)">
        <div style="font-size:34px;color:#FFE7A3">✦</div><div class="logo">Gelukspoor</div>
        <div class="tap">${st.icoon} ${esc(ci.naam)}</div><div class="tap">tik om te openen</div></div>
      <div class="face frontf">
        <div class="hd" style="background:${st.kleur}"><small>${st.icoon} ${esc(ci.naam)}${c.nr < 1000 ? ` · #${c.nr}` : ""}</small><h2>${esc(c.titel)}</h2></div>
        <div class="bd">${esc(c.opdracht)}</div>
        <div class="chips">${[c.duur, c.budget, "nodig: " + c.nodig].map((t) => `<span class="chip" style="color:${st.kleur};border-color:${st.kleur}55">${esc(t)}</span>`).join("")}</div>
      </div></div></div>
    ${uitdaging ? `<div class="panel hint">⚡ Uitdaging: deze kaart is spannender dan je gewend bent. Past hij niet? Tik op Andere kaart.</div>` : ""}
    ${relaxed ? `<div class="panel hint">Niets paste precies bij nu, dus deze kaart is ruimer gekozen.</div>` : ""}
    <div id="acts" style="visibility:hidden">
      <button class="btn" id="start" style="background:${st.kleur}">Starten</button>
      ${fromParked ? `<button class="btn ghost" id="unpark">Haal uit geparkeerd</button>` :
      `<button class="btn ghost" id="park">Eerst iets regelen: parkeer</button><button class="btn ghost" id="next">Andere kaart</button>`}
      <button class="btn ghost" id="home">Terug</button></div>`, { title: ci.naam, sub: ci.sub, nav: false });
  maakKaart($("#flip"), { onOpen: () => ($("#acts").style.visibility = "visible"), open: fromParked });
  $("#home").onclick = route;
  $("#start").onclick = () => eenmalig(async () => {
    await removeParked(c.nr);
    const bestaand = (await getLopend()).find((x) => x.nr === c.nr);
    if (bestaand) return openLopend(bestaand);
    const item = { id: "l" + Date.now(), nr: c.nr, cat: c.cat, titel: c.titel, stap: "voor", voor: null, na: null, dagen: dagenVan(c),
      start: new Date().toISOString(), checkins: [], notitie: "", fotos: [], ...(uitdaging ? { uitdaging } : {}) }; tel("kaart-start");
    if (uitdaging) await setComfort(uitdagingGetrokken(await getComfort()));
    await saveLopend(item); screenStart(item);
  });
  if (fromParked) $("#unpark").onclick = async () => { await removeParked(c.nr); route(); };
  else {
    $("#park").onclick = async () => { const p = await kvGet("parked", []); if (!p.includes(c.nr)) p.push(c.nr); await kvSet("parked", p); route(); };
    $("#next").onclick = () => draw(cat, [...skip, c.nr], ctx);
  }
}
const removeParked = async (nr) => kvSet("parked", (await kvGet("parked", [])).filter((n) => n !== nr));

// ---------- bezig ----------
const kaartVan = async (it) => (await allCards()).find((k) => k.nr === it.nr) || { nr: it.nr, cat: it.cat, titel: it.titel || "Opdracht", opdracht: "(Deze kaart bestaat niet meer.)", duur: "-", budget: "-", nodig: "-" };
const GEDAAN = [["ja", "✅ Gedaan"], ["deels", "🌗 Deels"], ["nee", "❌ Niet gelukt"]];

async function openLopend(it) {
  if (!it) return route();
  if (it.voor == null) return screenStart(it);
  if (it.stap === "na") return screenNa(it);
  if (it.stap === "feedback") return screenFeedback(it);
  return screenLopend(it);
}

// stap 1: startgevoel en looptijd, direct na het starten
async function screenStart(it) {
  const c = await kaartVan(it);
  const opties = [...new Set([1, 3, 7, 14, it.dagen])].sort((x, y) => x - y);
  const render = () => {
    shell(`<div class="panel" style="border-left:6px solid ${STYLE[c.cat].kleur}"><b>${esc(c.titel)}</b><p style="margin:6px 0 0">${esc(c.opdracht)}</p></div>
      <div class="panel"><b>Hoe lang ga je hiermee bezig?</b>
        <div class="opts">${opties.map((d) => `<button data-d="${d}" class="${it.dagen === d ? "on" : ""}">${d === 1 ? "Vandaag" : d + " dagen"}</button>`).join("")}</div>
        ${it.dagen > 1 ? `<div class="hint" style="margin-top:8px">Je vult elke dag een tussenstand in. Na ${it.dagen} dagen rond je af.</div>` : ""}</div>
      <div class="panel"><b>Startgevoel: hoe voel je je nu?</b><div class="hint">1 = slecht, 10 = top.</div>${scoreButtons(null)}</div>
      <button class="btn ghost" id="stop">Toch niet starten</button>`, { title: "Starten", sub: "stap 1 van 3 · startgevoel", nav: false });
    document.querySelectorAll("[data-d]").forEach((b) => (b.onclick = async () => { it.dagen = +b.dataset.d; await saveLopend(it); render(); }));
    document.querySelectorAll("[data-score]").forEach((b) => (b.onclick = () => eenmalig(async () => {
      it.voor = clampScore(b.dataset.score); it.stap = "bezig"; it.start = new Date().toISOString(); await saveLopend(it); screenLopend(it);
    })));
    $("#stop").onclick = async () => { await delLopend(it.id); route(); };
  };
  render();
}

// stap 2: bezig (dagen, tussenstanden, foto's, notities)
async function screenLopend(it) {
  const c = await kaartVan(it); const st = lopendStatus(it); const kl = STYLE[c.cat].kleur;
  const dagen = Array.from({ length: st.totaal }, (_, i) => {
    const d = new Date(it.start); d.setDate(d.getDate() + i);
    const ci = (it.checkins || []).filter((x) => isoDag(x.datum) === isoDag(d)).pop();
    const kleur = !ci ? (i + 1 < st.dag ? "#eee" : "#fff") : ci.gedaan === "ja" ? "#2E7D32" : ci.gedaan === "deels" ? "#D99A00" : "#C62828";
    return `<span title="dag ${i + 1}" style="display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;margin:3px;font:600 12px system-ui;
      border:2px solid ${i + 1 === st.dag ? kl : "#ddd"};background:${kleur};color:${ci ? "#fff" : "var(--grey)"}">${i + 1}</span>`;
  }).join("");
  shell(`
    <div class="panel" style="border-left:6px solid ${kl}"><div class="hint">${STYLE[c.cat].icoon} ${esc(catInfo(c.cat)?.naam || "")}</div>
      <b>${esc(c.titel)}</b><p style="margin:6px 0 0">${esc(c.opdracht)}</p></div>
    ${st.meerdaags ? `<div class="panel"><b>${st.afronden ? "Bijna op je bestemming" : `Dag ${st.dag} van ${st.totaal}`}</b><div style="margin-top:8px">${dagen}</div>
      <div class="hint" style="margin-top:6px">Startgevoel ${it.voor} · ${st.gedaanDagen} van ${st.totaal} dagen gedaan</div>
      <button class="btn" id="tussen" style="background:${kl}">${st.vandaagIngevuld ? "Tussenstand van vandaag aanpassen" : "Tussenstand van vandaag invullen"}</button>
      ${(it.checkins || []).length ? `<div style="margin-top:6px">${[...it.checkins].reverse().map((x) => `<div class="d" style="margin-top:6px">${fmtDate(x.datum)} · ${GEDAAN.find((g) => g[0] === x.gedaan)?.[1] || ""}${x.score ? ` · gevoel ${x.score}` : ""}${x.notitie ? ` · ${esc(x.notitie)}` : ""}</div>`).join("")}</div>` : ""}</div>`
    : `<div class="panel"><b>Stap 2 van 3 · gedaan</b><div class="hint">Startgevoel ${it.voor}. Doe de opdracht, leg vast wat je wilt en tik op Afronden.</div></div>`}
    <div class="panel"><b>Foto's</b><div class="thumbs">${(it.fotos || []).map((f) => `<img src="${blobUrl(f)}" alt="">`).join("")}</div>
      <label class="btn ghost" style="text-align:center">📷 Foto toevoegen<input id="foto" type="file" accept="image/*" capture="environment" hidden></label></div>
    <div class="panel"><b>Notities</b><textarea id="not" placeholder="Wat doe je, wat voel je, wat valt op?">${esc(it.notitie)}</textarea></div>
    <button class="btn ${st.afronden ? "gold" : "ghost"}" id="klaar" ${st.afronden ? "" : `style="border-color:${kl}"`}>Afronden</button>
    <button class="btn ghost" id="home">Later verder</button>
    <button class="btn ghost" id="stop" style="color:#C62828">Stoppen zonder opslaan</button>`,
  { title: c.titel, sub: st.meerdaags ? `stap 2 van 3 · dag ${Math.min(st.dag, st.totaal)}/${st.totaal}` : "stap 2 van 3 · bezig", nav: false });
  let t; const save = async () => { it.notitie = $("#not").value; await saveLopend(it); };
  $("#not").oninput = () => { clearTimeout(t); t = setTimeout(save, 400); };
  $("#foto").onchange = async (e) => { await save(); for (const f of e.target.files) it.fotos.push(await resizePhoto(f)); await saveLopend(it); screenLopend(it); };
  if ($("#tussen")) $("#tussen").onclick = async () => { await save(); screenTussenstand(it); };
  $("#klaar").onclick = async () => {
    await save();
    if (st.meerdaags && !st.afronden && !confirm(`Je zit op dag ${st.dag} van ${st.totaal}. Nu al afronden?`)) return;
    it.stap = "na"; await saveLopend(it); screenNa(it);
  };
  $("#home").onclick = async () => { await save(); tab = "kaarten"; route(); };
  $("#stop").onclick = async () => { if (confirm("Stoppen? Tussenstanden, foto's en notities van deze opdracht gaan verloren.")) { await delLopend(it.id); route(); } };
}

// tussenstand van vandaag
async function screenTussenstand(it) {
  const c = await kaartVan(it); const st = lopendStatus(it); const vandaag = isoDag(new Date());
  const ci = { datum: new Date().toISOString(), gedaan: null, score: null, notitie: "", ...((it.checkins || []).find((x) => isoDag(x.datum) === vandaag) || {}) };
  const render = () => {
    shell(`<div class="panel"><b>Gelukt vandaag?</b><div class="opts">${GEDAAN.map(([v, l]) => `<button data-g="${v}" class="${ci.gedaan === v ? "on" : ""}">${l}</button>`).join("")}</div></div>
      <div class="panel"><b>Hoe voel je je nu?</b><div class="hint">Mag je overslaan.</div>${scoreButtons(ci.score)}</div>
      <div class="panel"><b>Korte notitie</b><textarea id="tn" placeholder="Wat ging goed, wat niet?">${esc(ci.notitie)}</textarea></div>
      <button class="btn gold" id="ok">Tussenstand opslaan</button><button class="btn ghost" id="terug">Terug</button>`,
    { title: c.titel, sub: `tussenstand · dag ${Math.min(st.dag, st.totaal)} van ${st.totaal}`, nav: false });
    document.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => { ci.notitie = $("#tn").value; ci.gedaan = b.dataset.g; render(); }));
    document.querySelectorAll("[data-score]").forEach((b) => (b.onclick = () => { ci.notitie = $("#tn").value; ci.score = clampScore(b.dataset.score); render(); }));
    $("#ok").onclick = () => eenmalig(async () => {
      if (!ci.gedaan) return alert("Kies of het gelukt is.");
      ci.notitie = $("#tn").value.trim(); ci.datum = new Date().toISOString(); ci.dag = st.dag;
      it.checkins = (it.checkins || []).filter((x) => isoDag(x.datum) !== vandaag).concat(ci);
      await saveLopend(it); screenLopend(it);
    });
    $("#terug").onclick = () => screenLopend(it);
  };
  render();
}

// stap 3a: resultaat
async function screenNa(it) {
  const c = await kaartVan(it); const st = lopendStatus(it);
  shell(`<div class="panel"><b>Resultaat: hoe voel je je nu?</b><div class="hint">Startgevoel was een ${it.voor}.${st.meerdaags ? ` ${st.gedaanDagen} van ${st.totaal} dagen gedaan.` : ""}</div>${scoreButtons(null)}</div>
    <div class="panel"><b>Wat viel je op?</b><textarea id="not">${esc(it.notitie)}</textarea></div>
    <button class="btn ghost" id="terug">Terug naar de opdracht</button>`, { title: c.titel, sub: "stap 3 van 3 · resultaat", nav: false });
  $("#not").oninput = async () => { it.notitie = $("#not").value; await saveLopend(it); };
  $("#terug").onclick = async () => { it.stap = "bezig"; await saveLopend(it); screenLopend(it); };
  document.querySelectorAll("[data-score]").forEach((b) => (b.onclick = () => eenmalig(async () => {
    it.na = clampScore(b.dataset.score); it.notitie = $("#not").value; it.stap = "feedback"; await saveLopend(it); screenFeedback(it);
  })));
}

// stap 3b: oordeel en leren
async function screenFeedback(it) {
  const cards = await allCards(); const c = await kaartVan(it); const st = lopendStatus(it);
  const fb = { oordeel: null, redenen: new Set() };
  shell(`<div class="panel"><b>Was dit iets voor jou?</b>
      <div class="opts" id="oordeel">${[["top", "👍 Top"], ["oke", "👌 Oké"], ["niets", "👎 Niets voor mij"]].map(([v, l]) => `<button data-o="${v}">${l}</button>`).join("")}</div></div>
    <div class="panel"><b>Waarom?</b><div class="hint">Kies wat klopt. Deze feedback gebruikt de app om je kaarten en profiel aan te passen. Je dagboek blijft privé.</div>
      <div class="opts">${REDENEN.map(([v, l]) => `<button data-r="${v}">${l}</button>`).join("")}</div>
      <textarea id="waarom" placeholder="Of in je eigen woorden: dit is niets voor mij, want…" style="margin-top:10px"></textarea></div>
    <button class="btn gold" id="opslaan">Opslaan</button><button class="btn ghost" id="terug">Terug</button>`, { title: c.titel, sub: `voor ${it.voor} → na ${it.na}`, nav: false });
  document.querySelectorAll("[data-o]").forEach((b) => (b.onclick = () => {
    fb.oordeel = b.dataset.o; document.querySelectorAll("[data-o]").forEach((x) => x.classList.toggle("on", x === b));
    if (fb.oordeel === "niets" && !fb.redenen.size) document.querySelector('[data-r="niet_mijn_ding"]').click();
  }));
  document.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => {
    const r = b.dataset.r; fb.redenen.has(r) ? fb.redenen.delete(r) : fb.redenen.add(r); b.classList.toggle("on", fb.redenen.has(r));
  }));
  $("#terug").onclick = async () => { it.stap = "na"; await saveLopend(it); screenNa(it); };
  $("#opslaan").onclick = () => eenmalig(async () => {
    $("#opslaan").disabled = true;
    const tekst = $("#waarom").value.trim();
    const log = { nr: it.nr, cat: it.cat, titel: c.titel, voor: it.voor, na: it.na, notitie: [it.notitie, tekst].filter(Boolean).join("\n\n"),
      oordeel: fb.oordeel, redenen: [...fb.redenen], fotos: it.fotos || [], datum: new Date().toISOString(),
      start: it.start, dagen: st.totaal, checkins: it.checkins || [] };
    await DB.put("logs", log); tel("kaart-klaar");
    const { learned, wijzigingen } = verwerkFeedback(await getLearned(), c, { voor: it.voor, na: it.na, oordeel: fb.oordeel, redenen: [...fb.redenen], tekst }, cards);
    await kvSet("learned", learned); await delLopend(it.id);
    if (it.uitdaging) await setComfort(verwerkUitdaging(await getComfort(), it.uitdaging, fb.oordeel === "top" || (fb.oordeel === "oke" && it.na > it.voor), new Date(), standaardPlafond(await getProfiel())));
    const d = it.na - it.voor;
    const dagNu = await DB.get("dagboek", isoDag(new Date()));
    const omhoog = wijzigingen.filter((w) => w.naar > w.van), omlaag = wijzigingen.filter((w) => w.naar < w.van);
    shell(`<div class="center"><div style="font-size:46px">${d > 0 ? "🌟" : d === 0 ? "🌤️" : "🌧️"}</div>
      <div class="big ${d > 0 ? "up" : d < 0 ? "down" : ""}">${d > 0 ? "+" : ""}${d}</div>
      ${st.meerdaags ? `<p class="hint">${st.gedaanDagen} van ${st.totaal} dagen gedaan</p>` : ""}
      <p>${d > 0 ? "Dit deed je goed. Onthoud dit gevoel." : d === 0 ? "Gedaan is gedaan. Ook dat telt." : "Niet elke kaart raakt. Ook dat is informatie."}</p></div>
      ${wijzigingen.length || fb.redenen.size ? `<div class="panel"><b>Gelukspoor past zich aan</b>
        ${fb.redenen.has("niet_mijn_ding") ? `<p class="d">Deze kaart komt niet meer terug.</p>` : ""}
        ${omlaag.length ? `<p class="d">${omlaag.length} vergelijkbare kaart(en) lager gezet: ${omlaag.slice(0, 5).map((w) => esc(w.titel)).join(", ")}${omlaag.length > 5 ? "…" : ""}</p>` : ""}
        ${omhoog.length ? `<p class="d">${omhoog.length} vergelijkbare kaart(en) vaker: ${omhoog.slice(0, 5).map((w) => esc(w.titel)).join(", ")}${omhoog.length > 5 ? "…" : ""}</p>` : ""}
        ${fb.redenen.size ? `<p class="d">Meegenomen: ${[...fb.redenen].map((r) => REDENEN.find((x) => x[0] === r)[1].toLowerCase()).join(", ")}.</p>` : ""}</div>` : ""}
      ${dagNu?.stemming ? "" : `<div class="panel"><b>En hoe is je dag tot nu toe?</b>${smileyRow(null)}<div class="hint">Komt in je dagboek, bij deze kaart.</div></div>`}
      <button class="btn gold" id="ok">Opgeslagen in je logboek</button>`, { title: "Uitgecheckt", sub: c.titel, nav: false });
    bindSmileys(async (v) => { await bewaarDag({ dag: isoDag(new Date()), notitie: "", fotos: [], ...(dagNu || {}), stemming: v });
      document.querySelectorAll("[data-smiley]").forEach((x) => x.classList.toggle("on", +x.dataset.smiley === v)); });
    $("#ok").onclick = () => { tab = "kaarten"; route(); };
  });
}

// ---------- 1-minuut check (WHO-5) ----------
const WHO5 = ["Ik voelde me opgewekt en in een goed humeur", "Ik voelde me rustig en ontspannen", "Ik voelde me actief en energiek",
  "Ik werd fris en uitgerust wakker", "Mijn dagelijks leven was gevuld met dingen die me interesseren"];
const WHO5_OPT = [[5, "De hele tijd"], [4, "Meestal"], [3, "Meer dan de helft"], [2, "Minder dan de helft"], [1, "Af en toe"], [0, "Nooit"]];
function screenCheck() {
  const ant = [];
  const stap = () => {
    if (ant.length === 5) return klaar();
    shell(`<div class="panel"><div class="hint">Afgelopen 2 weken · ${ant.length + 1}/5</div><b>${WHO5[ant.length]}</b>
      <div class="opts" style="flex-direction:column">${WHO5_OPT.map(([v, l]) => `<button data-w="${v}">${l}</button>`).join("")}</div></div>`, { title: "1-minuut check", sub: "WHO-5 welzijnsindex", nav: false });
    document.querySelectorAll("[data-w]").forEach((b) => (b.onclick = () => { ant.push(+b.dataset.w); stap(); }));
  };
  const klaar = async () => {
    const who5 = ant.reduce((a, b) => a + b, 0) * 4; const met = await getMetingen(); const prof = await getProfiel();
    const vorige = [prof && { datum: prof.datum, who5: prof.scores.who5 }, ...met].filter(Boolean).sort((a, b) => a.datum.localeCompare(b.datum)).pop();
    met.push({ datum: new Date().toISOString(), who5 }); await kvSet("metingen", met);
    const opb = opbouwActief(prof, met);
    shell(`<div class="center"><div class="big">${who5}</div><p class="hint">van de 100</p>
      ${vorige ? `<p>${who5 > vorige.who5 ? `🌟 ${who5 - vorige.who5} punten hoger dan vorige keer.` : who5 < vorige.who5 ? `${vorige.who5 - who5} punten lager dan vorige keer. Kleine kaarten helpen dan het meest.` : "Gelijk aan vorige keer."}</p>` : ""}
      <p class="hint">${who5 <= 28 ? "Dit is laag. Bespreek het met je huisarts; dat helpt echt." : who5 < 50 ? "Verlaagd welzijn." : "Goed welzijn."} ${opb ? "Kaarten staan in opbouwmodus." : prof?.vlaggen?.opbouw ? "Opbouwmodus is uit: je mag weer groter." : ""}</p></div>
      <button class="btn gold" id="ok">Klaar</button>`, { title: "1-minuut check", sub: "opgeslagen", nav: false });
    $("#ok").onclick = route;
  };
  stap();
}

// ---------- dagboek (privé; de engine ziet alleen het stemmingsgetal) ----------
const smileyRow = (sel) => `<div class="smileys">${SMILEYS.map(([v, e, l]) => `<button data-smiley="${v}" class="${sel === v ? "on" : ""}" aria-label="${l}"><span>${e}</span><small>${l}</small></button>`).join("")}</div>`;
const bindSmileys = (fn) => document.querySelectorAll("[data-smiley]").forEach((b) => (b.onclick = () => eenmalig(() => fn(+b.dataset.smiley))));
const bewaarDag = (d) => (d.stemming || d.notitie?.trim() || d.fotos?.length ? DB.put("dagboek", d) : DB.del("dagboek", d.dag));
const fmtDag = (dag) => new Date(dag + "T12:00:00").toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short" });
const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
let kalMaand = null;

// ---------- voorstel van de app: profiel aanpassen, jij beslist ----------
async function getSuggestie() { return profielSuggestie(await getEffect(), await DB.all("logs"), await kvGet("suggesties", [])); }
function suggestiePanel(sg) {
  if (!sg) return "";
  const naam = catInfo(sg.cat)?.naam || sg.cat, w = String(Math.abs(sg.waarde)).replace(".", ",");
  const reden = sg.bron === "stemming"
    ? `Op dagen met een kaart uit ${naam} was je dag gemiddeld ${w} smiley ${sg.waarde > 0 ? "beter" : "minder"} dan normaal (${sg.n} keer).`
    : `Na kaarten uit ${naam} voelde je je gemiddeld ${sg.waarde > 0 ? "beter" : "minder"} dan ervoor (${sg.n} keer).`;
  return `<div class="panel" style="border-left:6px solid ${STYLE[sg.cat]?.kleur || "var(--gold)"}"><b>💡 Voorstel</b>
    <p style="margin:6px 0">${esc(reden)}</p><p style="margin:0 0 6px"><b>${sg.richting === "vaker" ? `Vaker ${esc(naam)}-kaarten trekken?` : `Minder vaak ${esc(naam)}-kaarten trekken?`}</b></p>
    <button class="btn" id="sg-ja">${sg.richting === "vaker" ? "Ja, vaker" : "Ja, minder vaak"}</button><button class="btn ghost" id="sg-nee">Nee, laat zo</button>
    <div class="hint">Je kunt dit altijd terugdraaien bij Meer → Beheer.</div></div>`;
}
function bindSuggestie(sg, terug) {
  if (!sg || !$("#sg-ja")) return;
  const kies = (keuze) => eenmalig(async () => {
    if (keuze === "ja") await kvSet("learned", pasSuggestieToe(await getLearned(), sg));
    await kvSet("suggesties", [...(await kvGet("suggesties", [])), { cat: sg.cat, richting: sg.richting, keuze, datum: new Date().toISOString() }].slice(-100));
    terug();
  });
  $("#sg-ja").onclick = () => kies("ja"); $("#sg-nee").onclick = () => kies("nee");
}

async function screenDagboek() {
  const nu = new Date(); kalMaand ??= { j: nu.getFullYear(), m: nu.getMonth() };
  const [alle, logs, lopend] = [await DB.all("dagboek"), await DB.all("logs"), await getLopend()];
  const stem = stemmingen(alle), vandaag = isoDag(nu);
  const weken = maandKalender(kalMaand.j, kalMaand.m, stem);
  const kaartDag = new Set(logs.map((l) => isoDag(l.datum)));
  const recent = [...alle].sort((a, b) => b.dag.localeCompare(a.dag)).slice(0, 7);
  const kVandaag = kaartenOpDag(vandaag, logs, lopend);
  shell(`<div class="panel"><b>Vandaag · ${fmtDag(vandaag)}</b>${smileyRow(stem[vandaag] ?? null)}
      ${kVandaag.map(kaartRegel).join("")}
      <button class="btn ghost" id="vandaag">✏️ Notitie of foto toevoegen</button></div>
    <div class="panel"><div style="display:flex;justify-content:space-between;align-items:center">
        <button class="btn ghost small" id="vorige">‹</button><b>${MAANDEN[kalMaand.m]} ${kalMaand.j}</b><button class="btn ghost small" id="volgende">›</button></div>
      <div class="kal"><span>ma</span><span>di</span><span>wo</span><span>do</span><span>vr</span><span>za</span><span>zo</span>
        ${weken.flat().map((c) => !c ? "<i></i>" : `<button data-dag="${c.dag}" class="${c.dag === vandaag ? "nu" : ""}" style="${c.stemming ? `background:${STEMKLEUR[c.stemming]};color:#fff` : ""}" ${c.dag > vandaag ? "disabled" : ""}>
          ${c.stemming ? smiley(c.stemming) : c.d}${kaartDag.has(c.dag) ? "<em>•</em>" : ""}</button>`).join("")}</div>
      <div class="hint" style="margin-top:8px">• = kaart afgerond. Tik een dag om terug te kijken of aan te vullen.</div></div>
    ${recent.length ? `<div class="panel"><b>Laatste dagen</b>${recent.map((d) => `<div class="log" data-dag="${d.dag}" style="margin-top:10px">
      <div class="dot" style="background:${d.stemming ? STEMKLEUR[d.stemming] + "33" : "#eee"}">${smiley(d.stemming) || "✎"}</div>
      <div><b>${fmtDag(d.dag)}</b><div class="d">${esc((d.notitie || "").slice(0, 70))}${(d.notitie || "").length > 70 ? "…" : ""}${d.fotos?.length ? ` 📷 ${d.fotos.length}` : ""}</div></div></div>`).join("")}</div>` : ""}
    <button class="btn ghost" id="logboek">🃏 Alle beleefde kaarten (${logs.length})</button>
    <div class="hint center">🔒 Je dagboek staat alleen op deze telefoon. De app gebruikt alleen je smiley om kaarten te kiezen, nooit je notities.</div>`,
  { title: "Dagboek", sub: "hoe gaat het met je" });
  bindSmileys(async (v) => { const d = (await DB.get("dagboek", vandaag)) || { dag: vandaag, notitie: "", fotos: [] }; await bewaarDag({ ...d, stemming: v }); screenDagboek(); });
  $("#vandaag").onclick = () => screenDag(vandaag);
  $("#logboek").onclick = () => { tab = "logboek"; route(); };
  const schuif = (n) => { const d = new Date(kalMaand.j, kalMaand.m + n, 1); kalMaand = { j: d.getFullYear(), m: d.getMonth() }; screenDagboek(); };
  $("#vorige").onclick = () => schuif(-1); $("#volgende").onclick = () => schuif(1);
  document.querySelectorAll("[data-dag]").forEach((b) => (b.onclick = () => screenDag(b.dataset.dag)));
  bindKaartRegels(logs, lopend);
}

const kaartRegel = (k) => `<div class="log" data-kaart="${k.soort}:${k.id}" style="margin-top:10px"><div class="dot" style="background:${(STYLE[k.cat]?.kleur || "#888")}22">${STYLE[k.cat]?.icoon || "✦"}</div>
  <div><b>${esc(k.titel)}</b><div class="d">${k.soort === "af" ? `voor ${k.voor} → na ${k.na}${k.oordeel ? " · " + { top: "👍 top", oke: "👌 oké", niets: "👎 niets voor mij" }[k.oordeel] : ""}` : `bezig · startgevoel ${k.voor}`}</div></div><span class="delta">›</span></div>`;
const bindKaartRegels = (logs, lopend) => document.querySelectorAll("[data-kaart]").forEach((b) => (b.onclick = () => {
  const [soort, id] = b.dataset.kaart.split(":");
  if (soort === "af") screenLogDetail(logs.find((l) => String(l.id) === id)); else openLopend(lopend.find((x) => x.id === id));
}));

async function screenDag(dag) {
  const [logs, lopend] = [await DB.all("logs"), await getLopend()];
  const d = (await DB.get("dagboek", dag)) || { dag, stemming: null, notitie: "", fotos: [] };
  const kaarten = kaartenOpDag(dag, logs, lopend);
  shell(`<div class="panel"><b>Hoe was je dag?</b>${smileyRow(d.stemming)}</div>
    ${kaarten.length ? `<div class="panel"><b>Kaarten deze dag</b>${kaarten.map(kaartRegel).join("")}</div>` : ""}
    <div class="panel"><b>Dagboek</b> <span class="hint">🔒 alleen voor jou</span><textarea id="dn" placeholder="Wat gebeurde er, wat voelde je, waar ben je dankbaar voor?">${esc(d.notitie)}</textarea>
      <div class="thumbs">${(d.fotos || []).map((f, i) => `<img src="${blobUrl(f)}" data-fdel="${i}" alt="">`).join("")}</div>
      <label class="btn ghost" style="text-align:center">📷 Foto toevoegen<input id="df" type="file" accept="image/*" hidden></label></div>
    <button class="btn gold" id="klaar">Klaar</button>
    ${d.stemming || d.notitie || d.fotos?.length ? `<button class="btn ghost" id="wis" style="color:#C62828">Dag wissen</button>` : ""}`,
  { title: fmtDag(dag), sub: "dagboek", nav: false });
  let t; const save = async () => { d.notitie = $("#dn").value; await bewaarDag(d); };
  $("#dn").oninput = () => { clearTimeout(t); t = setTimeout(save, 400); };
  bindSmileys(async (v) => { d.notitie = $("#dn").value; d.stemming = d.stemming === v ? null : v; await bewaarDag(d); screenDag(dag); });
  $("#df").onchange = async (e) => { d.notitie = $("#dn").value; for (const f of e.target.files) (d.fotos ||= []).push(await resizePhoto(f)); await bewaarDag(d); screenDag(dag); };
  document.querySelectorAll("[data-fdel]").forEach((im) => (im.onclick = async () => { if (confirm("Foto verwijderen?")) { d.notitie = $("#dn").value; d.fotos.splice(+im.dataset.fdel, 1); await bewaarDag(d); screenDag(dag); } }));
  $("#klaar").onclick = async () => { clearTimeout(t); await save(); tab = "dagboek"; route(); };
  if ($("#wis")) $("#wis").onclick = async () => { if (confirm("Alles van deze dag wissen? Je kaarten blijven in het logboek.")) { await DB.del("dagboek", dag); tab = "dagboek"; route(); } };
  bindKaartRegels(logs, lopend);
}

// ---------- logboek ----------
async function screenLogboek() {
  const logs = (await DB.all("logs")).sort((x, y) => y.datum.localeCompare(x.datum));
  shell(logs.length ? logs.map((l) => {
    const d = l.na - l.voor; const st = STYLE[l.cat];
    return `<div class="panel log" data-log="${l.id}"><div class="dot" style="background:${st.kleur}22">${st.icoon}</div>
      <div><b>${esc(l.titel)}</b><div class="d">${fmtDate(l.datum)} · ${l.voor} → ${l.na}${l.fotos?.length ? ` · 📷 ${l.fotos.length}` : ""}</div></div>
      <span class="delta ${d > 0 ? "up" : d < 0 ? "down" : ""}">${d > 0 ? "+" : ""}${d}</span></div>`;
  }).join("") : `<div class="panel hint">Nog leeg. Je eerste kaart wacht op het tabblad Kaarten.</div>`,
  { title: "Logboek", sub: `${logs.length} kaarten beleefd` });

  document.querySelectorAll("[data-log]").forEach((b) => (b.onclick = () => screenLogDetail(logs.find((l) => l.id === +b.dataset.log))));
}

function screenLogDetail(l) {
  const st = STYLE[l.cat];
  shell(`<div class="panel" style="border-left:6px solid ${st.kleur}"><div class="hint">${st.icoon} ${esc(catInfo(l.cat).naam)} · ${fmtDate(l.datum)}</div>
      <p><b>Voor ${l.voor} → na ${l.na}</b>${l.dagen > 1 ? ` · ${l.dagen} dagen` : ""}</p>
      ${l.oordeel ? `<p class="d">Oordeel: ${{ top: "👍 top", oke: "👌 oké", niets: "👎 niets voor mij" }[l.oordeel]}${l.redenen?.length ? " · " + l.redenen.map((r) => REDENEN.find((x) => x[0] === r)?.[1].toLowerCase()).join(", ") : ""}</p>` : ""}
      ${(l.checkins || []).length ? `<p style="margin-bottom:0"><b>Tussenstanden</b></p>${l.checkins.map((x) => `<div class="d" style="margin-top:4px">${fmtDate(x.datum)} · ${GEDAAN.find((g) => g[0] === x.gedaan)?.[1] || ""}${x.score ? ` · gevoel ${x.score}` : ""}${x.notitie ? ` · ${esc(x.notitie)}` : ""}</div>`).join("")}` : ""}
      ${l.notitie ? `<p style="white-space:pre-wrap">${esc(l.notitie)}</p>` : ""}
      ${(l.fotos || []).map((f) => `<img class="photo-full" src="${blobUrl(f)}" alt="">`).join("")}</div>
    <button class="btn ghost" id="terug">Terug</button><button class="btn ghost" id="del" style="color:#C62828">Verwijder</button>`,
  { title: l.titel, sub: "uit je logboek" });
  $("#terug").onclick = route;
  $("#del").onclick = async () => { if (confirm("Deze herinnering verwijderen?")) { await DB.del("logs", l.id); route(); } };
}

// ---------- inzicht ----------
async function screenInzicht() {
  const logs = await DB.all("logs"); const stats = categoryStats(logs);
  const max = Math.max(1, ...stats.map((s) => Math.abs(s.avgDelta)));
  const top = stats.filter((s) => s.avgDelta > 0).slice(0, 3);
  const prof = await getProfiel(), met = await getMetingen();
  const trend = [prof && { datum: prof.datum, who5: prof.scores.who5 }, ...met].filter(Boolean).sort((a, b) => a.datum.localeCompare(b.datum));
  const trendHtml = trend.length ? `<div class="panel"><b>Welzijn (WHO-5) door de tijd</b>${trend.map((t) => `<div style="margin-top:8px;font-size:14px">${fmtDate(t.datum)} <b style="float:right">${t.who5}</b>
    <div class="bar"><i style="width:${t.who5}%;background:${t.who5 <= 28 ? "#C62828" : t.who5 < 50 ? "#D99A00" : "#2E7D32"}"></i></div></div>`).join("")}</div>` : "";
  const eff = await getEffect(), stem = await getStem(); const tf = topFlop(eff); const wk = weekTerugblik(stem, logs);
  const effCats = Object.entries(eff.perCat).sort((a, b) => b[1].effect - a[1].effect);
  const pm = (x) => (x > 0 ? "+" : "") + x;
  const kaartLijst = (l) => l.map((k) => `<div class="d" style="margin-top:6px">${STYLE[k.cat]?.icoon || "✦"} ${esc(k.titel)} <b style="float:right" class="${k.score > 0 ? "up" : "down"}">${k.niets ? "👎" : pm(k.score)}</b></div>`).join("");
  const sg = await getSuggestie();
  shell(`${suggestiePanel(sg)}<div class="panel"><b>Afgelopen week</b>
      ${wk.ingevuld ? `<p style="margin:6px 0">Gemiddelde stemming <b>${smiley(Math.round(wk.gemiddeld))} ${wk.gemiddeld}</b>${wk.vorige != null ? ` <span class="hint">(vorige week ${wk.vorige})</span>` : ""}</p>` : `<p class="hint">Vul je dagboek in om je week te zien.</p>`}
      <p class="d">${wk.kaarten} kaart${wk.kaarten === 1 ? "" : "en"} uit ${wk.cats} categorie${wk.cats === 1 ? "" : "ën"}${wk.besteDag ? ` · beste dag: ${fmtDag(wk.besteDag)}` : ""}</p>
      ${wk.besteKaart ? `<p class="d">Meeste effect: ${esc(wk.besteKaart.titel)} (${pm(wk.besteKaart.delta)})</p>` : ""}</div>
    ${eff.dagen ? `<div class="panel"><b>Effect op je dagstemming</b><div class="hint">Stemming op kaartdagen vergeleken met je gewone dag (${eff.basis}).${eff.dagen < MIN_DAGEN ? ` Na ${MIN_DAGEN} dagen dagboek gaat de app dit meenemen bij het kiezen.` : " De app neemt dit mee bij het kiezen."}</div>
      ${effCats.map(([c, v]) => `<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:14px"><span>${STYLE[c].icoon} ${esc(catInfo(c).naam)} <span class="hint">(${v.n}x)</span></span>
        <b class="${v.effect > 0 ? "up" : v.effect < 0 ? "down" : ""}">${pm(v.effect)}</b></div>`).join("") || `<p class="hint">Nog geen kaartdagen met een smiley.</p>`}</div>` : ""}
    ${tf.top.length || tf.flop.length ? `<div class="panel">${tf.top.length ? `<b>Top-kaarten</b>${kaartLijst(tf.top)}` : ""}
      ${tf.flop.length ? `<p style="margin:12px 0 0"><b>Werkte minder</b></p>${kaartLijst(tf.flop)}` : ""}</div>` : ""}
    ${trendHtml}
    ${logs.length < 8 ? `<div class="panel hint">Na een kaart of 8 tot 10 wordt dit betrouwbaar. Blijf mixen.</div>` : ""}
    ${top.length ? `<div class="panel"><b>Hier word jij blij van</b>${top.map((s) => `<p style="margin:8px 0 0">${STYLE[s.cat].icoon} ${esc(catInfo(s.cat).naam)}: gemiddeld <b class="up">+${s.avgDelta}</b></p>`).join("")}
      <div class="hint" style="margin-top:8px">Doe hier meer van.</div></div>` : ""}
    <div class="panel"><b>Verschil voor → na per categorie</b>
      ${stats.length ? stats.map((s) => `<div style="margin-top:12px"><div style="display:flex;justify-content:space-between;font-size:14px">
        <span>${STYLE[s.cat].icoon} ${esc(catInfo(s.cat).naam)} <span class="hint">(${s.n}x)</span></span>
        <b class="${s.avgDelta > 0 ? "up" : s.avgDelta < 0 ? "down" : ""}">${s.avgDelta > 0 ? "+" : ""}${s.avgDelta}</b></div>
        <div class="bar"><i style="width:${(100 * Math.abs(s.avgDelta)) / max}%;background:${STYLE[s.cat].kleur}"></i></div></div>`).join("") : `<div class="hint">Nog geen gegevens.</div>`}
    </div>`, { title: "Inzicht", sub: "wat werkt voor jou" });
  bindSuggestie(sg, screenInzicht);
}

// ---------- meer ----------
// ---------- uitleg en herinneringen ----------
function screenUitleg() {
  shell(UITLEG.map((s, i) => `<details class="panel"${i === 0 ? " open" : ""}><summary>${s.titel}</summary>${s.html}</details>`).join("") +
    `<button class="btn gold" id="uitleg-ok">Begrepen</button>`, { title: "Uitleg", sub: "zo werkt het", nav: false });
  $("#uitleg-ok").onclick = async () => { await kvSet("uitlegGezien", true); route(); };
}
async function bannersHtml() {
  const [gezien, logs, laatste] = [await kvGet("uitlegGezien", false), await DB.all("logs"), await kvGet("laatsteBackup", null)];
  return (gezien ? "" : `<div class="panel" style="border-left:6px solid var(--gold)"><b>Nieuw hier?</b><p class="hint" style="margin:6px 0">Lees in 2 minuten hoe het werkt.</p><button class="btn ghost" id="b-uitleg">Uitleg lezen</button></div>`)
    + (backupNodig(logs.length, laatste) ? `<div class="panel" style="border-left:6px solid var(--gold)"><b>Tijd voor een back-up</b><p class="hint" style="margin:6px 0">${laatste ? "Je laatste back-up is meer dan een maand oud." : "Je hebt nog geen back-up."} Alles staat alleen op deze telefoon.</p><button class="btn ghost" id="b-backup">Back-up downloaden</button></div>` : "");
}
function bindBanners() {
  if ($("#b-uitleg")) $("#b-uitleg").onclick = screenUitleg;
  if ($("#b-backup")) $("#b-backup").onclick = async () => { await exportBackup(); route(); };
}

async function screenMeer() {
  const prof = await getProfiel();
  const custom = (await DB.all("custom")).filter((c) => c.nr < 2000);
  shell(`
    <div class="panel" style="display:flex;justify-content:space-between;align-items:center"><b>🌐 Taal</b>${taalKeuzeHtml()}</div>
    <button class="btn" id="uitleg">📖 Uitleg: zo werkt Gelukspoor</button>
    <button class="btn ghost" id="beheer">⚙️ Beheer: profiel en deck</button>
${prof?.modus === "kort" ? `<a class="btn gold" style="text-align:center;text-decoration:none" href="vragenlijst.html?aanvullen">⚡ Snelle vragenlijst aanvullen tot volledig</a>` : ""}
    <a class="btn ghost" style="text-align:center;text-decoration:none" href="vragenlijst.html">📝 Vragenlijst (opnieuw) doen</a>
    <div class="panel"><b>💛 Eigen kaart toevoegen</b>
      <label class="l">Titel</label><input type="text" id="t">
      <label class="l">Opdracht</label><textarea id="o"></textarea>
      <label class="l">Duur</label><input type="text" id="du" placeholder="bijv. 1 uur">
      <label class="l">Budget</label><input type="text" id="bu" placeholder="gratis">
      <label class="l">Nodig</label><input type="text" id="no" placeholder="-">
      <button class="btn gold" id="add">Toevoegen</button>
      ${custom.map((c) => `<div class="log" style="margin-top:10px"><div class="dot" style="background:#B08D2E22">💛</div><div><b>${esc(c.titel)}</b></div>
        <button class="btn ghost small delta" data-delc="${c.nr}">✕</button></div>`).join("")}</div>
    <div class="panel"><b>Back-up</b><div class="hint">Je gegevens staan alleen op deze telefoon. Maak af en toe een back-up, inclusief foto's.</div>
      <button class="btn ghost" id="exp">⬇️ Back-up downloaden</button>
      <label class="btn ghost" style="text-align:center">⬆️ Back-up terugzetten<input id="imp" type="file" accept="application/json" hidden></label></div>
    <div class="panel"><b>Steun nodig?</b><p class="hint" style="margin:6px 0 0">Blijft het somber? Praat met je huisarts (POH-GGZ).
      Donkere gedachten? ${hulpTekst()}</p></div>
    ${doneerHtml((await DB.all("logs")).length)}`,
  { title: "Meer", sub: "eigen kaarten en back-up" });
  $("#add").onclick = async () => {
    const t = $("#t").value.trim(), o = $("#o").value.trim();
    if (!t || !o) return alert("Vul minimaal titel en opdracht in.");
    const nr = Math.max(1000, ...custom.map((c) => c.nr)) + 1;
    await DB.put("custom", { nr, cat: "E", titel: t, opdracht: o, duur: $("#du").value || "-", budget: $("#bu").value || "-", nodig: $("#no").value || "-" });
    route();
  };
  document.querySelectorAll("[data-delc]").forEach((b) => (b.onclick = async () => { if (confirm("Verwijderen?")) { await DB.del("custom", +b.dataset.delc); route(); } }));
  $("#exp").onclick = exportBackup;
  $("#beheer").onclick = screenBeheer;
  koppelTaalKeuze(); $("#uitleg").onclick = screenUitleg;
  $("#imp").onchange = (e) => importBackup(e.target.files[0]);
}

const toDataUrl = (b) => new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
async function exportBackup() {
  const logs = await DB.all("logs");
  for (const l of logs) l.fotos = await Promise.all((l.fotos || []).map(toDataUrl));
  const data = { app: "gelukspoor", versie: 1, datum: new Date().toISOString(), logs, custom: await DB.all("custom"), parked: await kvGet("parked", []),
    profiel: await getProfiel(), learned: await getLearned(), metingen: await getMetingen(), profielen: await kvGet("profielen", []), suggesties: await kvGet("suggesties", []), comfort: await kvGet("comfort", null),
    lopend: await Promise.all((await getLopend()).map(async (it) => ({ ...it, fotos: await Promise.all((it.fotos || []).map(toDataUrl)) }))),
    dagboek: await Promise.all((await DB.all("dagboek")).map(async (d) => ({ ...d, fotos: await Promise.all((d.fotos || []).map(toDataUrl)) }))) };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
  a.download = `gelukspoor-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  await kvSet("laatsteBackup", new Date().toISOString());
}
async function importBackup(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!validBackup(data)) throw new Error("geen Gelukspoor-back-up");
    if (!confirm(`Back-up met ${data.logs.length} logs terugzetten? Huidige gegevens worden vervangen.`)) return;
    await DB.clear("logs"); await DB.clear("custom");
    for (const l of data.logs) { l.fotos = await Promise.all((l.fotos || []).map((u) => fetch(u).then((r) => r.blob()))); await DB.put("logs", l); }
    for (const c of data.custom) await DB.put("custom", c);
    await kvSet("parked", data.parked || []);
    for (const k of ["profiel", "learned", "metingen", "profielen", "suggesties", "comfort"]) if (data[k] != null) await kvSet(k, data[k]);
    if (Array.isArray(data.dagboek)) { await DB.clear("dagboek"); for (const d of data.dagboek) await DB.put("dagboek", { ...d, fotos: await Promise.all((d.fotos || []).map((u) => fetch(u).then((r) => r.blob()))) }); }
    if (Array.isArray(data.lopend)) await kvSet("lopend", await Promise.all(data.lopend.map(async (it) => ({ ...it, fotos: await Promise.all((it.fotos || []).map((u) => fetch(u).then((r) => r.blob()))) }))));
    alert("Back-up teruggezet."); route();
  } catch (e) { alert("Terugzetten mislukt: " + e.message); }
}

// ---------- beheer ----------
async function screenBeheer() {
  const [prof, learned, deck, cards, sugg, comfort] = [await getProfiel(), await getLearned(), await getDeck(), await allCards(), await kvGet("suggesties", []), await getComfort()];
  const aangenomen = sugg.map((x, i) => ({ ...x, i })).filter((x) => x.keuze === "ja").reverse();
  const byNr = Object.fromEntries(cards.map((c) => [c.nr, c]));
  const tags = Object.entries(learned.tag || {}).sort((a, b) => b[1] - a[1]);
  const top = deck.items.filter((x) => x.w > 0).slice(0, 8), bank = deck.items.filter((x) => x.w > 0 && x.w < 0.35);
  shell(`
    <div class="panel"><b>Profiel</b>${prof ? `<p class="d">Van ${fmtDate(prof.datum)}</p><p style="font-size:15px">${esc(prof.samenvatting.gevoel)}</p>
      <p style="font-size:15px">${esc(prof.samenvatting.behoefte)} Doel: ${esc(prof.samenvatting.doel)}.</p>` : `<p class="hint">Nog geen profiel.</p>`}
      ${prof ? `<label class="l">Jouw profielcode</label><textarea id="mijncode" readonly style="font-size:13px;min-height:70px">${esc(naarCode(prof))}</textarea>
      <button class="btn ghost" id="kopieer-code">Kopieer mijn profielcode</button>` : ""}
      <label class="l">Profielcode plakken</label><textarea id="code" placeholder="GS-PROFIEL-1:…"></textarea>
      <button class="btn" id="imp-prof">Profiel invoeren en deck bouwen</button></div>
    <div class="panel"><b>Jouw deck</b><p class="d">${deck.actief} actieve kaarten${deck.opbouw ? " · opbouwmodus aan" : ""} · ${(learned.retired || []).length} uitgezet</p>
      <p style="margin:10px 0 4px"><b>Grootste kans</b></p>${top.map((x) => `<div class="d">${STYLE[x.card.cat].icoon} ${esc(x.card.titel)} <span style="float:right">${x.w.toFixed(2)}</span></div>`).join("")}
      ${bank.length ? `<p style="margin:10px 0 4px"><b>Reservebank</b> <span class="hint">(komt zelden)</span></p>${bank.slice(0, 10).map((x) => `<div class="d">${esc(x.card.titel)}</div>`).join("")}` : ""}
      ${(learned.retired || []).length ? `<p style="margin:10px 0 4px"><b>Uitgezet</b></p>${learned.retired.map((n) => `<div class="log" style="margin:4px 0"><div class="d">${esc(byNr[n]?.titel || "#" + n)}</div>
        <button class="btn ghost small delta" data-terug="${n}">Terugzetten</button></div>`).join("")}` : ""}</div>
    <div class="panel"><b>Comfortzone</b><p class="d">${["", "Rustig", "Tot wat spannender", "Alles, ook bijzondere kaarten"][deck.maxNiveau]}${inComfortWeek(comfort) ? " · eerste week" : ""}</p>
      <button class="btn ghost" id="grens-opnieuw">Grens-check opnieuw doen</button></div>
    <div class="panel"><b>Wat Gelukspoor over je geleerd heeft</b>${tags.length ? `
      <p class="d" style="margin-top:6px">Meer van: ${tags.filter(([, v]) => v > 1.05).slice(0, 6).map(([t]) => esc(tagLabel(t))).join(", ") || "-"}</p>
      <p class="d">Minder van: ${tags.filter(([, v]) => v < 0.95).slice(-6).reverse().map(([t]) => esc(tagLabel(t))).join(", ") || "-"}</p>` : `<p class="hint">Nog niets. Beoordeel na elke kaart, dan leert de app.</p>`}</div>
    ${aangenomen.length ? `<div class="panel"><b>Voorstellen die je aannam</b>${aangenomen.map((x) => `<div class="log" style="margin:6px 0"><div class="d">${fmtDate(x.datum)} · ${x.richting === "vaker" ? "vaker" : "minder vaak"} ${esc(catInfo(x.cat)?.naam || x.cat)}</div>
      <button class="btn ghost small delta" data-sgterug="${x.i}">Terugdraaien</button></div>`).join("")}</div>` : ""}
    <button class="btn ghost" id="reset-leren" style="color:#C62828">Geleerde voorkeuren wissen</button>`, { title: "Beheer", sub: "profiel en deck" });
  if ($("#kopieer-code")) $("#kopieer-code").onclick = async () => {
    const b = $("#kopieer-code");
    try { await navigator.clipboard.writeText($("#mijncode").value); b.textContent = "Gekopieerd ✓"; }
    catch { $("#mijncode").select(); b.textContent = "Selecteer en kopieer de code hierboven"; }
  };
  $("#grens-opnieuw").onclick = screenGrens;
  $("#imp-prof").onclick = async () => { try { const p = await importProfiel($("#code").value); screenDeckGebouwd(p); } catch (e) { alert(e.message); } };
  document.querySelectorAll("[data-terug]").forEach((b) => (b.onclick = async () => {
    const L = await getLearned(); L.retired = (L.retired || []).filter((n) => n !== +b.dataset.terug); await kvSet("learned", L); screenBeheer();
  }));
  document.querySelectorAll("[data-sgterug]").forEach((b) => (b.onclick = () => eenmalig(async () => {
    const lijst = await kvGet("suggesties", []); const x = lijst[+b.dataset.sgterug]; if (!x) return;
    await kvSet("learned", draaiSuggestieTerug(await getLearned(), x)); x.keuze = "teruggedraaid"; x.terug = new Date().toISOString();
    await kvSet("suggesties", lijst); screenBeheer();
  })));
  $("#reset-leren").onclick = async () => { if (confirm("Alles wat de app geleerd heeft wissen? Je logboek blijft.")) { await kvSet("learned", {}); screenBeheer(); } };
}

async function startup() {
  const L = await getLearned();
  if ((L.retired || []).length) await kvSet("parked", (await kvGet("parked", [])).filter((n) => !L.retired.includes(n)));
  const pending = await kvGet("profiel-nieuw", null);
  if (pending) {
    await DB.del("kv", "profiel-nieuw");
    try { return screenDeckGebouwd(await bewaarProfiel(pending)); } catch (e) { alert("Profiel invoeren mislukt: " + e.message); }
  }
  route();
}

// Chrome 'Desktopsite' negeert de viewport: dan zelf inzoomen tot telefoonbreedte
function fixScale() {
  const sw = screen.width;
  if (matchMedia("(pointer:coarse)").matches && sw && innerWidth > sw * 1.3) document.documentElement.style.zoom = (innerWidth / sw).toFixed(3);
}
fixScale();

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
navigator.storage?.persist?.();
startup();
