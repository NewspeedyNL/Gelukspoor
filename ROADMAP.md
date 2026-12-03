# Roadmap: Gelukspoor, Vonk en Slaap klaar om te delen

## Stand (dec 2026)
| | Gelukspoor | Vonk | Slaap |
|---|---|---|---|
| Kaarten | ±300, 15 cat. | ≥250 | ≥250, ≥50 per leeftijd |
| Tests | 85 | 26 | 30 |
| Sterk | intake met erkende lijsten, lerende engine, dagboek, crisisscherm | spelregels af, leert per ontvanger | leeftijdsfilter, rustig ritme |
| Zwak | vragenlijst lang (15 min) | geen print-set | geen print-set, weinig visueel voor kinderen |

Gemeenschappelijk: geen server (privacy top), offline, geen build-stap. Risico: drie kopieën van dezelfde basis (`store.js`, `sw.js`, `shell()`, stijl) lopen uit elkaar.

## Fase 1 – Deelbaar (1-2 weken)
- [x] Licenties: MIT (code) + CC BY-NC-SA 4.0 (inhoud) met extra toestemming voor professionals
- [x] Pagina `professionals.html` met inzet, privacy/AVG, grenzen en pilot-oproep
- [x] Nieuwe kaarten: 3D-draai met lift, glans, kanteling, vonkjes, watermerk, toetsenbord, minder beweging bij `prefers-reduced-motion`
- [ ] Mailadres info@gelukspoor.nl echt laten werken (TransIP mail of doorsturen)
- [ ] Screenshots + 30-sec schermopname per app op de landingspagina
- [ ] Voorwaarden van de vragenlijsten checken: TIPI en De Jong Gierveld (bronvermelding in de app tonen)
- [ ] 3-5 professionals een maand laten proberen (fysio, POH-GGZ, coach); feedback in GitHub-issues of een vast mailformat

## Fase 2 – Onderhoud (doorlopend)
- [x] `kern/` gedeeld (kaartstijl + interactie); Actions waarschuwt in Vonk/Slaap bij afwijking
- [ ] Ook `store.js`, back-up/herinnering, `shell()`/navigatie en basis-CSS naar `kern/`
- [ ] `sw.js`: cache-versie automatisch (hash van de bestanden in een Action) in plaats van met de hand ophogen
- [ ] Eén issue-template "kaartidee" + "bug" voor alle drie
- [ ] Dependabot is niet nodig (geen dependencies); wel maandelijks `npm test` via schedule in Actions

## Fase 3 – Meerdere talen (2-4 weken, grootste klus)
1. `kern/i18n.js`: `t("sleutel")`, taal uit `navigator.language`, keuze onder Meer → Taal, opgeslagen in IndexedDB
2. UI-teksten uit `app.js` naar `taal/nl.js`, daarna `taal/en.js` (±300 teksten per app)
3. Kaarten: extra velden `titel_en`, `opdracht_en`; zonder vertaling valt hij terug op NL. Engels eerst, daarna eventueel Duits/Frans
4. Vragenlijst: alleen officiële vertalingen van WHO-5, PHQ-9, GAD-7 enz. gebruiken, niet zelf vertalen
5. Crisisnummer per land (NL 113, BE 1813, UK 116 123, …)
6. Test: elke sleutel in `nl.js` bestaat in elke taal; elke kaart heeft een vertaling of een terugval

## Fase 4 – Later
- Print-sets voor Vonk en Slaap (zelfde duplex-opzet als Gelukspoor)
- Verkorte vragenlijst (5 min) met optie tot uitgebreid
- Kaartfeedback van professionals als aparte "praktijktips" op een kaart
- Eventueel APK via TWA (Bubblewrap) voor de Play Store
