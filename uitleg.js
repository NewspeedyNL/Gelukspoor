import { hulpTekst } from "./kern/hulp.js";
// Handleiding, getoond in de app (Meer → Uitleg). Vaste tekst, geen gebruikersdata.
export const UITLEG = [
  { titel: "Wat is Gelukspoor?", html: `<p>Gelukspoor geeft je kaarten met kleine, concrete opdrachten: alleen, met je kinderen, met je partner, buiten, iets maken, iets geks. Je doet er één tegelijk.</p>
    <p>De app leert wat jou goed doet. Hoe vaker je een kaart beoordeelt, hoe beter de volgende kaart past.</p>` },
  { titel: "Beginnen", html: `<ol>
    <li>Doe de <b>vragenlijst</b> (snel ongeveer 5 minuten, volledig ongeveer 15; de snelle kun je later aanvullen) over je situatie, hoe het gaat, wat je nodig hebt en wat je leuk vindt.</li>
    <li>Gelukspoor bouwt daaruit <b>jouw deck</b>: uit bijna 300 kaarten in 15 categorieën krijgen de passende kaarten de grootste kans.</li>
    <li>Op een iPhone: zet de app eerst op je beginscherm en doe de vragenlijst daarna vanuit de app. Lukt dat niet, dan kun je de <b>profielcode</b> plakken via Meer → Beheer.</li></ol>` },
  { titel: "Een kaart trekken", html: `<ol>
    <li>Kies een categorie, of tik op <b>Verras me</b>.</li>
    <li>Beantwoord een paar snelle vragen over nu: hoeveel tijd, hoeveel energie, waar je zin in hebt, binnen of buiten, wie erbij is en het budget.</li>
    <li>Draai de kaart om. Past hij niet? Tik op <b>Andere kaart</b>. Moet je eerst iets regelen, zoals een afspraak of spullen? Tik op <b>parkeer</b>. Geparkeerde kaarten staan op het startscherm.</li></ol>` },
  { titel: "Doen en afronden", html: `<ol>
    <li>Tik op <b>Starten</b> en geef je <b>startgevoel</b> een cijfer van 1 tot 10.</li>
    <li>Doe de opdracht. Je kunt foto's en notities toevoegen. Sommige opdrachten lopen meerdere dagen: dan vul je elke dag een korte <b>tussenstand</b> in.</li>
    <li>Tik op <b>Afronden</b> en geef je gevoel na afloop een cijfer.</li>
    <li>Zeg of de kaart <b>top</b>, <b>oké</b> of <b>niets voor mij</b> was, en waarom.</li></ol>
    <p class="hint">Je kunt meerdere opdrachten tegelijk hebben lopen. Ze staan onder <b>Bezig</b> op het startscherm.</p>` },
  { titel: "Hoe de app leert", html: `<ul>
    <li>Je oordeel maakt de kaart en vergelijkbare kaarten vaker of minder vaak.</li>
    <li>"Niets voor mij" zet een kaart uit. In Meer → Beheer kun je hem terugzetten.</li>
    <li>Elke twee weken vraagt de app om een <b>check van 1 minuut</b> (5 vragen). Gaat het minder goed, dan krijg je eerst kleine, haalbare kaarten.</li>
    <li>Na twee maanden stelt de app voor om de vragenlijst opnieuw te doen, zodat je ziet wat er veranderd is.</li></ul>` },
  { titel: "Rustig beginnen", html: `<ul>
    <li><b>Eerste week:</b> je krijgt alleen rustige, haalbare kaarten. Sommige categorieën gaan daarna pas open.</li>
    <li><b>Grens-check:</b> je ziet drie voorbeeldkaarten en zegt wat bij je past. Die kaarten hoef je niet te doen. Opnieuw doen kan in Meer → Beheer.</li>
    <li>Na 3 kaarten vraagt de app of het bij je past. Te makkelijk? Dan komt er eerder meer bij. Niet je ding? Dan kies je uit kaarten van andere categorieën.</li>
    <li><b>Uitdaging:</b> af en toe vraagt de app of je zin hebt in een spannendere kaart. Beviel die, dan komen zulke kaarten vaker.</li></ul>` },
  { titel: "Dagboek en voorstellen", html: `<ul>
    <li>Geef elke avond je dag een smiley (😞 tot 😄). Dat kan in één tik op het startscherm of in het <b>Dagboek</b>, waar je ook meer kunt schrijven.</li>
    <li>Het dagboek koppelt je stemming aan de kaarten die je die dag deed. Op zondag en maandag krijg je een terugblik op je week.</li>
    <li>Na minstens 7 dagen met een stemming kan de app een <b>voorstel</b> doen, bijvoorbeeld een categorie vaker laten komen. Jij beslist: ja of nee. Wat je aannam, kun je in Meer → Beheer terugdraaien.</li></ul>` },
  { titel: "Tips", html: `<ul>
    <li>Mix: drie verschillende categorieën per week werkt beter dan steeds dezelfde.</li>
    <li>Begin klein. Een kaart van 10 minuten die je doet, is meer waard dan een grote die blijft liggen.</li>
    <li>Kijk af en toe in <b>Inzicht</b>: welke categorieën geven jou het meeste op?</li></ul>` },
  { titel: "Je gegevens", html: `<p>Je antwoorden, je logboek en je foto's staan alleen op deze telefoon. Er is geen account en niets gaat naar een server. Maak af en toe een <b>back-up</b> via Meer, zeker voordat je van telefoon wisselt.</p>` },
  { titel: "Hulp nodig?", html: `<p>Gelukspoor stelt geen diagnose en vervangt geen hulpverlener. Blijft het somber? Praat met je huisarts. Denk je aan doodgaan? ${hulpTekst()}</p>` },
];
