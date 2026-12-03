# Roadmap: Gelukspoor, Vonk en Slaap klaar om te delen

## Stand (dec 2026)
| | Gelukspoor | Vonk | Slaap |
|---|---|---|---|
| Kaarten | ±300, 15 cat. | ≥250 | ≥250, ≥50 per leeftijd |
| Tests | 85 | 26 | 30 |
| Sterk | intake met erkende lijsten, lerende engine, dagboek, crisisscherm | spelregels af, leert per ontvanger | leeftijdsfilter, rustig ritme |
| Zwak | vragenlijst lang (15 min) | geen print-set | geen print-set, weinig visueel voor kinderen |

Gemeenschappelijk: geen server (privacy top), offline, geen build-stap. Risico: drie kopieën van dezelfde basis (`store.js`, `sw.js`, `shell()`, stijl) lopen uit elkaar.

## Fase 1 – Deelbaar
- [x] Licenties: MIT (code) + CC BY-NC-SA 4.0 (inhoud) met extra toestemming voor professionals
- [x] Pagina `professionals.html` met inzet, privacy/AVG, grenzen en pilot-oproep
- [x] Snelle vragenlijst (±5 min) naast volledige, later aan te vullen
- [x] Melding "Alles blijft op dit apparaat" op site, app en vragenlijst
- [x] Nieuwe kaarten: 3D-draai met lift, glans, kanteling, vonkjes, watermerk, toetsenbord, minder beweging bij `prefers-reduced-motion`
- [ ] Mailadres info@gelukspoor.nl echt laten werken (TransIP mail of doorsturen)
- [ ] Screenshots + 30-sec schermopname per app op de landingspagina
- [x] Voorwaarden TIPI: vrij te gebruiken voor elk doel, geen toestemming nodig (Gosling, gosling.psy.utexas.edu)
- [ ] **De Jong Gierveld-6**: volgens de handleiding (VU, van Tilburg) bedoeld voor wetenschappelijk surveyonderzoek, met bronvermelding. Gebruik om bij één persoon te bepalen of die eenzaam is, mag niet zonder toestemming. Gelukspoor doet dat wel (profiel per persoon). Keuze: toestemming vragen aan prof. T.G. van Tilburg (VU Amsterdam), of de 6 vragen vervangen door eigen vragen over contact.
- [ ] 3-5 professionals een maand laten proberen (fysio, POH-GGZ, coach); feedback in GitHub-issues of een vast mailformat

## Fase 2 – Onderhoud (doorlopend)
- [x] `kern/` gedeeld: kaartstijl en -interactie, basis-CSS, opslag, hulpfuncties, taalmotor, cache-versie; Actions waarschuwt in Vonk/Slaap bij afwijking van elk gedeeld bestand
- [x] `store.js`, back-up-herinnering en basis-CSS in `kern/`
- [ ] `shell()`/navigatie naar `kern/`
- [x] Cache-versie automatisch: `npm run versie` (hash), test faalt bij vergeten
- [x] Issue-sjablonen kaartidee en bug in alle drie
- [x] Tests ook maandelijks via schedule
- [ ] Oude, gemergede branches opruimen (handmatig) en in Settings → General "Automatically delete head branches" aanzetten

## Fase 3 – Meerdere talen ✅ Engels klaar (dec 2026)
1. `kern/i18n.js`: `t("sleutel")`, taal uit `navigator.language`, keuze onder Meer → Taal, opgeslagen in IndexedDB
2. UI-teksten uit `app.js` naar `taal/nl.js`, daarna `taal/en.js` (±300 teksten per app)
3. Kaarten: extra velden `titel_en`, `opdracht_en`; zonder vertaling valt hij terug op NL. Engels eerst, daarna eventueel Duits/Frans
4. Vragenlijst: alleen officiële vertalingen van WHO-5, PHQ-9, GAD-7 enz. gebruiken, niet zelf vertalen
5. Crisisnummers per taal ✅ (`kern/hulp.js`): NL 113/0800-0113; EN 113 + Engelse chat, Samaritans 116 123, 988, findahelpline.com
6. Test: elke sleutel in `nl.js` bestaat in elke taal; elke kaart heeft een vertaling of een terugval

## Fase 4 – Later
- Print-sets voor Vonk en Slaap (zelfde duplex-opzet als Gelukspoor)
- Verkorte vragenlijst (5 min) met optie tot uitgebreid
- Kaartfeedback van professionals als aparte "praktijktips" op een kaart
- Eventueel APK via TWA (Bubblewrap) voor de Play Store


Volgende taal toevoegen: `taal/xx.js` + `xx` in `TALEN` (kern/i18n.js) + een blok in `kern/hulp.js`; de tests eisen voor elke taal hulpnummers.
