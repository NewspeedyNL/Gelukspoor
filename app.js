import { CATS, CARDS } from "./cards.js";
import { STYLE, VRAGEN, DEFAULT_CTX, pickForMoment, categoryStats, catsThisWeek, progress, clampScore, validBackup } from "./logic.js";

// ---------- opslag (IndexedDB) ----------
const DB = (() => {
  let dbp;
  const open = () => (dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open("lichtpuntjes", 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore("logs", { keyPath: "id", autoIncrement: true });
      d.createObjectStore("custom", { keyPath: "nr" });
      d.createObjectStore("kv");
    };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = async (store, mode, fn) => {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode); const s = t.objectStore(store);
      const q = fn(s); t.oncomplete = () => res(q?.result); t.onerror = () => rej(t.error);
    });
  };
  return {
    all: (s) => tx(s, "readonly", (st) => st.getAll()),
    put: (s, v, k) => tx(s, "readwrite", (st) => (k === undefined ? st.put(v) : st.put(v, k))),
    del: (s, k) => tx(s, "readwrite", (st) => st.delete(k)),
    get: (s, k) => tx(s, "readonly", (st) => st.get(k)),
    clear: (s) => tx(s, "readwrite", (st) => st.clear()),
  };
})();

const kvGet = async (k, d) => (await DB.get("kv", k)) ?? d;
const kvSet = (k, v) => DB.put("kv", v, k);

// ---------- helpers ----------
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const catInfo = (id) => (id === "E" ? { id: "E", naam: "Eigen lichtpuntje", sub: "Wat jij ontdekt hebt" } : CATS.find((c) => c.id === id));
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

// ---------- weergave ----------
let tab = "kaarten";
function shell(html, { title = "Lichtpuntjes", sub = "kleine stappen terug naar wat je blij maakt", nav = true } = {}) {
  freeUrls();
  $("#app").innerHTML = `
  <header class="top"><span class="spark" style="top:14px;right:40px">✦</span><span class="spark" style="top:44px;right:90px;font-size:8px">✦</span>
    <h1>${esc(title)}</h1><p>${esc(sub)}</p></header>
  <main class="fade">${html}</main>
  ${nav ? `<nav class="bottom">${[["kaarten", "🃏", "Kaarten"], ["logboek", "📔", "Logboek"], ["inzicht", "📈", "Inzicht"], ["meer", "⋯", "Meer"]]
    .map(([k, i, l]) => `<button data-tab="${k}" class="${tab === k ? "on" : ""}"><span>${i}</span>${l}</button>`).join("")}</nav>` : ""}`;
  document.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { tab = b.dataset.tab; route(); }));
}

const scoreButtons = (sel) => `<div class="scores">${Array.from({ length: 10 }, (_, i) => i + 1)
  .map((n) => `<button data-score="${n}" class="${sel === n ? "on" : ""}">${n}</button>`).join("")}</div>`;

async function route() {
  const active = await kvGet("active", null);
  if (active && tab === "kaarten") return active.stap === "na" ? screenNa(active) : screenActief(active);
  ({ kaarten: screenHome, logboek: screenLogboek, inzicht: screenInzicht, meer: screenMeer })[tab]();
}

// ---------- home ----------
async function screenHome() {
  const [cards, logs, parked] = [await allCards(), await DB.all("logs"), await kvGet("parked", [])];
  const p = progress(cards, logs); const wk = catsThisWeek(logs);
  const doneSet = new Set(logs.map((l) => l.nr));
  const cats = [...CATS, ...(cards.some((c) => c.cat === "E") ? [catInfo("E")] : [])];
  const parkedCards = cards.filter((c) => parked.includes(c.nr));
  shell(`
    <div class="panel"><b>${p.gedaan}</b> van ${p.totaal} lichtpuntjes beleefd
      <div class="bar"><i style="width:${(100 * p.gedaan) / p.totaal}%"></i></div>
      <div class="hint" style="margin-top:8px">${wk >= 3 ? `Mooi gemixt: ${wk} categorieën deze week.` : `Deze week ${wk} van de 3 categorieën. Een mix werkt het best.`}</div></div>
    <button class="btn gold" id="verras">✦ Verras me, trek uit alles</button>
    ${parkedCards.length ? `<div class="panel"><b>Geparkeerd, eerst regelen</b>${parkedCards.map((c) =>
      `<div class="log" data-parked="${c.nr}" style="margin-top:10px"><div class="dot" style="background:${STYLE[c.cat].kleur}22">${STYLE[c.cat].icoon}</div>
       <div><b>${esc(c.titel)}</b><div class="d">${esc(c.nodig)}</div></div><span class="delta">›</span></div>`).join("")}</div>` : ""}
    <div class="grid">${cats.map((c) => {
      const n = cards.filter((k) => k.cat === c.id); const g = n.filter((k) => doneSet.has(k.nr)).length;
      return `<button class="cat" data-cat="${c.id}" style="background:linear-gradient(150deg,${STYLE[c.id].kleur},${STYLE[c.id].kleur}cc)">
        <span class="ic">${STYLE[c.id].icoon}</span><span class="cnt">${g}/${n.length}</span><b>${esc(c.naam)}</b><small>${esc(c.sub)}</small></button>`;
    }).join("")}</div>`);
  document.querySelectorAll("[data-cat]").forEach((b) => (b.onclick = () => screenVragen(b.dataset.cat)));
  $("#verras").onclick = () => screenVragen("ALL");
  document.querySelectorAll("[data-parked]").forEach((b) => (b.onclick = async () => {
    const c = cards.find((k) => k.nr === +b.dataset.parked); showCard(c, { cat: c.cat, fromParked: true, skip: [] });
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
      `<button class="btn gold" id="trek">✦ Trek een kaart die nu past</button>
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
  const loose = { tijd: 99999, energie: 3, zin: "*", plek: "x", wie: ["kids", "vriendin"], budget: 3 };
  const { card: c, relaxed } = pickForMoment(cards, { cat, ctx: ctx || loose, hour: new Date().getHours(), doneNrs: logs.map((l) => l.nr), parkedNrs: parked, skipNrs: skip });
  if (!c) { alert("Geen kaart beschikbaar in deze categorie."); return route(); }
  showCard(c, { cat, skip, ctx, relaxed });
}

function showCard(c, { cat, skip, ctx = null, relaxed = false, fromParked = false }) {
  const st = STYLE[c.cat]; const ci = catInfo(c.cat);
  shell(`
    <div class="stage"><div class="flip" id="flip">
      <div class="face back" style="background:linear-gradient(160deg,${st.kleur},#111a)">
        <div style="font-size:34px;color:#FFE7A3">✦</div><div class="logo">Lichtpuntjes</div>
        <div class="tap">${st.icoon} ${esc(ci.naam)}</div><div class="tap">tik om te openen</div></div>
      <div class="face frontf">
        <div class="hd" style="background:${st.kleur}"><small>${st.icoon} ${esc(ci.naam)}${c.nr < 1000 ? ` · #${c.nr}` : ""}</small><h2>${esc(c.titel)}</h2></div>
        <div class="bd">${esc(c.opdracht)}</div>
        <div class="chips">${[c.duur, c.budget, "nodig: " + c.nodig].map((t) => `<span class="chip" style="color:${st.kleur};border-color:${st.kleur}55">${esc(t)}</span>`).join("")}</div>
      </div></div></div>
    ${relaxed ? `<div class="panel hint">Niets paste precies bij nu, dus deze kaart is ruimer gekozen.</div>` : ""}
    <div id="acts" style="visibility:hidden">
      <button class="btn" id="start" style="background:${st.kleur}">Start dit lichtpuntje</button>
      ${fromParked ? `<button class="btn ghost" id="unpark">Haal uit geparkeerd</button>` :
      `<button class="btn ghost" id="park">Eerst iets regelen: parkeer</button><button class="btn ghost" id="next">Andere kaart</button>`}
      <button class="btn ghost" id="home">Terug</button></div>`, { title: ci.naam, sub: ci.sub, nav: false });
  const flip = $("#flip");
  flip.onclick = () => { flip.classList.add("open"); setTimeout(() => ($("#acts").style.visibility = "visible"), 450); };
  if (fromParked) flip.click();
  $("#home").onclick = route;
  $("#start").onclick = async () => {
    await removeParked(c.nr);
    await kvSet("active", { nr: c.nr, cat: c.cat, stap: "voor", voor: null, notitie: "", fotos: [], start: new Date().toISOString() });
    route();
  };
  if (fromParked) $("#unpark").onclick = async () => { await removeParked(c.nr); route(); };
  else {
    $("#park").onclick = async () => { const p = await kvGet("parked", []); if (!p.includes(c.nr)) p.push(c.nr); await kvSet("parked", p); route(); };
    $("#next").onclick = () => draw(cat, [...skip, c.nr], ctx);
  }
}
const removeParked = async (nr) => kvSet("parked", (await kvGet("parked", [])).filter((n) => n !== nr));

// ---------- bezig ----------
async function screenActief(a) {
  const c = (await allCards()).find((k) => k.nr === a.nr); const st = STYLE[c.cat];
  if (a.voor == null) {
    shell(`<div class="panel"><b>Hoe voel je je nu?</b><div class="hint">Eerlijk, 1 = slecht, 10 = top.</div>${scoreButtons(null)}</div>
      <button class="btn ghost" id="stop">Stoppen zonder opslaan</button>`, { title: c.titel, sub: "voordat je begint", nav: false });
    document.querySelectorAll("[data-score]").forEach((b) => (b.onclick = async () => { a.voor = clampScore(b.dataset.score); await kvSet("active", a); route(); }));
  } else {
    shell(`
      <div class="panel" style="border-left:6px solid ${st.kleur}"><div class="hint">${st.icoon} ${esc(catInfo(c.cat).naam)}</div>
        <b>${esc(c.titel)}</b><p style="margin:6px 0 0">${esc(c.opdracht)}</p></div>
      <div class="panel"><b>Foto's</b><div class="hint">Leg het moment vast.</div>
        <div class="thumbs">${a.fotos.map((f) => `<img src="${blobUrl(f)}" alt="">`).join("")}</div>
        <label class="btn ghost" style="text-align:center">📷 Foto toevoegen<input id="foto" type="file" accept="image/*" capture="environment" hidden></label></div>
      <div class="panel"><b>Notities</b><textarea id="not" placeholder="Wat doe je, wat voel je, wat valt op?">${esc(a.notitie)}</textarea></div>
      <button class="btn" id="klaar" style="background:${st.kleur}">Klaar!</button>
      <button class="btn ghost" id="stop">Stoppen zonder opslaan</button>`, { title: c.titel, sub: `bezig · vooraf een ${a.voor}`, nav: false });
    const save = async () => { a.notitie = $("#not").value; await kvSet("active", a); };
    $("#not").oninput = save;
    $("#foto").onchange = async (e) => { for (const f of e.target.files) a.fotos.push(await resizePhoto(f)); await save(); route(); };
    $("#klaar").onclick = async () => { await save(); a.stap = "na"; await kvSet("active", a); route(); };
  }
  $("#stop").onclick = async () => { if (confirm("Stoppen? Foto's en notities van deze kaart gaan verloren.")) { await DB.del("kv", "active"); route(); } };
}

async function screenNa(a) {
  const c = (await allCards()).find((k) => k.nr === a.nr);
  shell(`<div class="panel"><b>En nu? Hoe voel je je?</b><div class="hint">Vooraf was het een ${a.voor}.</div>${scoreButtons(null)}</div>
    <div class="panel"><b>Wat viel je op?</b><textarea id="not">${esc(a.notitie)}</textarea></div>
    <button class="btn ghost" id="terug">Terug naar de opdracht</button>`, { title: c.titel, sub: "na afloop", nav: false });
  $("#not").oninput = async () => { a.notitie = $("#not").value; await kvSet("active", a); };
  $("#terug").onclick = async () => { a.stap = "bezig"; await kvSet("active", a); route(); };
  document.querySelectorAll("[data-score]").forEach((b) => (b.onclick = async () => {
    const na = clampScore(b.dataset.score);
    await DB.put("logs", { nr: a.nr, cat: a.cat, titel: c.titel, voor: a.voor, na, notitie: $("#not").value, fotos: a.fotos, datum: new Date().toISOString() });
    await DB.del("kv", "active");
    const d = na - a.voor;
    shell(`<div class="center"><div style="font-size:46px">${d > 0 ? "🌟" : d === 0 ? "🌤️" : "🌧️"}</div>
      <div class="big ${d > 0 ? "up" : d < 0 ? "down" : ""}">${d > 0 ? "+" : ""}${d}</div>
      <p>${d > 0 ? "Dit deed je goed. Onthoud dit gevoel." : d === 0 ? "Gedaan is gedaan. Ook dat telt." : "Niet elk lichtpuntje schijnt. Goed dat je het geprobeerd hebt, ook dat is informatie."}</p></div>
      <button class="btn gold" id="ok">Opgeslagen in je logboek</button>`, { title: "Lichtpuntje beleefd", sub: c.titel, nav: false });
    $("#ok").onclick = () => { tab = "kaarten"; route(); };
  }));
}

// ---------- logboek ----------
async function screenLogboek() {
  const logs = (await DB.all("logs")).sort((x, y) => y.datum.localeCompare(x.datum));
  shell(logs.length ? logs.map((l) => {
    const d = l.na - l.voor; const st = STYLE[l.cat];
    return `<div class="panel log" data-log="${l.id}"><div class="dot" style="background:${st.kleur}22">${st.icoon}</div>
      <div><b>${esc(l.titel)}</b><div class="d">${fmtDate(l.datum)} · ${l.voor} → ${l.na}${l.fotos?.length ? ` · 📷 ${l.fotos.length}` : ""}</div></div>
      <span class="delta ${d > 0 ? "up" : d < 0 ? "down" : ""}">${d > 0 ? "+" : ""}${d}</span></div>`;
  }).join("") : `<div class="panel hint">Nog leeg. Je eerste lichtpuntje wacht op het tabblad Kaarten.</div>`,
  { title: "Logboek", sub: `${logs.length} lichtpuntjes beleefd` });
  document.querySelectorAll("[data-log]").forEach((b) => (b.onclick = () => screenLogDetail(logs.find((l) => l.id === +b.dataset.log))));
}

function screenLogDetail(l) {
  const st = STYLE[l.cat];
  shell(`<div class="panel" style="border-left:6px solid ${st.kleur}"><div class="hint">${st.icoon} ${esc(catInfo(l.cat).naam)} · ${fmtDate(l.datum)}</div>
      <p><b>Voor ${l.voor} → na ${l.na}</b></p>${l.notitie ? `<p style="white-space:pre-wrap">${esc(l.notitie)}</p>` : ""}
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
  shell(`
    ${logs.length < 8 ? `<div class="panel hint">Na een kaart of 8 tot 10 wordt dit betrouwbaar. Blijf mixen.</div>` : ""}
    ${top.length ? `<div class="panel"><b>Hier word jij blij van</b>${top.map((s) => `<p style="margin:8px 0 0">${STYLE[s.cat].icoon} ${esc(catInfo(s.cat).naam)}: gemiddeld <b class="up">+${s.avgDelta}</b></p>`).join("")}
      <div class="hint" style="margin-top:8px">Doe hier meer van.</div></div>` : ""}
    <div class="panel"><b>Verschil voor → na per categorie</b>
      ${stats.length ? stats.map((s) => `<div style="margin-top:12px"><div style="display:flex;justify-content:space-between;font-size:14px">
        <span>${STYLE[s.cat].icoon} ${esc(catInfo(s.cat).naam)} <span class="hint">(${s.n}x)</span></span>
        <b class="${s.avgDelta > 0 ? "up" : s.avgDelta < 0 ? "down" : ""}">${s.avgDelta > 0 ? "+" : ""}${s.avgDelta}</b></div>
        <div class="bar"><i style="width:${(100 * Math.abs(s.avgDelta)) / max}%;background:${STYLE[s.cat].kleur}"></i></div></div>`).join("") : `<div class="hint">Nog geen gegevens.</div>`}
    </div>`, { title: "Inzicht", sub: "wat werkt voor jou" });
}

// ---------- meer ----------
async function screenMeer() {
  const custom = await DB.all("custom");
  shell(`
    <div class="panel"><b>💛 Eigen lichtpuntje toevoegen</b>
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
      Donkere gedachten? Bel <a href="tel:113">113</a> of <a href="tel:08000113">0800-0113</a>, gratis en dag en nacht, of chat via <a href="https://www.113.nl" target="_blank" rel="noopener">113.nl</a>.</p></div>`,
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
  $("#imp").onchange = (e) => importBackup(e.target.files[0]);
}

const toDataUrl = (b) => new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
async function exportBackup() {
  const logs = await DB.all("logs");
  for (const l of logs) l.fotos = await Promise.all((l.fotos || []).map(toDataUrl));
  const data = { app: "lichtpuntjes", versie: 1, datum: new Date().toISOString(), logs, custom: await DB.all("custom"), parked: await kvGet("parked", []) };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
  a.download = `lichtpuntjes-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
}
async function importBackup(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!validBackup(data)) throw new Error("geen Lichtpuntjes-back-up");
    if (!confirm(`Back-up met ${data.logs.length} logs terugzetten? Huidige gegevens worden vervangen.`)) return;
    await DB.clear("logs"); await DB.clear("custom");
    for (const l of data.logs) { l.fotos = await Promise.all((l.fotos || []).map((u) => fetch(u).then((r) => r.blob()))); await DB.put("logs", l); }
    for (const c of data.custom) await DB.put("custom", c);
    await kvSet("parked", data.parked || []);
    alert("Back-up teruggezet."); route();
  } catch (e) { alert("Terugzetten mislukt: " + e.message); }
}

// Chrome 'Desktopsite' negeert de viewport: dan zelf inzoomen tot telefoonbreedte
function fixScale() {
  const sw = screen.width;
  if (matchMedia("(pointer:coarse)").matches && sw && innerWidth > sw * 1.3) document.documentElement.style.zoom = (innerWidth / sw).toFixed(3);
}
fixScale();

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
navigator.storage?.persist?.();
route();
