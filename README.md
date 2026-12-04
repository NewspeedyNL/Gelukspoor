<p align="center"><img src="icons/icon-192.png" width="96" alt="Gelukspoor-logo"></p>

# Gelukspoor

Kleine stappen naar wat jou blij maakt. Een korte vragenlijst, daarna een persoonlijk deck van bijna 300 opdrachtkaarten in 15 categorieën dat leert van wat jij ervan vindt.

**Live: https://gelukspoor.nl** · Familie: [Vonk](https://github.com/NewspeedyNL/vonk) (voor stellen) en [Slaap](https://github.com/NewspeedyNL/slaap) (voor het slapengaan)

## Wat de app doet
- **Vragenlijst** (adaptief; snel ±5 min met 35 vragen of volledig ±15 min; snel is later aan te vullen via Meer → `vragenlijst.html?aanvullen`): situatie, welzijn en behoeften. Er zitten erkende lijsten in: WHO-5, PHQ-2→9, GAD-2→7, SWLS, TIPI en AUDIT-C, plus eigen vragen over contact (de De Jong Gierveld-schaal is eruit gehaald: die is niet bedoeld om bij één persoon eenzaamheid vast te stellen). Voorwaarden per lijst: zie `LICENSE-INHOUD.md`.
- **Persoonlijk deck**: het profiel bepaalt het gewicht van elke kaart. Mee wegen: situatie, wat iemand nooit wil, behoeften, contact, persoonlijkheid, interesses, doelen en budget.
- **Kaart voor nu**: na 6 snelle vragen (tijd, energie, zin, binnen of buiten, wie erbij is, budget) kiest de app een passende kaart. Je kunt een andere kaart vragen of een kaart parkeren als je eerst iets moet regelen.
- **Doen**: je geeft een startgevoel, voegt foto's en notities toe en geeft een cijfer na afloop. Opdrachten van meerdere dagen krijgen een tussenstand per dag.
- **Rustig beginnen** (`kern/comfort.js`): elke kaart heeft een niveau 1-3 (`niveauVan` in `engine.js`). De eerste week alleen niveau 1. Een grens-check met 3 voorbeeldkaarten bepaalt het plafond; na 3 kaarten de vraag "Past dit bij je?"; daarna af en toe een uitdaging die het plafond verhoogt als hij bevalt.
- **Leren**: het oordeel top, oké of niets voor mij, met redenen, past de kaart en vergelijkbare kaarten aan (Jaccard ≥ 0,4).
- **Opvolging**: elke 14 dagen een check van 1 minuut (WHO-5). Bij laag welzijn staat de opbouwmodus aan, met kleine kaarten. Na 60 dagen volgt het voorstel om de vragenlijst opnieuw te doen.
- **Veiligheid**: geeft iemand op PHQ-9 vraag 9 een antwoord hoger dan 0, dan toont de app direct een crisisscherm met een hulplijn in de gekozen taal (`kern/hulp.js`: NL 113 en 0800-0113; EN ook Samaritans, 988 en findahelpline.com).
- **Dagboek**: elke dag een stemming (5 smileys), gekoppeld aan de kaarten van die dag, met een weekterugblik. Na minstens 7 dagen kan de app een profielaanpassing per categorie voorstellen; jij beslist.
- **Profielcode**: altijd opnieuw te kopiëren via Meer → Beheer.
- **In de app**: uitleg (Meer → Uitleg), eigen kaarten, back-up en herinnering, inzicht per categorie.

## Privacy
Geen server, geen accounts, geen tracking. **Begin daarom op het apparaat waarmee je blijft werken**: dat staat ook op de site, in de app en in de vragenlijst. Alles staat in IndexedDB op het apparaat (database `gelukspoor`), ook foto's. De back-up is een JSON-bestand. Op iOS hebben apps op het beginscherm eigen opslag, los van Safari. Daarom vraagt de landingspagina iOS-gebruikers eerst te installeren. Als terugvaloptie is er de profielcode (`GS-PROFIEL-1:…`).

## Code
Geen build-stap en geen dependencies: vanilla JS-modules.

| Bestand | Wat |
|---|---|
| `index.html` | landingspagina: uitleg, starten, installeren, familie, privacy |
| `vragenlijst.html` / `vragenlijst.js` | adaptieve vragenlijst, scoring, profiel |
| `app.html` / `app.js` | de PWA: kaarten, logboek, inzicht, meer |
| `cards.js` | kaartdata, **gegenereerd** met `python3 gen_cards.py` uit `lp_data.py` en `lp_extra.py`. Pas niet met de hand aan. |
| `engine.js` | profiel → deckgewichten, leren van feedback |
| `logic.js` | kaart kiezen voor het moment, statistiek, meerdaags, back-up-herinnering |
| `dagboek.js` | stemming, koppeling aan kaarten, weekterugblik, voorstellen |
| `uitleg.js` | tekst van de handleiding in de app |
| `store.js` | IndexedDB (via `kern/store.js`) |
| `kern/hulp.js` | crisis- en hulpnummers per taal |
| `taal/` | vertalingen (`en.js`, `en-kaarten.js`) en `start.js` |
| `professionals.html` | uitleg voor professionals |
| `sw.js` | service worker: eerst het netwerk, de cache als je offline bent |

```bash
npm test          # unit tests (Node 22), draaien ook op GitHub Actions
python3 gen_cards.py   # na wijzigingen in lp_data.py / lp_extra.py
```

Na elke wijziging: `npm run versie` (cache-naam = hash van de bestanden, zie Onderhoud).

## Hosting
GitHub Pages vanaf `main` / `(root)`, met het eigen domein uit `CNAME` (gelukspoor.nl). De DNS staat bij TransIP: 4× A en 4× AAAA naar GitHub Pages, en `www`, `vonk` en `slaap` als CNAME naar `newspeedynl.github.io.`

## Documenten
- [ROADMAP.md](ROADMAP.md): wat af is en wat nog komt
- [LICENSE-INHOUD.md](LICENSE-INHOUD.md): licenties, voorwaarden per vragenlijst en toestemming voor professionals

## Meedoen
Gelukspoor is een eenmansproject. Feedback, ideeën voor kaarten en een kritische blik van professionals (fysio, POH-GGZ, coaches) zijn welkom: open een issue of mail naar info@gelukspoor.nl.

## Disclaimer
Gelukspoor stelt geen diagnose en is geen behandeling. Bij hoge scores adviseert de app de huisarts, bij signalen van een crisis toont hij direct een hulplijn in de gekozen taal.

## Voor professionals
Fysiotherapeuten, POH-GGZ, coaches, pedagogen en anderen mogen de apps en kaarten gratis met cliënten gebruiken, ook in een betaalde praktijk, en kaarten printen voor hun eigen cliënten. Verkopen of opnemen in een betaald product kan alleen in overleg. Uitleg: https://gelukspoor.nl/professionals.html

## Licentie
Code: MIT (`LICENSE`). Kaartteksten en uitleg: CC BY-NC-SA 4.0, met extra toestemming voor professionals om de kaarten met cliënten te gebruiken (`LICENSE-INHOUD.md`). Namen en logo's zijn niet vrijgegeven.

## Onderhoud en gedeelde kern
`kern/` is gelijk in Gelukspoor, Vonk en Slaap: kaartstijl en -interactie (`kaart.css`, `kaart.js`), basis-CSS (`basis.css`), IndexedDB (`store.js`), hulpfuncties (`util.js`), taalmotor (`i18n.js`, `taal-en.js`) en cache-versie (`swversie.mjs`). Gelukspoor heeft daarnaast `hulp.js` (crisisnummers per taal).
- Pas `kern/` alleen aan in `NewspeedyNL/gelukspoor` en kopieer het daarna naar Vonk en Slaap. Daar waarschuwt GitHub Actions (`kern-gelijk`) als een kopie afwijkt.
- Na elke wijziging: `npm run versie`. De cache-naam in `sw.js` wordt dan een hash van alle bestanden; `npm test` faalt als je het vergeet.
- Tests draaien bij elke push en maandelijks. Issues: sjablonen voor kaartideeën, feedback en fouten.

## Talen
Nederlands is de hoofdtaal. Onder Meer → Taal (en rechtsboven op de site) kies je English. Alleen de tekst op het scherm verandert: opslag (lokaal), layout en werking blijven gelijk.
- `kern/i18n.js`: vertaalt de tekst op het scherm via een woordenboek (Nederlands → vertaling), ook meldingen en datums. Onbekende tekst blijft Nederlands.
- `taal/en.js` (UI) en `taal/en-kaarten.js` (kaarten, per nummer). Nieuwe kaart? Voeg een regel toe; de test meldt kaarten zonder vertaling.
- Nieuwe taal: `taal/xx.js` + `xx` in `TALEN` in `kern/i18n.js`.
