# Extra kaarten (nr 101+): allemaal binnen één dag af te ronden.
# Thema's gebaseerd op lijsten met plezierige activiteiten uit gedragsactivatie (o.a. Pleasant Events Schedule)
# en dagelijkse geluksacties; teksten zijn eigen Nederlandse kaarten.
# Regel: cat|titel|opdracht|duur|budget|nodig|min plek energie zin [moment]

NEW_CATS = [
 ("Z", "Zorg voor jezelf", "Lijf en hoofd opladen"),
 ("C", "Cultuur & uit", "Zien, horen, beleven"),
 ("H", "Iets geven", "Goed doen voor een ander"),
 ("L", "Lekker eten", "Koken, proeven, samen eten"),
 ("D", "Thuis & tuin", "Je plek fijner maken"),
]

EXTRA = """
A|Koffie op een nieuwe plek|Ga in je eentje koffie drinken op een plek waar je nog nooit was. Telefoon in je zak, 20 minuten om je heen kijken.|45 min|tot €25|portemonnee|45 x 1 r
A|Brief aan jezelf|Schrijf een brief aan jezelf van een jaar geleden. Wat zou je hem vertellen? Lees hem daarna hardop voor.|20 min|gratis|pen en papier|20 i 1 r
A|Telefoonvrije middag|Leg je telefoon vier uur in een la. Doe waar je zin in hebt en merk wat er gebeurt.|4 uur|gratis|-|240 x 1 r a
A|Een heel album|Luister liggend een heel album van begin tot eind, zonder iets anders te doen.|45 min|gratis|koptelefoon|45 i 1 r
A|Dagdromen|Ga 15 minuten zitten met een kop thee en laat je gedachten gaan. Niets hoeft.|15 min|gratis|thee|15 i 1 r
A|Zonsondergang|Zoek een plek met vrij uitzicht en kijk naar de zonsondergang, van begin tot eind.|45 min|gratis|jas|45 o 1 r a
A|Verrassingsboek|Ga naar de bibliotheek en neem één boek mee dat je normaal nooit zou kiezen. Lees vandaag het eerste hoofdstuk.|1 uur|gratis|bibliotheekpas|60 x 1 r
A|Tien keer dankbaar|Schrijf tien dingen op waar je vandaag dankbaar voor bent. Het laatste is het moeilijkst, en vaak het mooiste.|10 min|gratis|pen en papier|10 i 1 r
A|Podcastwandeling|Kies een podcast over iets waar je nieuwsgierig naar bent en luister hem tijdens een wandeling.|1 uur|gratis|oordopjes|60 o 2 a
A|Avond voor jezelf|Plan vanavond niets voor anderen. Kies zelf: film, bad, boek of game. Zeg het vooraf tegen je huisgenoten.|3 uur|gratis|-|180 i 1 r a
K|Hut bouwen|Bouw met dekens, stoelen en kussens een hut in de woonkamer en eet er samen in.|2 uur|gratis|dekens, kussens|120 i 2 m
K|Speurtocht in huis|Verstop tien briefjes met aanwijzingen in en om het huis. Bij het laatste briefje ligt een kleine verrassing.|1 uur|gratis|papier, traktatie|60 x 2 m
K|Pannenkoekenwedstrijd|Wie bakt de mooiste of gekste pannenkoek? Iedereen kiest zijn eigen beleg, daarna samen opeten.|1,5 uur|tot €25|pannenkoekmix|90 i 2 m a
K|Kinderboerderij|Ga samen naar de kinderboerderij en laat de kinderen kiezen bij welk dier jullie het langst blijven.|2 uur|gratis|-|120 o 1 s
K|Spelletjesmiddag|Speel drie bordspellen achter elkaar. De winnaar kiest wat er vanavond gegeten wordt.|2 uur|gratis|bordspellen|120 i 1 s a
K|Stoepkrijtstad|Teken samen met stoepkrijt een hele stad, een parcours of een monster op de stoep.|1 uur|tot €25|stoepkrijt|60 o 2 m
K|Ja-middag|Een middag lang zeg je ja tegen elke redelijke wens van je kind. Spreek vooraf samen de grenzen af.|3 uur|wisselt|-|180 x 2 s a
K|Zaklampwandeling|Wandel na het donker met zaklampen. Zoek dieren, schaduwen en spannende geluiden.|45 min|gratis|zaklampen|45 o 2 v a
K|Fotojacht|Maak een lijstje: iets roods, iets ronds, iets grappigs. Wie heeft als eerste van alles een foto?|1 uur|gratis|telefoon|60 o 2 a
K|Bakmiddag|Bak samen koekjes of cupcakes. De kinderen versieren helemaal zelf en jullie brengen er een paar naar de buren.|2 uur|tot €25|bakspullen|120 i 2 m
V|Wandelen zonder telefoon|Wandel samen een uur, telefoons thuis. Vraag: wat houdt je de laatste tijd bezig?|1 uur|gratis|-|60 o 2 s
V|Samen een nieuw recept|Kies samen een recept dat jullie nooit maakten, doe samen boodschappen en kook het samen.|2 uur|tot €25|ingrediënten|120 i 2 m a
V|Vragen die verbinden|Stel elkaar een deel van de 36 vragen van Arthur Aron (online te vinden). Neem voor elk antwoord de tijd.|1 uur|gratis|telefoon|60 i 1 s a
V|Ontbijt op bed|Maak een ontbijt op bed voor je partner met iets wat hij of zij echt lekker vindt.|30 min|tot €25|ontbijt|30 i 1 s o
V|Jullie eerste jaar|Kijk samen naar foto's van jullie eerste jaar en vertel elkaar wat je je herinnert.|1 uur|gratis|foto's|60 i 1 s a
V|Dansen in de kamer|Zet jullie nummer op en dans samen in de woonkamer, hoe ongemakkelijk ook.|15 min|gratis|muziek|15 i 2 s a
V|Drie keer waardering|Vertel je partner drie concrete dingen die je deze week in hem of haar waardeerde.|10 min|gratis|-|10 i 1 s
V|Picknick voor twee|Pak een kleed en iets lekkers en ga samen picknicken, ook als het fris is.|2 uur|tot €25|kleed, eten|120 o 1 s
V|Toerist in eigen stad|Bezoek samen iets in jullie eigen woonplaats waar je nooit kwam: een museum, uitkijkpunt of café.|3 uur|tot €75|-|180 o 2 s
V|Om de beurt masseren|Geef elkaar om de beurt een massage van 15 minuten, gewoon om te ontspannen.|30 min|gratis|massageolie|30 i 1 r a
F|Zomaar bellen|Bel iemand die je al een tijd niet sprak. Geen reden nodig.|20 min|gratis|telefoon|20 i 1 s
F|Spelletjesavond|Nodig twee of drie vrienden uit voor een spelletjesavond. Iedereen neemt iets te eten mee.|3 uur|tot €25|spellen|180 i 1 s a
F|Echte kaart|Stuur een kaart per post naar iemand die je mist. Schrijf waarom je aan hem of haar dacht.|15 min|tot €25|kaart, postzegel|15 i 1 s
F|Samen aan tafel|Kook voor iemand of ga samen eten. Vraag naar iets waar je nooit naar vroeg.|2 uur|tot €25|-|120 x 1 s a
F|Wandelafspraak|Spreek met een vriend of familielid af om te wandelen in plaats van op de bank te zitten.|1,5 uur|gratis|-|90 o 2 s
F|Drie spraakberichten|Stuur drie mensen een spraakbericht van een minuut met iets wat je aan ze waardeert.|10 min|gratis|telefoon|10 i 1 s
F|Familieverhaal|Vraag een ouder of grootouder naar een verhaal uit hun jeugd dat je nog niet kent. Neem het op als dat mag.|1 uur|gratis|telefoon|60 x 1 s
F|Filmavond van toen|Nodig iemand uit voor een film die jullie allebei vroeger goed vonden.|3 uur|gratis|-|180 i 1 s a
F|Klusmaatje|Help een vriend of familielid een middag met een klus.|3 uur|gratis|-|180 x 2 s
F|Oude vriend|Zoek iemand van vroeger op en stel voor om koffie te drinken. Stuur het bericht vandaag.|15 min|gratis|telefoon|15 i 1 s
N|Praatje met de buren|Maak een praatje van een paar minuten met een buur die je nog niet echt kent.|10 min|gratis|-|10 o 1 s
N|Proefles|Doe een gratis proefles van iets wat je nooit deed: yoga, schaken, boksen of zingen.|1,5 uur|tot €25|-|90 x 2 s
N|Vrijwilligersmiddag|Help een middag mee bij een vrijwilligersactie, zoals NLdoet of een buurtschoonmaak.|3 uur|gratis|-|180 o 2 s
N|Meedoen bij Repair Café|Neem iets kapots mee naar een Repair Café, kijk mee en maak een praatje.|2 uur|gratis|kapot apparaat|120 i 1 s
N|Hond van de buren|Vraag in de buurt of je een middag iemands hond mag uitlaten.|1 uur|gratis|-|60 o 2 s
N|Hobbybijeenkomst|Zoek een bijeenkomst over een hobby van je en ga er alleen heen.|2 uur|wisselt|-|120 x 2 s a
N|Drie complimenten|Geef vandaag drie onbekenden een gemeend compliment.|5 min|gratis|-|5 x 1 s
N|Op de markt|Vraag op de markt een kraamhouder naar zijn favoriete product en waarom.|1 uur|tot €25|-|60 o 1 s
N|Open dag|Bezoek een open dag: brandweer, molen, bedrijf of vereniging. Stel minstens één vraag.|2 uur|gratis|-|120 x 1 s
N|Taalcafé|Ga een uurtje naar een taalcafé en help iemand met Nederlands praten.|1,5 uur|gratis|-|90 i 1 s
B|Nieuwe route|Loop of fiets een uur over een route die je nog nooit nam. Sla af waar je normaal rechtdoor gaat.|1 uur|gratis|-|60 o 2 a
B|Koffie bij zonsopkomst|Sta vroeg op en kijk buiten naar de zonsopkomst, met een thermosfles koffie.|45 min|gratis|thermosfles|45 o 1 r o
B|Langzaam door het bos|Wandel een uur heel langzaam door een bos. Let op geuren, geluiden en licht.|1 uur|gratis|-|60 o 1 r
B|Zwemuurtje|Zwem een half uur baantjes of dobber rond in een zwembad of meer.|1 uur|tot €25|zwemspullen|60 x 2 a
B|Sterrenkijken|Ga naar een donkere plek en kijk een half uur naar de sterren, met een sterren-app erbij.|1 uur|gratis|deken, app|60 o 1 r a
B|Langs de vloedlijn|Ga naar het strand en loop een uur langs de vloedlijn, wat voor weer het ook is.|3 uur|gratis|-|180 o 2 a
B|Fietsen naar een terras|Fiets naar een café of uitspanning op 15 km afstand en weer terug.|3 uur|tot €25|fiets|180 o 2 a
B|Yoga thuis|Doe een yogales van 20 minuten via YouTube.|20 min|gratis|matje|20 i 1 a o
B|Klimbos|Ga naar een klimbos of touwparcours in de buurt.|3 uur|tot €75|-|180 o 3 v
B|Regenwandeling|Trek je regenkleding aan en ga juist nu wandelen. Spring in minstens één plas.|45 min|gratis|regenjas|45 o 2 a
S|Kartbaan|Rijd een sessie op een kartbaan en probeer je eigen rondetijd te verbeteren.|1,5 uur|tot €75|-|90 i 2 v
S|Trampolinepark|Spring een uur in een trampolinepark.|1,5 uur|tot €25|-|90 i 3 v
S|Lasergamen|Speel een potje lasergame of paintball met vrienden.|2 uur|tot €75|-|120 x 3 v
S|Achtbaan|Ga naar een pretpark en neem de spannendste achtbaan minstens één keer.|8 uur|€75+|-|480 o 2 v
S|Escaperoom|Speel een escaperoom met vrienden of familie.|1,5 uur|tot €75|-|90 i 2 v
S|Heuvel af|Ga sleeën, skeeleren of met een step een heuvel af. Kies wat bij het seizoen past.|2 uur|gratis|slee of step|120 o 3 v
S|Wildwaterbaan|Ga naar een zwembad met een wildwaterbaan of grote glijbaan.|2 uur|tot €25|zwemspullen|120 i 2 v
S|Bijlwerpen|Probeer een uur bijlwerpen of boogschieten.|1,5 uur|tot €75|-|90 i 2 v
M|Iets repareren|Repareer vandaag iets wat al lang kapot ligt. Zoek de uitleg op YouTube.|1 uur|gratis|gereedschap|60 i 2 m
M|Kraanvogel vouwen|Vouw een origami-kraanvogel met een filmpje erbij. Daarna een tweede, zonder te kijken.|30 min|gratis|papier|30 i 1 m
M|Trucje in een uur|Kies iets kleins: jongleren, een kaarttruc of op je vingers fluiten. Oefen een uur.|1 uur|gratis|-|60 i 1 m
M|Brood bakken|Bak een eenvoudig brood vanaf de basis.|3 uur|gratis|bloem, gist|180 i 1 m
M|Buiten schetsen|Ga met een schetsboek naar buiten en teken 30 minuten één gebouw of boom.|45 min|gratis|schetsboek|45 o 1 m
M|Fotothema|Maak in één middag tien foto's rond één thema: lijnen, rood of schaduwen.|2 uur|gratis|telefoon|120 o 1 m a
M|Workshop van een dagdeel|Doe een workshop van een dagdeel: pottenbakken, smeden of kaarsen maken.|3 uur|tot €75|-|180 i 2 m
M|Stekjes|Zet stekjes van een kamerplant in water. Er een weggeven mag later.|20 min|gratis|plant, glas|20 i 1 m
M|Van link naar link|Kies een onderwerp en lees een uur door op Wikipedia, van link naar link. Schrijf op wat je het meest verraste.|1 uur|gratis|laptop|60 i 1 m
M|Bouwpakket|Bouw een setje lego of een modelbouwpakket in één keer af.|2 uur|tot €25|bouwpakket|120 i 1 m
G|Dobbelmiddag|Maak een lijstje van zes opties en laat een dobbelsteen bepalen wat je vanmiddag doet.|3 uur|wisselt|dobbelsteen|180 x 2 v a
G|Omgekeerde dag|Eet vandaag avondeten als ontbijt en ontbijt als avondeten.|30 min|gratis|-|30 i 1 v
G|Onbekende keuken|Eet in een restaurant met een keuken die je nog nooit probeerde.|2 uur|tot €75|-|120 x 1 v a
G|Andere hand|Teken een portret van iemand met je niet-schrijfhand.|15 min|gratis|papier|15 i 1 v
G|Film van een ander|Laat een vriend een film kiezen en ga er alleen heen.|2,5 uur|tot €25|-|150 i 1 v a
G|Gekke hoed|Doe de boodschappen met een gekke hoed of een opvallend kledingstuk.|30 min|gratis|hoed|30 x 1 v
G|Meekijken|Vraag een lokale ondernemer of je een uur mag meekijken bij zijn werk.|1 uur|gratis|-|60 x 2 v
G|Allereerste keer|Doe vandaag één ding dat je echt nog nooit deed, hoe klein ook. Schrijf het op.|1 uur|wisselt|-|60 x 2 v
T|Playlist van vroeger|Maak een playlist met muziek uit je tienertijd en luister hem helemaal af.|1 uur|gratis|koptelefoon|60 i 1 r
T|Terug naar toen|Ga naar een plek uit je jeugd: je oude school, straat of speeltuin. Wat voel je?|2 uur|gratis|-|120 o 1 r
T|Album van dit jaar|Kies twintig foto's van het afgelopen jaar en maak er een klein album of collage van.|2 uur|tot €25|foto's|120 i 1 m
T|Snoep van vroeger|Koop het snoep of de snack van vroeger en eet het bewust op.|15 min|tot €25|-|15 x 1 r
T|Beste dag ooit|Schrijf je beste dag ooit zo gedetailleerd mogelijk op. Wat zat erin dat je vaker wilt?|30 min|gratis|pen en papier|30 i 1 r
T|Film uit je jeugd|Kijk een film die je als kind geweldig vond.|2 uur|gratis|-|120 i 1 r a
Z|Lang bad|Neem een lang bad of een extra lange warme douche. Kaarsje, muziek, geen telefoon.|45 min|gratis|-|45 i 1 r a
Z|Vroeg naar bed|Ga vanavond een uur eerder naar bed. Een half uur ervoor gaan de schermen uit.|1 uur|gratis|-|60 i 1 r a
Z|Powernap|Doe een dutje van 20 minuten. Zet een wekker.|20 min|gratis|wekker|20 i 1 r
Z|Kleurrijke lunch|Maak een lunch met minstens drie kleuren groente en eet hem zonder scherm.|30 min|tot €25|-|30 i 1 r
Z|Vierkant ademen|Doe vijf minuten box-ademhaling: 4 tellen in, 4 vast, 4 uit, 4 vast.|5 min|gratis|-|5 i 1 r
Z|Bodyscan|Doe een geleide bodyscan van 15 minuten via een app of YouTube.|15 min|gratis|oordopjes|15 i 1 r
Z|Saunamiddag|Ga een middag naar de sauna of een wellness.|4 uur|€75+|badjas|240 i 1 r
Z|Naar de kapper|Ga naar de kapper of barbier, ook als het nog niet echt hoeft.|1 uur|tot €75|-|60 x 1 r
Z|Water en fruit|Drink vandaag acht glazen water en eet twee stuks fruit. Zet een streepje per glas.|door de dag|gratis|-|10 i 1 r
Z|Rek na het werk|Doe na je werk tien minuten rekoefeningen voor nek, schouders en rug.|10 min|gratis|-|10 i 1 a a
Z|Zorgen op papier|Schrijf tien minuten alles op wat je zorgen baart. Kies er één en schrijf één kleine stap op.|10 min|gratis|pen en papier|10 i 1 r
Z|Bewust nee|Zeg vandaag één keer bewust nee tegen iets waar je eigenlijk geen zin in hebt.|5 min|gratis|-|5 x 1 r
Z|Die ene afspraak|Maak vandaag die afspraak die je al weken uitstelt: tandarts, huisarts of garage.|15 min|gratis|telefoon|15 i 1 r
Z|Schone lakens|Verschoon je bed en ga vanavond in frisse lakens liggen.|20 min|gratis|lakens|20 i 1 r
Z|Rondje na het eten|Maak na het avondeten een wandeling van 15 minuten.|15 min|gratis|-|15 o 1 a a
Z|Telefoon opruimen|Ontvolg tien accounts waar je je slechter door voelt en zet meldingen van twee apps uit.|15 min|gratis|telefoon|15 i 1 r
Z|Theemoment|Zet een pot thee, neem er de tijd voor en doe verder niets.|20 min|tot €25|thee|20 i 1 r
Z|Blote voeten|Loop tien minuten op blote voeten door gras of zand.|10 min|gratis|-|10 o 1 r
Z|Verzorgen|Neem een kwartier voor je huid: masker, crème of gewoon rustig scheren.|15 min|tot €25|-|15 i 1 r a
Z|Hulp vragen|Vraag vandaag iemand om hulp bij iets kleins. Merk hoe dat voelt.|10 min|gratis|-|10 x 1 s
C|Vijf werken|Bezoek een museum en kijk naar maar vijf werken, maar dan wel goed.|2 uur|tot €25|museumkaart|120 i 1 r
C|Bioscoop|Ga naar een film in de bioscoop, het liefst in de grote zaal.|2,5 uur|tot €25|-|150 i 1 r a
C|Klein podium|Ga naar een optreden in een café of op een klein podium.|3 uur|tot €25|-|180 i 2 s a
C|Theater|Ga naar een voorstelling in het theater.|3 uur|tot €75|-|180 i 1 s a
C|Stadswandeling|Doe een stadswandeling met gids of een audiotour door een stad.|2 uur|gratis|-|120 o 2 r
C|Kasteel of fort|Bezoek een kasteel, fort of landgoed in de buurt.|3 uur|tot €25|-|180 o 2 r
C|Concert|Ga naar een concert van iemand die je al jaren wilt zien.|4 uur|€75+|-|240 i 2 s a
C|Botanische tuin|Ga naar een botanische tuin of kas en zoek de vreemdste plant.|2 uur|tot €25|-|120 o 1 r
C|Dierentuin|Bezoek een dierentuin en blijf een kwartier bij één dier kijken.|4 uur|tot €75|-|240 o 2 r
C|Comedyavond|Ga naar een comedyavond of open podium en kijk alleen.|2,5 uur|tot €25|-|150 i 1 s a
C|Planetarium|Ga naar een planetarium of volkssterrenwacht.|2 uur|tot €25|-|120 i 1 r
C|Lezing|Ga naar een lezing in de bibliotheek, op een universiteit of in een café.|2 uur|gratis|-|120 i 1 m a
C|Filmhuis|Kijk een film in een filmhuis, zonder vooraf de trailer te zien.|2,5 uur|tot €25|-|150 i 1 r a
C|Vlooienmarkt|Struin over een rommelmarkt en koop iets van maximaal vijf euro.|2 uur|tot €25|contant geld|120 o 1 r
C|Naar binnen|Ga een monumentaal gebouw binnen waar je vaak langs loopt.|1 uur|gratis|-|60 x 1 r
C|Galerie|Bezoek een galerie of kleine expositie.|1 uur|gratis|-|60 i 1 r
C|Orgel of koor|Ga naar een orgel- of koorconcert in een kerk.|1,5 uur|gratis|-|90 i 1 r a
C|Evenement in de buurt|Ga naar een klein festival, braderie of evenement in de buurt.|6 uur|tot €75|-|360 o 2 s
C|Boekentip|Ga naar een boekwinkel en vraag de verkoper om een tip die bij je past.|1 uur|tot €25|-|60 i 1 s
C|Molen bezoeken|Bezoek een draaiende molen of ambachtswerkplaats en vraag hoe het werkt.|1,5 uur|gratis|-|90 o 1 m
H|Anoniem iets aardigs|Doe iets aardigs voor iemand zonder dat hij weet dat jij het was.|15 min|wisselt|-|15 x 1 s
H|Koffie meenemen|Neem koffie of iets lekkers mee voor een collega.|5 min|tot €25|-|5 x 1 s o
H|Tien dingen weg|Zoek tien spullen die je niet meer gebruikt en geef ze weg of breng ze naar de kringloop.|1 uur|gratis|tas|60 i 2 m
H|Bedankbrief|Schrijf iemand een brief over wat hij voor je betekend heeft. Geef hem of lees hem voor.|30 min|gratis|pen en papier|30 i 1 s
H|Boodschappen voor een ander|Doe boodschappen voor een oudere buur of iemand die het druk heeft.|1 uur|gratis|-|60 o 2 s
H|Voedselbank|Koop een tas houdbare producten en breng ze naar een inzamelpunt van de voedselbank.|30 min|tot €25|-|30 x 1 s
H|Zwerfvuil prikken|Prik een half uur zwerfvuil in je straat of park.|30 min|gratis|vuilniszak, handschoenen|30 o 2 a
H|Donor worden|Meld je aan als bloed- of plasmadonor, of ga doneren als je al donor bent.|1 uur|gratis|-|60 i 1 s
H|Goede recensie|Schrijf een goede recensie voor een lokale zaak waar je tevreden over bent.|10 min|gratis|telefoon|10 i 1 s
H|Zomaar bloemen|Breng zomaar een bos bloemen naar iemand.|20 min|tot €25|-|20 x 1 s
H|Een uur gezelschap|Bied een uur aan iemand die vaak alleen is: een wandeling, koffie of een spelletje.|1 uur|gratis|-|60 x 1 s
H|Iets leren aan een ander|Leer iemand iets wat jij goed kunt.|1 uur|gratis|-|60 x 1 s
H|Bewust bedanken|Bedank vandaag bewust een buschauffeur, kassamedewerker of postbode.|5 min|gratis|-|5 x 1 s
H|Bakken voor de buren|Bak iets lekkers en breng het rond bij de buren.|2 uur|tot €25|bakspullen|120 i 2 s
H|Goed doel|Kies een goed doel dat je raakt en doneer een bedrag dat je geen pijn doet.|10 min|wisselt|-|10 i 1 r
H|Alleen luisteren|Vraag iemand hoe het echt met hem gaat en luister alleen. Geen advies.|20 min|gratis|-|20 x 1 s
H|Speelgoed doorgeven|Zoek met de kinderen speelgoed uit om weg te geven.|45 min|gratis|-|45 i 1 m
H|De weg wijzen|Help iemand die iets zoekt of verdwaald lijkt, nog voordat hij het vraagt.|5 min|gratis|-|5 o 1 s
H|Minibieb|Zet een boek dat je mooi vond in een minibieb, met een briefje erin.|15 min|gratis|boek|15 o 1 s
H|Oppas aanbieden|Bied vrienden met kleine kinderen een avond gratis oppas aan.|4 uur|gratis|-|240 i 1 s a
L|Nieuw ingrediënt|Kook vandaag iets met een ingrediënt dat je nooit gebruikte.|1,5 uur|tot €25|-|90 i 2 m a
L|Wereldkeuken thuis|Kook een gerecht uit een land waar je ooit heen wilt.|2 uur|tot €25|-|120 i 2 m a
L|Pizza vanaf de basis|Maak pizza met zelfgemaakt deeg.|2 uur|tot €25|-|120 i 2 m a
L|Blinde proeverij|Koop vijf soorten kaas, chocolade of koffie en proef ze blind.|45 min|tot €25|-|45 i 1 r
L|Uitgebreid ontbijten|Ga ergens uitgebreid ontbijten of brunchen.|1,5 uur|tot €25|-|90 x 1 r o
L|Grote pan soep|Maak een grote pan soep en vries porties in of deel ze uit.|1,5 uur|tot €25|-|90 i 1 m
L|Winterbarbecue|Steek de barbecue aan, ook als het geen zomer is.|2 uur|tot €25|bbq|120 o 2 s a
L|Lunch buiten|Maak een lunchpakket en eet het op een mooie plek buiten.|1 uur|gratis|-|60 o 1 r
L|Marktdiner|Ga naar de markt en kook vanavond alleen met wat je daar kocht.|2,5 uur|tot €25|-|150 x 2 m
L|Toetje op dinsdag|Maak een uitgebreid dessert op een gewone doordeweekse dag.|1 uur|tot €25|-|60 i 1 m a
L|Langzaam eten|Eet één maaltijd heel bewust en leg je bestek neer tussen elke hap.|30 min|gratis|-|30 i 1 r
L|Kroketvergelijking|Haal bij twee zaken hetzelfde, zoals een kroket of friet, en vergelijk.|1 uur|tot €25|-|60 x 1 v
L|Driegangendiner|Kook een driegangendiner voor vrienden.|4 uur|tot €75|-|240 i 2 s a
L|IJs halen|Loop of fiets naar de beste ijszaak in de buurt.|45 min|tot €25|-|45 o 1 r
L|Zelf pesto of hummus|Maak zelf pesto, hummus of jam.|1 uur|tot €25|-|60 i 1 m
L|Sushi rollen|Rol zelf sushi met een startpakket.|1,5 uur|tot €25|-|90 i 1 m a
L|Dat ene restaurant|Ga eten op een plek die al lang op je lijstje staat.|2 uur|tot €75|-|120 x 1 s a
L|Lievelingseten van vroeger|Maak het lievelingsgerecht uit je jeugd na.|1,5 uur|tot €25|-|90 i 1 r a
L|Nieuwe koffie|Zet koffie op een nieuwe manier: filter, french press of cold brew.|30 min|tot €25|-|30 i 1 m o
L|Zelf plukken|Ga plukken bij een pluktuin of boerderij.|2 uur|tot €25|-|120 o 2 a
D|Eén la|Ruim vandaag één la of kast helemaal op.|30 min|gratis|-|30 i 1 m
D|Kamer anders|Zet een kamer anders in. Kleine wijziging, frisse blik.|1 uur|gratis|-|60 i 2 m
D|Nieuwe kamerplant|Koop een kamerplant en geef hem een goede plek.|45 min|tot €25|-|45 i 1 r
D|Uurtje tuin|Werk een uur in de tuin of op het balkon: wieden, snoeien, planten.|1 uur|gratis|tuingereedschap|60 o 2 a
D|Zaaien|Plant bloembollen of zaai kruiden in een pot.|30 min|tot €25|potgrond|30 x 1 m
D|Fotowand|Print vijf favoriete foto's en hang ze op.|1 uur|tot €25|lijstjes|60 i 1 m
D|Sfeerlicht|Maak de kamer vanavond sfeervol: kaarsjes, lampjes en een dekentje.|15 min|gratis|-|15 i 1 r a
D|Klus van de lijst|Doe één klus die al maanden op je lijstje staat.|1 uur|gratis|gereedschap|60 i 2 m
D|Ramen lappen|Lap de ramen en kijk daarna bewust naar buiten.|1 uur|gratis|emmer|60 x 2 a
D|Vogels voeren|Hang een vetbol of vogelhuisje op en kijk wie er langskomt.|20 min|tot €25|-|20 o 1 r
D|Leeshoek|Maak een fijne lees- of zithoek met een stoel, lamp en deken.|1 uur|gratis|-|60 i 1 m
D|Kledingkast|Haal alles uit je kledingkast wat je een jaar niet droeg.|1 uur|gratis|-|60 i 1 m
D|Verse bloemen|Zet verse bloemen neer of brand een geurkaars.|10 min|tot €25|-|10 i 1 r
D|Lege werkplek|Maak je bureau leeg en zet alleen terug wat je echt nodig hebt.|30 min|gratis|-|30 i 1 m
D|Moestuinbak|Zet een kleine moestuinbak neer en plant er iets eetbaars in.|1,5 uur|tot €25|-|90 o 2 m
D|Muziek in huis|Laat vandaag muziek spelen in huis in plaats van de tv.|door de dag|gratis|-|10 i 1 r
D|Vuurkorf|Stook een vuurkorf in de tuin en zit er een avond bij.|2 uur|tot €25|vuurkorf, hout|120 o 1 r a
D|Zelf decoratie maken|Maak een kleine decoratie voor in huis: een krans, schilderijtje of mobile.|1,5 uur|tot €25|-|90 i 1 m
D|Schuur of zolder|Ruim een uur de schuur, garage of zolder op.|1 uur|gratis|-|60 i 2 m
D|Hangmat|Lig een half uur in een hangmat of tuinstoel en doe niets.|30 min|gratis|-|30 o 1 r
"""
