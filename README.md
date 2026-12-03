# Gelukspoor ✦

Kleine stappen terug naar wat je blij maakt. Eerst een vragenlijst, daarna een persoonlijk deck van bijna 300 opdrachtkaarten in 15 categorieën (bijna allemaal dezelfde dag af te ronden) dat van je feedback leert.

Live: **https://gelukspoor.nl** (vanaf GitHub Pages). Zusterapps: [Vonk](https://vonk.gelukspoor.nl) en [Slaap](https://slaap.gelukspoor.nl).

## Opbouw van de site
| Pagina | Wat |
|---|---|
| `index.html` | Landingspagina: uitleg, starten, installeren, privacy |
| `vragenlijst.html` | Adaptieve vragenlijst (±15 min). Het profiel wordt direct in de app-database gezet |
| `app.html` | De PWA (kaarten, logboek, inzicht, beheer) |
| `privacy.html` | Privacyverklaring |

**Geen server, geen accounts.** Alles staat in IndexedDB op het apparaat (`store.js`, database `gelukspoor`). De vragenlijst en de app draaien op hetzelfde domein en delen dus dezelfde database. Op iOS hebben apps op het beginscherm eigen opslag, los van Safari. Daarom vraagt de landingspagina iOS-gebruikers om eerst te installeren. Als terugvaloptie is er de profielcode (`GS-PROFIEL-1:…`).

## Code
- `cards.js`: kaartdata, gegenereerd met `python3 gen_cards.py` uit `lp_data.py`
- `vragenlijst.js`: vragen, scoring (WHO-5, PHQ-2→9, GAD-2→7, SWLS, De Jong Gierveld-6, TIPI, AUDIT-C) en profiel
- `engine.js`: profiel → deckgewichten, leren van feedback
- `logic.js`: kaart kiezen voor het moment, statistiek, meerdaagse opdrachten
- `store.js`: IndexedDB
- `app.js`: UI
- `npm test`: unit tests (Node 22, geen dependencies). Ze draaien automatisch op GitHub Actions.

Na elke wijziging verhoog je `CACHE` in `sw.js` (`gelukspoor-v2`, …), zodat geïnstalleerde apps de update ophalen.

## Hosten (GitHub Pages)
1. Ga in de repo naar **Settings → Pages → Deploy from a branch**, kies `main` en `/ (root)`.
2. De app staat dan op `https://newspeedynl.github.io/gelukspoor/`. Alle paden zijn relatief, dus dat werkt zonder aanpassingen.

### Later: overstappen naar gelukspoor.nl
1. Voeg een bestand `CNAME` toe met als inhoud `gelukspoor.nl` en zet bij Pages **Enforce HTTPS** aan.
2. Let op: een app die al vanaf github.io is geïnstalleerd, houdt zijn eigen opslag. Maak daar eerst een back-up (Meer → Back-up) en zet die terug in de nieuwe app.
3. DNS bij je registrar:
   - `A` @ → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `AAAA` @ → `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
   - `CNAME` www → `newspeedynl.github.io`

## Disclaimer
Gelukspoor stelt geen diagnose. Bij hoge scores adviseert de app de huisarts, bij signalen van een crisis toont hij 113.
