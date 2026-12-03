// kern/hulp.js — crisis- en hulpnummers per taal. Eén plek: wijzig nummers alleen hier.
// Gecontroleerd dec 2026: 113 Zelfmoordpreventie (113 gratis, 0800-0113 gratis, 24/7; telefoon alleen vanuit NL,
// chat ook vanuit het buitenland en meestal ook in het Engels), Samaritans 116 123 (VK/Ierland), 988 (VS), findahelpline.com.
// Tekst hierin wordt niet door de vertaler aangeraakt (data-nv): hij is al in de goede taal.
import { taal } from "./i18n.js";

export const HULP = {
  nl: {
    bellen: [{ label: "Bel 113 (gratis, 24/7)", tel: "113" }, { label: "Bel 0800-0113 (gratis, 24/7)", tel: "08000113" }],
    chat: { label: "Chat via 113.nl", url: "https://www.113.nl" },
    tekst: 'Bel <a href="tel:113">113</a> of <a href="tel:08000113">0800-0113</a> (gratis, dag en nacht) of chat via <a href="https://www.113.nl" target="_blank" rel="noopener">113.nl</a>. Bij direct gevaar: <b>112</b>.',
    nood: "Bij direct gevaar: 112. Je huisarts kan je ook verder helpen.",
  },
  en: {
    bellen: [{ label: "In the Netherlands: call 113 (free, 24/7)", tel: "113" }],
    chat: { label: "Chat with 113 in English (also from abroad)", url: "https://www.113.nl/english" },
    tekst: 'In the Netherlands: call <a href="tel:113">113</a> (free, 24/7) or chat via <a href="https://www.113.nl/english" target="_blank" rel="noopener">113.nl/english</a>, usually in English and also from abroad. Elsewhere: UK and Ireland <a href="tel:116123">116 123</a> (Samaritans), US <a href="tel:988">988</a>, other countries <a href="https://findahelpline.com" target="_blank" rel="noopener">findahelpline.com</a>. In immediate danger: <b>112</b> (Europe) or your local emergency number.',
    nood: "In immediate danger: 112 (Europe) or your local emergency number. Your GP can also help.",
    extra: [{ label: "UK and Ireland: call 116 123 (Samaritans)", tel: "116123" }, { label: "US: call or text 988", tel: "988" }, { label: "Other countries: findahelpline.com", url: "https://findahelpline.com" }],
  },
};

const h = (t = taal()) => HULP[t] || HULP.nl;

/** Zin met nummers en links, voor in lopende tekst. */
export const hulpTekst = (t = taal()) => `<span data-nv lang="${HULP[t] ? t : "nl"}">${h(t).tekst}</span>`;

/** Knoppen (bellen + chat). attr = class/style van elke knop. */
export function hulpKnoppen(attr = 'class="call"', t = taal()) {
  const x = h(t);
  const a = (k) => (k.tel ? `<a ${attr} href="tel:${k.tel}">${k.label}</a>` : `<a ${attr} href="${k.url}" target="_blank" rel="noopener">${k.label}</a>`);
  return `<span data-nv lang="${HULP[t] ? t : "nl"}" style="display:contents">${[...x.bellen, x.chat, ...(x.extra || [])].map(a).join("")}<p class="hint">${x.nood}</p></span>`;
}

/** Vul <span data-hulp> op statische pagina's. */
export function vulHulp(root = document) { root.querySelectorAll("[data-hulp]").forEach((e) => { e.innerHTML = hulpTekst(); }); }
