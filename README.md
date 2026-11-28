# Lichtpuntjes ✦

Kleine stappen terug naar wat je blij maakt. 100 opdrachten in 10 categorieën, plus je eigen kaarten.

**Werking:** categorie kiezen → kaart trekken en omdraaien → starten met een cijfer vooraf → foto's en notities → klaar met een cijfer erna → logboek en inzicht (welke categorieën geven het grootste verschil).

- Werkt offline en is als app te installeren (PWA).
- Alle gegevens, foto's inbegrepen, staan alleen op je eigen telefoon (IndexedDB). Maak via **Meer → Back-up** af en toe een back-up.
- Kaarten zie je pas na het omdraaien. Geparkeerde kaarten ("eerst regelen") staan op het beginscherm.

## Online zetten (GitHub Pages)
1. Maak een repo aan, bijvoorbeeld `lichtpuntjes`, en upload alle bestanden uit deze map.
2. Ga naar **Settings → Pages → Source: Deploy from a branch**, kies `main` en `/ (root)` en sla op.
3. Na ongeveer een minuut staat de app op `https://<gebruikersnaam>.github.io/lichtpuntjes/`.
4. Open die link op je telefoon in Chrome en kies **⋮ → Toevoegen aan startscherm / App installeren**.

## Ontwikkelen
- `cards.js`: de kaartdata
- `logic.js`: pure logica (kaart kiezen, statistiek)
- `app.js`: de UI
- `npm test`: unit tests (Node 22, geen dependencies). Ze draaien automatisch op GitHub Actions bij elke push.
- Na een wijziging in de app: verhoog `CACHE` in `sw.js` (`lichtpuntjes-v2`, ...) zodat telefoons de update ophalen.

## Profiel en zelflerend deck
- `vragenlijst.html` en `vragenlijst.js`: adaptieve vragenlijst (±15 min). Daarin zitten WHO-5, PHQ-2→PHQ-9, GAD-2→GAD-7, SWLS, De Jong Gierveld-6, TIPI en AUDIT-C, plus vragen over situatie, interesses, doelen en stijl. Vervolgvragen verschijnen alleen als eerdere antwoorden daar aanleiding toe geven. De uitkomst is een profielcode (`LP-PROFIEL-1:…`).
- `engine.js`:
  - bouwt uit het profiel een deck (gewicht per kaart);
  - leert van je feedback ("top", "niets voor mij want…", te lang/duur/sociaal…) en past vergelijkbare kaarten mee aan;
  - maakt het **evolutie-pakket** voor Claude en leest Claudes nieuwe kaarten in.
- Privacy: profiel, logboek, geleerde voorkeuren en kaarten van Claude staan alleen op je telefoon (IndexedDB). In de repo staat alleen de algemene code.
- Evolueren: Meer → Beheer → "Maak evolutie-pakket" → plakken in Claude → antwoord terugplakken → "Nieuwe kaarten toevoegen".
- Geen diagnose. Bij hoge scores adviseert de app de huisarts, en bij signalen van crisis toont hij 113.
