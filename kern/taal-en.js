// kern/taal-en.js — Engelse teksten die alle drie de apps delen, en kaartvertaling. Bron: NewspeedyNL/gelukspoor/kern.
export const KERN_EN = {
  "☕ Heb je iets aan deze app?": "☕ Is this app useful to you?", "Trakteer op een koffie": "Buy me a coffee",
  "Helemaal vrijwillig, de app blijft gratis.": "Completely voluntary, the app stays free.",
  "📱 Alles blijft op dit apparaat": "📱 Everything stays on this device",
  "Begin daarom met de vragenlijst, de app en de opdrachten op het apparaat waarmee je daarna blijft werken. Op iPhone of iPad: zet de app eerst op je beginscherm en open hem vandaar. Overstappen naar een ander apparaat kan met een back-up (Meer → Back-up).": "So start the questionnaire, the app and the tasks on the device you will keep using. On iPhone or iPad: first add the app to your home screen and open it from there. Moving to another device is possible with a backup (More → Backup).",
  "{} bewaart {} alleen in deze browser op dit apparaat. Er is geen account en geen server. Begin daarom met de vragenlijst, de app en de opdrachten op het apparaat waarmee je daarna blijft werken. Op iPhone of iPad: zet de app eerst op je beginscherm en open hem vandaar. Overstappen naar een ander apparaat kan met een back-up (Meer → Back-up).": "{} stores {} only in this browser on this device. There is no account and no server. So start the questionnaire, the app and the tasks on the device you will keep using. On iPhone or iPad: first add the app to your home screen and open it from there. Moving to another device is possible with a backup (More → Backup).",
  "{} bewaart {} alleen in de browser op dít apparaat. Er is geen account en geen server. Begin daarom met de vragenlijst, de app en de opdrachten op het apparaat waarmee je daarna blijft werken. Overstappen kan later met een back-up.": "{} stores {} only in the browser on this very device. There is no account and no server. So start the questionnaire, the app and the tasks on the device you will keep using. You can move later with a backup.",
  "je profiel, dagboek, logboek en foto's": "your profile, diary, log and photos",
  "je antwoorden, profiel, dagboek en logboek": "your answers, profile, diary and log",
  "jullie profielen, opdrachten en cijfers": "your profiles, tasks and ratings",
  "je gezinsprofiel en logboek": "your family profile and log",
  "Tijd voor een back-up": "Time for a backup", "Back-up downloaden": "Download backup",
  "Je laatste back-up is meer dan een maand oud.": "Your last backup is more than a month old.",
  "Je hebt nog geen back-up.": "You don't have a backup yet.",
  "Alles staat alleen op deze telefoon.": "Everything is stored only on this phone.",
  "{} Alles staat alleen op deze telefoon.": "{} Everything is stored only on this phone.",
  "tik om te openen": "tap to open", "Kaart omdraaien": "Turn card over", "Kaart is open": "Card is open",
  "Taal": "Language", "🌐 Taal": "🌐 Language",
  "Privacy": "Privacy", "Privacyverklaring": "Privacy statement", "Licentie": "Licence",
  "Professional?": "Professional?", "Lees hoe": "Read how", "Familie": "Family", "Installeren": "Installing",
  "📲 Installeer de app": "📲 Install the app", "iPhone of iPad?": "iPhone or iPad?",
  "Zet op beginscherm": "Add to Home Screen", "App installeren": "Install app",
  "Deze pagina bestaat niet": "This page doesn't exist", "Misschien is de link oud of verkeerd overgetypt.": "Maybe the link is old or mistyped.",
  "Terug": "Back", "Verder": "Next", "Opslaan": "Save", "Annuleren": "Cancel", "Klaar": "Done", "Ja": "Yes", "Nee": "No",
  "Meer": "More", "Uitleg": "Guide", "Logboek": "Log", "Inzicht": "Insight", "Vandaag": "Today", "Morgen": "Tomorrow",
  "Andere kaart": "Another card", "Gekopieerd!": "Copied!", "Back-up teruggezet.": "Backup restored.",
  "Fysio, POH-GGZ, coach of leerkracht: je mag de kaarten gratis gebruiken met cliënten.": "Physio, mental health nurse, coach or teacher: you may use the cards free of charge with clients.",
  "Laatst bijgewerkt: december 2026": "Last updated: December 2026",
};

/** Voeg woordenboeken samen; __deel-lijsten worden samengevoegd in plaats van overschreven. */
export function samen(...ds) {
  const uit = { __deel: {} };
  for (const d of ds) for (const [k, v] of Object.entries(d)) if (k === "__deel") Object.assign(uit.__deel, v); else uit[k] = v;
  return uit;
}

/** Woordenboek voor kaarten: Nederlandse titel/opdracht/nodig → vertaling. tekst: regels "nr|titel|opdracht|nodig". */
export function kaartWoorden(cards, tekst) {
  const d = { __deel: {} }, perNr = {};
  for (const r of tekst.trim().split("\n")) { const [nr, ...rest] = r.split("|"); perNr[nr.trim()] = rest; }
  for (const c of cards) {
    const e = perNr[String(c.nr)]; if (!e) continue;
    const [titel, opdracht, nodig] = e;
    if (titel) { d[c.titel] = titel; if (c.titel.length > 5) d.__deel[c.titel] = titel; }
    if (opdracht) d[c.opdracht] = opdracht;
    if (c.nodig && nodig && nodig !== "-") { d[c.nodig] = nodig; d["nodig: " + c.nodig] = "needed: " + nodig; }
  }
  d["nodig: -"] = "needed: -";
  return d;
}
