// kern/util.js — kleine gedeelde hulpfuncties. Bron: NewspeedyNL/gelukspoor/kern.
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** Back-up nodig? Pas vanaf 5 regels, en daarna elke `dagen` dagen. */
export function backupNodig(aantalLogs, laatste, now = Date.now(), dagen = 30) {
  if (aantalLogs < 5) return false;
  return !laatste || now - new Date(laatste).getTime() > dagen * 864e5;
}

/** Melding: alles staat lokaal, begin op het apparaat waarmee je blijft werken. */
export function lokaalHtml({ app, wat = "je profiel en logboek" }) {
  return `<div class="panel lokaal" style="border-left:6px solid var(--navy)"><b>📱 Alles blijft op dit apparaat</b>
  <p class="hint" style="margin:6px 0 0">${esc(app)} bewaart ${esc(wat)} alleen in deze browser op dit apparaat. Er is geen account en geen server.
  Begin daarom met de vragenlijst, de app en de opdrachten op het apparaat waarmee je daarna blijft werken.
  Op iPhone of iPad: zet de app eerst op je beginscherm en open hem vandaar. Overstappen naar een ander apparaat kan met een back-up (Meer → Back-up).</p></div>`;
}
