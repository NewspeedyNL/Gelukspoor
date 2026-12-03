// Adaptieve vragenlijst voor Gelukspoor.
// Gebruikte erkende instrumenten (eigen Nederlandse weergave):
//  - WHO-5 Welzijnsindex (WHO, CC BY-NC-SA 3.0 IGO)
//  - PHQ-2 -> PHQ-9 en GAD-2 -> GAD-7 (Spitzer, Kroenke, Williams e.a.; publiek domein)
//  - SWLS, Satisfaction With Life Scale (Diener e.a., 1985; vrij te gebruiken met bronvermelding)
//  - TIPI, Ten Item Personality Inventory (Gosling e.a., 2003; vrij te gebruiken)
//  - AUDIT-C (Bush e.a., 1998, afgeleid van de WHO AUDIT; publiek domein)
// Contact (4 vragen) zijn eigen items (niet gevalideerd). De De Jong Gierveld-schaal is eruit: die mag zonder toestemming
// niet gebruikt worden om bij één persoon eenzaamheid vast te stellen (handleiding VU).
// Basisbehoeften (autonomie, competentie, verbondenheid) zijn eigen items op basis van de zelfdeterminatietheorie (niet gevalideerd).
// Korte versie (± 5 min): vragen met kort:true. Ontbrekende schalen worden geschat (zie profiel()); "aanvullen" vraagt de rest.
// Dit is geen diagnose. Screeningsscores zijn een signaal om eventueel met de huisarts te bespreken.

const HOE_VAAK_2W = [[0, "Helemaal niet"], [1, "Meerdere dagen"], [2, "Meer dan de helft van de dagen"], [3, "Bijna elke dag"]];
const WHO5_OPT = [[5, "De hele tijd"], [4, "Meestal"], [3, "Meer dan de helft van de tijd"], [2, "Minder dan de helft van de tijd"], [1, "Af en toe"], [0, "Nooit"]];
const AGREE7 = [[1, "Helemaal mee oneens"], [2, "Mee oneens"], [3, "Een beetje mee oneens"], [4, "Neutraal"], [5, "Een beetje mee eens"], [6, "Mee eens"], [7, "Helemaal mee eens"]];
const AGREE5 = [[1, "Helemaal niet waar"], [2, "Niet waar"], [3, "Een beetje"], [4, "Waar"], [5, "Helemaal waar"]];
const JNM = [["ja", "Ja"], ["mm", "Min of meer"], ["nee", "Nee"]];
const VAAK4 = [[0, "Nooit"], [1, "Soms"], [2, "Vaak"], [3, "Bijna altijd"]];

const sum = (a, ids) => ids.reduce((t, id) => t + (Number(a[id]) || 0), 0);
const has = (a, id, v) => Array.isArray(a[id]) && a[id].includes(v);
export const phq2 = (a) => sum(a, ["phq1", "phq2"]);
export const gad2 = (a) => sum(a, ["gad1", "gad2"]);
/** Gemis aan contact (eigen items): emo = gemis van nabijheid (0-3), soc = gemis van een netwerk (0-3), tot 0-6. */
export const contactScore = (a) => {
  const n = (k, d) => (a[k] == null ? d : Number(a[k]));
  const emo = isKort(a) ? n("con_alleen", 0) : Math.round((n("con_alleen", 0) + n("con_band", 0)) / 2);
  const soc = isKort(a) ? 3 - n("con_steun", 3) : Math.round((3 - n("con_leuk", 3) + 3 - n("con_steun", 3)) / 2);
  return { emo, soc, tot: emo + soc };
};
export const isKort = (a) => a?._modus === "kort";
const needRel = (a) => (isKort(a) ? Number(a.bh_rel1 || 3) : (Number(a.bh_rel1 || 3) + (6 - Number(a.bh_rel2 || 3))) / 2);
export const KORT = new Set(["who1", "who2", "who3", "who4", "who5", "s_wonen", "s_kids", "s_kids_lft", "s_relatie", "s_rel_kaarten", "s_gebeurt", "s_verlies", "phq1", "phq2", "gad1", "gad2", "swls3", "con_alleen", "con_steun", "v_contact_spannend", "v_wie_missen", "bh_aut1", "bh_comp1", "bh_rel1", "l_slaap", "l_beperking", "audit1", "audit2", "audit3", "i_blij", "i_nooit", "d_doelen", "p_budget", "p_tijd", "p_meerdaags", "p_hulp", "st_laden", "st_plannen", "st_uitdaging"]);

// type: scale (opties), choice, multi, text. showIf(antwoorden) bepaalt of een vraag verschijnt.
export const SECTIES = {
  intro: "Welkom", situatie: "Je situatie", welzijn: "Hoe gaat het", somber: "Stemming", angst: "Spanning",
  tevreden: "Tevredenheid", verbonden: "Contact", behoeften: "Basisbehoeften", persoon: "Persoonlijkheid",
  lijf: "Energie en lijf", interesse: "Wat je raakt", doelen: "Doelen", praktisch: "Praktisch", stijl: "Jouw stijl",
};

export const VRAGEN = [
  // --- situatie ---
  { id: "s_wonen", s: "situatie", t: "Hoe woon je op dit moment?", type: "choice", o: [["alleen", "Alleen"], ["partner", "Met partner"], ["gezin", "Met partner en kinderen"], ["kids_deels", "Alleen, kinderen deels bij mij"], ["tijdelijk", "Tijdelijk ergens anders"], ["anders", "Anders"]] },
  { id: "s_kids", s: "situatie", t: "Heb je kinderen?", type: "choice", o: [["nee", "Nee"], ["thuis", "Ja, ze wonen bij mij"], ["deels", "Ja, deels bij mij"], ["elders", "Ja, ze wonen elders"]] },
  { id: "s_kids_lft", s: "situatie", t: "Hoe oud zijn ze? (meerdere mogelijk)", type: "multi", showIf: (a) => a.s_kids && a.s_kids !== "nee",
    o: [["0-4", "0-4 jaar"], ["4-8", "4-8 jaar"], ["8-12", "8-12 jaar"], ["12-16", "12-16 jaar"], ["16+", "16+"]] },
  { id: "s_relatie", s: "situatie", t: "Heb je een relatie?", type: "choice", o: [["goed", "Ja, het gaat goed"], ["lastig", "Ja, maar het is lastig"], ["uit", "Het is (bijna) uit"], ["nee", "Nee"]] },
  { id: "s_rel_kaarten", s: "situatie", t: "Wil je kaarten die je samen met je partner doet?", type: "choice", showIf: (a) => a.s_relatie === "lastig" || a.s_relatie === "goed",
    o: [["ja", "Ja, graag"], ["klein", "Alleen kleine, laagdrempelige"], ["nee", "Liever niet nu"]] },
  { id: "s_gebeurt", s: "situatie", t: "Wat speelt er het afgelopen jaar? (meerdere mogelijk)", type: "multi",
    o: [["verhuizing", "Verhuizing"], ["relatie", "Relatieproblemen"], ["werkstress", "Werkstress"], ["functie", "Andere functie of baan"], ["verlies", "Verlies van iemand"], ["gezondheid", "Gezondheid"], ["geld", "Geldzorgen"], ["geen", "Niets bijzonders"]] },
  { id: "s_werk_energie", s: "situatie", t: "Hoeveel energie kost je werk je op dit moment?", type: "choice", showIf: (a) => has(a, "s_gebeurt", "werkstress") || has(a, "s_gebeurt", "functie"),
    o: [[1, "Weinig"], [2, "Gemiddeld"], [3, "Veel"], [4, "Bijna alles"]] },
  { id: "s_ploegen", s: "situatie", t: "Werk je in ploegendienst of op wisselende tijden?", type: "choice", o: [["ja", "Ja"], ["nee", "Nee"]] },
  { id: "s_verlies", s: "situatie", t: "Wil je ook kaarten die ruimte geven aan herinneren en verdriet?", type: "choice", showIf: (a) => has(a, "s_gebeurt", "verlies"),
    o: [["ja", "Ja"], ["nee", "Liever niet"]] },
  // --- WHO-5 ---
  ...["Ik voelde me opgewekt en in een goed humeur", "Ik voelde me rustig en ontspannen", "Ik voelde me actief en energiek",
    "Ik werd fris en uitgerust wakker", "Mijn dagelijks leven was gevuld met dingen die me interesseren"]
    .map((t, i) => ({ id: `who${i + 1}`, s: "welzijn", t, pre: "Afgelopen 2 weken:", type: "scale", o: WHO5_OPT })),
  // --- PHQ-2 -> PHQ-9 ---
  { id: "phq1", s: "somber", pre: "Hoe vaak had je de afgelopen 2 weken last van:", t: "Weinig interesse of plezier in dingen doen", type: "scale", o: HOE_VAAK_2W },
  { id: "phq2", s: "somber", pre: "Hoe vaak had je de afgelopen 2 weken last van:", t: "Je somber, depressief of hopeloos voelen", type: "scale", o: HOE_VAAK_2W },
  ...["Moeite met in slaap vallen of doorslapen, of juist te veel slapen", "Je moe voelen of weinig energie hebben", "Weinig eetlust of juist te veel eten",
    "Je slecht over jezelf voelen, of het gevoel hebben dat je een mislukkeling bent of jezelf of je naasten tekort hebt gedaan",
    "Moeite met concentreren, bijvoorbeeld bij lezen of tv kijken",
    "Zo traag bewegen of praten dat anderen het konden merken, of juist zo onrustig dat je veel meer bewoog dan normaal",
    "Gedachten dat je beter dood zou kunnen zijn, of dat je jezelf iets aan zou willen doen"]
    .map((t, i) => ({ id: `phq${i + 3}`, s: "somber", pre: "Hoe vaak had je de afgelopen 2 weken last van:", t, type: "scale", o: HOE_VAAK_2W, showIf: (a) => phq2(a) >= 3, kort: true })),
  // --- GAD-2 -> GAD-7 ---
  { id: "gad1", s: "angst", pre: "Hoe vaak had je de afgelopen 2 weken last van:", t: "Je nerveus, angstig of gespannen voelen", type: "scale", o: HOE_VAAK_2W },
  { id: "gad2", s: "angst", pre: "Hoe vaak had je de afgelopen 2 weken last van:", t: "Niet kunnen stoppen met piekeren, of het piekeren niet onder controle kunnen houden", type: "scale", o: HOE_VAAK_2W },
  ...["Je te veel zorgen maken over allerlei dingen", "Moeite om te ontspannen", "Zo onrustig zijn dat stilzitten moeilijk is",
    "Snel geïrriteerd of prikkelbaar zijn", "Bang zijn dat er iets vreselijks zou kunnen gebeuren"]
    .map((t, i) => ({ id: `gad${i + 3}`, s: "angst", pre: "Hoe vaak had je de afgelopen 2 weken last van:", t, type: "scale", o: HOE_VAAK_2W, showIf: (a) => gad2(a) >= 3, kort: true })),
  // --- SWLS ---
  ...["Mijn leven komt in de meeste opzichten overeen met mijn ideaal", "Mijn levensomstandigheden zijn uitstekend", "Ik ben tevreden met mijn leven",
    "Tot nu toe heb ik de belangrijke dingen bereikt die ik in het leven wil", "Als ik mijn leven over zou kunnen doen, zou ik bijna niets veranderen"]
    .map((t, i) => ({ id: `swls${i + 1}`, s: "tevreden", t, type: "scale", o: AGREE7 })),
  // --- contact (eigen items) ---
  ...[["con_alleen", "Hoe vaak voelde je je alleen?"], ["con_band", "Hoe vaak miste je iemand die echt dichtbij je staat?"],
    ["con_leuk", "Hoe vaak had je contact met vrienden of familie waar je blij van werd?"], ["con_steun", "Hoe vaak had je het gevoel dat je bij iemand terecht kon als het tegenzat?"]]
    .map(([id, t]) => ({ id, s: "verbonden", pre: "De afgelopen maand:", t, type: "scale", o: VAAK4 })),
  { id: "v_contact_spannend", s: "verbonden", t: "Hoe spannend vind je het om contact te zoeken met (oude) vrienden of nieuwe mensen?", type: "scale",
    showIf: (a) => contactScore(a).tot >= 2, o: [[1, "Niet spannend"], [2, "Een beetje"], [3, "Best spannend"], [4, "Heel spannend"]] },
  { id: "v_wie_missen", s: "verbonden", t: "Wie mis je het meest? (meerdere mogelijk)", type: "multi", showIf: (a) => contactScore(a).tot >= 2,
    o: [["oude_vrienden", "Oude vrienden"], ["familie", "Familie"], ["maatje", "Eén goede vriend(in)"], ["groep", "Een groep of club"], ["partner", "Nabijheid van een partner"]] },
  // --- behoeften (eigen items, ZDT) ---
  ...[["bh_aut1", "Ik heb het gevoel dat ik zelf kies wat ik met mijn leven doe"], ["bh_aut2", "Ik doe veel dingen omdat het moet, niet omdat ik het wil"],
    ["bh_comp1", "Ik voel me bekwaam in wat ik doe"], ["bh_comp2", "Ik heb het gevoel dat ik weinig goed afmaak of beheers"],
    ["bh_rel1", "Ik voel me verbonden met de mensen die belangrijk voor me zijn"], ["bh_rel2", "Ik voel me op afstand van anderen"]]
    .map(([id, t]) => ({ id, s: "behoeften", t, type: "scale", o: AGREE5 })),
  // --- TIPI ---
  ...["Extravert, enthousiast", "Kritisch, strijdlustig", "Betrouwbaar, gedisciplineerd", "Angstig, snel van streek", "Open voor nieuwe ervaringen, veelzijdig",
    "Gereserveerd, stil", "Meelevend, warm", "Ongeorganiseerd, slordig", "Kalm, emotioneel stabiel", "Conventioneel, weinig creatief"]
    .map((t, i) => ({ id: `tipi${i + 1}`, s: "persoon", pre: "Ik zie mezelf als:", t, type: "scale", o: AGREE7 })),
  // --- lijf ---
  { id: "l_slaap", s: "lijf", t: "Hoe slaap je meestal?", type: "choice", o: [["goed", "Goed"], ["wisselend", "Wisselend"], ["slecht", "Slecht"]] },
  { id: "l_beweeg", s: "lijf", t: "Hoe vaak beweeg je per week minstens 30 minuten (wandelen telt)?", type: "choice", o: [[0, "Bijna nooit"], [1, "1-2 keer"], [2, "3-4 keer"], [3, "5 keer of vaker"]] },
  { id: "l_beperking", s: "lijf", t: "Moeten kaarten rekening houden met je lijf?", type: "choice", o: [["geen", "Nee"], ["rug", "Rug of gewrichten"], ["hart", "Hart of longen"], ["anders", "Iets anders"]] },
  { id: "audit1", s: "lijf", t: "Hoe vaak drink je alcohol?", type: "choice", o: [[0, "Nooit"], [1, "Maandelijks of minder"], [2, "2-4 keer per maand"], [3, "2-3 keer per week"], [4, "4 keer per week of vaker"]] },
  { id: "audit2", s: "lijf", t: "Hoeveel glazen drink je op een gewone dag dat je drinkt?", type: "choice", showIf: (a) => Number(a.audit1) > 0,
    o: [[0, "1-2"], [1, "3-4"], [2, "5-6"], [3, "7-9"], [4, "10 of meer"]] },
  { id: "audit3", s: "lijf", t: "Hoe vaak drink je 6 glazen of meer bij één gelegenheid?", type: "choice", showIf: (a) => Number(a.audit1) > 0,
    o: [[0, "Nooit"], [1, "Minder dan maandelijks"], [2, "Maandelijks"], [3, "Wekelijks"], [4, "(Bijna) dagelijks"]] },
  // --- interesses ---
  { id: "i_blij", s: "interesse", t: "Waar werd je ooit echt blij van, of ben je nieuwsgierig naar? (meerdere mogelijk)", type: "multi",
    o: [["motor", "Motoren"], ["auto", "Auto's en racen"], ["techniek", "Techniek en elektronica"], ["domotica", "Programmeren en domotica"], ["klussen", "Klussen en hout"],
      ["koken", "Koken en BBQ"], ["muziek", "Muziek luisteren"], ["muziek_maken", "Muziek maken"], ["film", "Films en series"], ["gamen", "Gamen"], ["lezen", "Lezen"],
      ["natuur", "Natuur en wandelen"], ["fietsen", "Fietsen en MTB"], ["water", "Water en zwemmen"], ["sport", "Sporten"], ["foto", "Fotografie en video"],
      ["reizen", "Reizen"], ["dieren", "Dieren"], ["uitgaan", "Uitgaan en feest"], ["creatief", "Tekenen en creatief"]] },
  { id: "i_top", s: "interesse", t: "Welke van deze trekt je nú het meest? Kies er maximaal 3.", type: "multi", max: 3,
    showIf: (a) => Array.isArray(a.i_blij) && a.i_blij.length > 3, oFrom: "i_blij" },
  { id: "i_nooit", s: "interesse", t: "Wat wil je liever niet in je kaarten? (meerdere mogelijk)", type: "multi",
    o: [["hoogte", "Hoogtes"], ["water", "Diep water"], ["groep", "Grote groepen"], ["optreden", "Zingen of optreden"], ["dansen", "Dansen"], ["alleen_op_pad", "Alleen op pad"], ["alcohol", "Kroeg en alcohol"], ["autorit", "Lange ritten"], ["niets", "Niets, alles mag"]] },
  { id: "i_laatst_goed", s: "interesse", t: "Wanneer voelde je je voor het laatst echt goed? Wat deed je toen, met wie?", type: "text", optional: true },
  // --- doelen ---
  { id: "d_doelen", s: "doelen", t: "Wat wil je vooral bereiken? Kies er maximaal 3.", type: "multi", max: 3,
    o: [["plezier", "Weer plezier voelen"], ["verbinding", "Meer verbinding met mensen"], ["rust", "Rust in mijn hoofd"], ["avontuur", "Avontuur en spanning"], ["bereiken", "Iets bereiken of leren"],
      ["gezond", "Fitter en gezonder"], ["vader", "Meer tijd en plezier met mijn kinderen"], ["relatie", "Mijn relatie verbeteren"], ["mezelf", "Mezelf terugvinden"]] },
  { id: "d_dag", s: "doelen", t: "Hoe ziet een goede dag er over 3 maanden uit?", type: "text", optional: true },
  // --- praktisch ---
  { id: "p_budget", s: "praktisch", t: "Hoeveel kun je per maand aan geluksmomenten uitgeven?", type: "choice", o: [[0, "Minder dan €25"], [1, "€25-75"], [2, "€75-150"], [3, "Meer dan €150"]] },
  { id: "p_tijd", s: "praktisch", t: "Hoeveel tijd per week wil je erin steken?", type: "choice", o: [[1, "Minder dan 2 uur"], [2, "2-5 uur"], [3, "5-10 uur"], [4, "Meer dan 10 uur"]] },
  { id: "p_meerdaags", s: "praktisch", t: "Wil je ook opdrachten die meerdere dagen lopen, zoals een week lang iets bijhouden?", type: "choice",
    o: [[0, "Liever niet, ik rond het graag dezelfde dag af"], [1, "Af en toe"], [2, "Ja, graag"]] },
  { id: "p_vervoer", s: "praktisch", t: "Wat heb je tot je beschikking? (meerdere mogelijk)", type: "multi",
    o: [["auto", "Auto"], ["rijbewijs_a", "Motorrijbewijs (A)"], ["motor", "Eigen motor"], ["fiets", "Fiets"], ["ov", "OV"]] },
  { id: "p_hulp", s: "praktisch", t: "Heb je op dit moment hulp, bijvoorbeeld van je huisarts, POH-GGZ of een psycholoog?", type: "choice",
    showIf: (a) => phq9Total(a) >= 10 || gad7Total(a) >= 10 || who5(a) < 50,
    o: [["ja", "Ja"], ["regelen", "Nee, maar ik wil het regelen"], ["nee", "Nee"]] },
  // --- stijl ---
  { id: "st_laden", s: "stijl", t: "Waar laad je meer van op?", type: "scale", o: [[1, "Alleen zijn"], [2, "Vooral alleen"], [3, "Allebei"], [4, "Vooral mensen"], [5, "Mensen"]] },
  { id: "st_plannen", s: "stijl", t: "Plan je liever, of doe je liever spontaan?", type: "scale", o: [[1, "Plannen"], [2, "Liever plannen"], [3, "Maakt niet uit"], [4, "Liever spontaan"], [5, "Spontaan"]] },
  { id: "st_energie", s: "stijl", t: "Wanneer heb je de meeste energie?", type: "choice", o: [["ochtend", "Ochtend"], ["middag", "Middag"], ["avond", "Avond"], ["wisselt", "Wisselt"]] },
  { id: "st_uitdaging", s: "stijl", t: "Hoe ver mogen kaarten je uit je comfortzone halen?", type: "scale", o: [[1, "Liever niet"], [2, "Een beetje"], [3, "Gemiddeld"], [4, "Flink"], [5, "Zo ver mogelijk"]] },
];

export function phq9Total(a) { return phq2(a) >= 3 ? sum(a, ["phq1", "phq2", "phq3", "phq4", "phq5", "phq6", "phq7", "phq8", "phq9"]) : null; }
export function gad7Total(a) { return gad2(a) >= 3 ? sum(a, ["gad1", "gad2", "gad3", "gad4", "gad5", "gad6", "gad7"]) : null; }
export function who5(a) { return sum(a, ["who1", "who2", "who3", "who4", "who5"]) * 4; }

const condOk = (q, a) => !q.showIf || q.showIf(a);
export const inSet = (q, a) => !isKort(a) || q.kort || KORT.has(q.id);
export const zichtbaar = (q, a) => inSet(q, a) && condOk(q, a);
export const optiesVan = (q, a) => (q.oFrom ? VRAGEN.find((x) => x.id === q.oFrom).o.filter(([v]) => (a[q.oFrom] || []).includes(v)) : q.o);

/** Volgende onbeantwoorde, zichtbare vraag (of null als klaar). */
export function volgende(a) {
  return VRAGEN.find((q) => zichtbaar(q, a) && !(q.id in a)) || null;
}

/** Verwijder antwoorden op vragen die door een gewijzigd antwoord niet meer zichtbaar zijn. */
export function opschonen(a) {
  const b = { ...a };
  if (Array.isArray(b.i_top)) b.i_top = b.i_top.filter((x) => (b.i_blij || []).includes(x));
  let changed = true;
  while (changed) {
    changed = false;
    for (const q of VRAGEN) if (q.id in b && !condOk(q, b)) { delete b[q.id]; changed = true; }
  }
  return b;
}

export function voortgang(a) {
  const vis = VRAGEN.filter((q) => zichtbaar(q, a));
  return { klaar: vis.filter((q) => q.id in a).length, totaal: vis.length };
}

/** Is een antwoord op deze vraag een crisissignaal? (PHQ-9 vraag 9 > 0) */
export const isCrisis = (id, v) => id === "phq9" && Number(v) > 0;

const niveau = (v, grenzen) => grenzen.find(([max]) => v <= max)[1];

export function profiel(a, datum = new Date().toISOString()) {
  const p9 = phq9Total(a), g7 = gad7Total(a), w = who5(a), dj = contactScore(a);
  const kort = isKort(a);
  const swls = kort ? Number(a.swls3 || 4) * 5 : sum(a, ["swls1", "swls2", "swls3", "swls4", "swls5"]);
  const t = (i) => Number(a[`tipi${i}`] || 4);
  const naar7 = (x) => 1 + (Number(x || 3) - 1) * 1.5; // 1-5 -> 1-7
  const tipi = kort
    ? { E: naar7(a.st_laden), A: 4, C: 4, ES: Number(a.gad2 ?? 1) >= 2 ? 3 : 4, O: naar7(a.st_uitdaging) }
    : { E: (t(1) + 8 - t(6)) / 2, A: (8 - t(2) + t(7)) / 2, C: (t(3) + 8 - t(8)) / 2, ES: (8 - t(4) + t(9)) / 2, O: (t(5) + 8 - t(10)) / 2 };
  const n = (x) => Number(a[x] || 3);
  const behoeften = kort
    ? { autonomie: n("bh_aut1"), competentie: n("bh_comp1"), verbondenheid: needRel(a) }
    : { autonomie: (n("bh_aut1") + 6 - n("bh_aut2")) / 2, competentie: (n("bh_comp1") + 6 - n("bh_comp2")) / 2, verbondenheid: needRel(a) };
  const auditc = sum(a, ["audit1", "audit2", "audit3"]);
  const crisis = Number(a.phq9 || 0) > 0;
  const zwaar = (p9 ?? 0) >= 10 || (g7 ?? 0) >= 10 || w <= 28;
  const opbouw = zwaar || w < 50 || Number(a.phq4 || 0) >= 2;
  const interesses = (a.i_top?.length ? a.i_top : []).concat((a.i_blij || []).filter((x) => !(a.i_top || []).includes(x)));
  const p = {
    app: "gelukspoor", type: "profiel", versie: 1, datum, modus: kort ? "kort" : "volledig",
    scores: {
      who5: w, who5_niveau: niveau(w, [[28, "laag, mogelijk somberheid"], [50, "verlaagd"], [100, "goed"]]),
      phq2: phq2(a), phq9: p9, phq9_niveau: p9 == null ? "niet afgenomen (PHQ-2 onder 3)" : niveau(p9, [[4, "minimaal"], [9, "licht"], [14, "matig"], [19, "matig-ernstig"], [27, "ernstig"]]),
      gad2: gad2(a), gad7: g7, gad7_niveau: g7 == null ? "niet afgenomen (GAD-2 onder 3)" : niveau(g7, [[4, "minimaal"], [9, "licht"], [14, "matig"], [21, "ernstig"]]),
      swls, swls_niveau: niveau(swls, [[9, "zeer ontevreden"], [14, "ontevreden"], [19, "licht ontevreden"], [20, "neutraal"], [25, "licht tevreden"], [30, "tevreden"], [35, "zeer tevreden"]]),
      eenzaamheid: dj, eenzaamheid_niveau: niveau(dj.tot, [[1, "genoeg contact"], [3, "mist soms contact"], [6, "mist veel contact"]]),
      tipi, behoeften, auditc,
    },
    situatie: {
      wonen: a.s_wonen, kids: a.s_kids, kids_leeftijd: a.s_kids_lft || [], relatie: a.s_relatie, partnerkaarten: a.s_rel_kaarten || (a.s_relatie === "goed" ? "ja" : "nee"),
      gebeurtenissen: a.s_gebeurt || [], werk_energie: a.s_werk_energie ?? null, ploegen: a.s_ploegen === "ja", verlieskaarten: a.s_verlies === "ja",
      slaap: a.l_slaap, beweging: Number(a.l_beweeg ?? 1), beperking: a.l_beperking,
    },
    voorkeuren: {
      interesses, nooit: (a.i_nooit || []).filter((x) => x !== "niets"), contact_spannend: Number(a.v_contact_spannend || 1), missen: a.v_wie_missen || [],
      laden: Number(a.st_laden || 3), spontaan: Number(a.st_plannen || 3), energiemoment: a.st_energie, uitdaging: Number(a.st_uitdaging || 3),
      budget: Number(a.p_budget ?? 1), tijd: Number(a.p_tijd ?? 2), vervoer: a.p_vervoer || [],
      meerdaags: a.p_meerdaags == null ? undefined : Number(a.p_meerdaags),
    },
    doelen: a.d_doelen || [],
    open: { laatst_goed: a.i_laatst_goed || "", goede_dag: a.d_dag || "" },
    vlaggen: { crisis, huisarts: zwaar, hulp: a.p_hulp || null, opbouw, alcohol: auditc >= 5 },
  };
  p.samenvatting = samenvatting(p);
  return p;
}

export function samenvatting(p) {
  const s = p.scores, v = p.voorkeuren;
  const gevoel = `Welzijn (WHO-5) ${s.who5}/100: ${s.who5_niveau}. Stemming: ${s.phq9 == null ? "PHQ-2 " + s.phq2 + "/6" : "PHQ-9 " + s.phq9 + "/27 (" + s.phq9_niveau + ")"}. ` +
    `Spanning: ${s.gad7 == null ? "GAD-2 " + s.gad2 + "/6" : "GAD-7 " + s.gad7 + "/21 (" + s.gad7_niveau + ")"}. Levenstevredenheid: ${s.swls}/35 (${s.swls_niveau}${p.modus === "kort" ? ", geschat" : ""}). Contact: ${s.eenzaamheid_niveau}.`;
  const laag = Object.entries(s.behoeften).filter(([, x]) => x < 3).map(([k]) => k);
  return {
    situatie: [p.situatie.wonen, p.situatie.relatie && "relatie: " + p.situatie.relatie, p.situatie.kids !== "nee" && "kids: " + p.situatie.kids, p.situatie.gebeurtenissen.filter((g) => g !== "geen").join(", ")].filter(Boolean).join(" · "),
    gevoel,
    behoefte: laag.length ? `Het meest tekort aan: ${laag.join(", ")}.` : "Basisbehoeften redelijk vervuld.",
    doel: p.doelen.length ? p.doelen.join(", ") : "nog geen doel gekozen",
    stijl: `${v.laden <= 2 ? "laadt op van alleen zijn" : v.laden >= 4 ? "laadt op van mensen" : "laadt op van allebei"}, ${v.spontaan >= 4 ? "spontaan" : v.spontaan <= 2 ? "planner" : "flexibel"}, comfortzone ${v.uitdaging}/5`,
    advies: p.vlaggen.crisis ? "Je gaf aan dat je soms denkt aan doodgaan of jezelf iets aandoen. Praat hier vandaag over met een hulplijn (hieronder) of je huisarts."
      : p.vlaggen.huisarts ? "Je scores wijzen op flinke somberheid of spanning. Bespreek dit met je huisarts; dat is geen falen, het is goed te behandelen. De kaarten starten klein en haalbaar."
      : p.vlaggen.opbouw ? "Je welzijn is verlaagd. De kaarten beginnen in opbouwmodus: klein en haalbaar." : "Je kunt meteen breed beginnen.",
  };
}

// ---------- profielcode (tekst om te kopiëren/plakken) ----------
const b64e = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const b64d = (s) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
export const PREFIX = "GS-PROFIEL-1:";
export function naarCode(p) { return PREFIX + b64e(JSON.stringify(p)); }
export function vanCode(text) {
  const m = String(text).replace(/\s+/g, "").match(/GS-PROFIEL-1:([A-Za-z0-9+/=]+)/);
  if (!m) throw new Error("Geen profielcode gevonden (die begint met GS-PROFIEL-1:)");
  const p = JSON.parse(b64d(m[1]));
  if (p.app !== "gelukspoor" || p.type !== "profiel") throw new Error("Dit is geen Gelukspoor-profiel");
  return p;
}
