# Ontwerp en werking

Per onderdeel: hoe het werkt, waar de code staat en welke keuzes bewust zijn gemaakt. Lees het betreffende stuk voordat je iets wijzigt, en werk het bij als een keuze verandert.

- [Uitgangspunten](#uitgangspunten)
- [Indeling en opslag](#indeling-en-opslag)
- [Weergaven en startpagina](#weergaven-en-startpagina)
- [Tabbladen](#tabbladen)
- [Tegels](#tegels)
- [Apparaten](#apparaten)
- [Detailblad](#detailblad)
- [Geschiedenis en grafieken](#geschiedenis-en-grafieken)
- [Formule 1](#formule-1)
- [Uiterlijk](#uiterlijk)
- [Integratie](#integratie)

## Uitgangspunten

### Alleen gemelde standen

Het dashboard toont alleen standen die Home Assistant heeft gemeld. Tik je op verwarmen, dan staat er pas "Verwarmt" als de thermostaat dat meldt.

- `entity.state` en `entity.attributes` zijn altijd echt. Een aangevraagde maar nog niet bevestigde waarde staat in `entity._requested` (`src/hass/requested.js`) en geeft alleen een signaal dat er iets onderweg is (`.is-pending`, een streepje op een schuif).
- Er zijn twee uitzonderingen: de waarde onder je vinger, en wat je met − en + instelt (doeltemperatuur en tv-vertraging). Die waarde knippert zacht tot hij is bevestigd.
- Een scène, script of knop toont pas een vinkje als Home Assistant de opdracht heeft aangenomen, en bij een fout een kruisje.
- Een onbereikbaar apparaat toont "Niet bereikbaar", nooit "Uit" of "Dicht". Een rolluik zonder gemelde positie toont geen percentage.
- Een tegel of blok toont wat zijn eigen bron meldt. Een lege sensor vullen we niet aan uit andere bronnen, met een berekening of met iets wat we zelf onthouden.
- Gegevens die een integratie wel levert, laten we niet weg. Een voorlopige racetijd staat er dus gewoon, met de vermelding dat hij voorlopig is.

Nieuwe bediening krijgt een geval in `tests/facts.test.jsx`.

### Fouten blijven klein

React haalt bij één fout het hele dashboard weg. Daarom zit er een `Guard` (`components/Guard/Guard.jsx`) om elke tegel, elk F1-blok, elke groep, elk onderdeel van ondertitel en badges, het detailblad, elke pagina en het geheel (`panel.jsx`). Een nieuw soort onderdeel krijgt er ook een.

De vervangende tekst "Kan niet getoond worden" gebruikt geen gegevens van de entiteit, want die kunnen de oorzaak zijn. Een Guard probeert het opnieuw als de entiteit of instelling verandert (`watch`), en elke halve minuut.

### Koppeling met Home Assistant

We gebruiken alleen stabiele, publieke interfaces: het `hass`-object, `hass.callService` en `panel_custom`. Kan het niet anders, dan valt het onderdeel stil terug en crasht het nooit.

## Indeling en opslag

De indeling bestaat uit tabbladen, groepen en tegels: `tabs › groups › tiles`.

| Bestand | Taak |
|---|---|
| `settings/defaultLayout.js` | De lege beginindeling |
| `settings/layout.js` | De indeling wijzigen |
| `settings/store.js` | Laden en opslaan in Home Assistant |
| `settings/backup.js` | Alles als tekst bewaren en terugzetten |

- **De opslag heeft de oude naam van het project**: `calm_dashboard` in Home Assistant, `calm-dashboard-settings` en `calm-dashboard-map` in de browser. Wijzig die namen nooit, anders is ieders indeling weg.
- Opslaan kan pas als de indeling van Home Assistant binnen is (`loaded`, bewaakt in `saveAll`). Anders kan een lege of oude kopie de echte indeling overschrijven. Mislukt het laden, dan volgt elke 10 seconden een nieuwe poging.
- Tests die iets opslaan, roepen eerst `loadSettings()` aan (`tests/loaded.js`).
- Een nieuw tabblad heet "Nieuw" (`NEW_TAB`). Het naamveld toont dat als voorbeeldtekst. Een nieuwe groep heeft geen naam en dus geen kopje.

## Weergaven en startpagina

Een weergave is een complete indeling met eigen tabbladen, tegels en uiterlijk. De opslag ziet er zo uit:

```
{
  views:  [{ id, name, tabs, weather, hiddenPeople, appearance }],
  assign: { <gebruiker-id>: <weergave-id> },
  start:  { <gebruiker-id>: <pad van een dashboard van Home Assistant> }
}
```

`sanitizeAll` in `store.js` controleert de opslag. Een oude opslag met één indeling wordt de eerste weergave, "Standaard".

### Welke weergave je ziet

- `pickViewId` kiest de weergave die aan het account is toegewezen, en anders de eerste. `useSettings().values` is altijd de getoonde weergave. `save()` wijzigt alleen die, `saveAll()` alles.
- Een wandtablet met een eigen account krijgt zo zijn weergave zonder dat je op de tablet iets instelt. Het account hoeft geen beheerder te zijn.
- Een beheerder kan een andere weergave bekijken om die aan te passen (`setPreview`). Dat staat alleen in het geheugen. "Bekijk deze weergave" en "Terug naar …" gaan allebei meteen naar het dashboard. Een weergave kiezen bij "Wie ziet wat" beëindigt het voorbeeld ook.
- Een nieuwe weergave is een kopie van de getoonde. De laatste weergave kun je niet verwijderen. "Startindeling herstellen" maakt alleen de getoonde weergave leeg.
- Het apparaat onthoudt de laatst getoonde weergave, zodat het eerste scherm meteen klopt.
- Een back-up bevat alle weergaven. Een oude back-up met één indeling vervangt alleen de getoonde weergave.

### Wie ziet wat

Een beheerder kiest per account een weergave of een gewoon dashboard van Home Assistant (`nativeDashboards`, uit `hass.panels`). De accounts komen uit `config/auth/list`, dat alleen voor beheerders werkt. Lukt het ophalen niet, dan staat er een melding.

Home Assistant laat een beheerder de startpagina van een ander account niet wijzigen. Daarom werkt het zo (`settings/defaultPanel.js`):

1. Home Assistant opent voor iedereen met Rura Dash (`default_panel` in de systeemdata). Is dat niet ingesteld, dan toont de pagina Weergaven een knop.
2. Rura Dash stuurt het account bij het openen meteen door naar het gekozen dashboard.

- Doorsturen gebeurt alleen als Home Assistant met zijn startpagina of met Rura Dash is geladen (`launchedAt`), niet als je via de zijbalk komt.
- Eén luisteraar (`listen`) blijft actief zolang Home Assistant geladen is. Verandert de keuze, dan wisselt een scherm dat de vorige keuze toont meteen (`nextPlace`).
- De keuze staat bewust niet in het profiel van het account. Versie 1.7.0 deed dat wel, maar dan kan alleen dat account het terugdraaien. `forgetOldStart` ruimt dit op.
- **Beperking:** is Home Assistant rechtstreeks op een ander dashboard geladen, dan draait onze code niet en volgt de wissel pas bij de volgende keer openen. De integratie zou dit kunnen oplossen met `frontend.add_extra_js_url`. Dat is niet gebouwd.

## Tabbladen

- Alle tabbladen staan naast elkaar in een baan met scroll-snap (`pages/TabsPage.jsx`). Instelschermen schuiven eroverheen en scrollen nooit zijwaarts (`overflow-x: hidden` in `Page.css`), omdat de formaatgreep van een brede tegel 18 px buiten de tegel steekt.
- Actieve alarmen, zoals rook en lekkage, staan rood bovenaan het eerste tabblad.
- De begroeting is de titel van het eerste tabblad. Staat hij uit (`tab.greeting = false`), dan staat de naam van het tabblad er (`greets` in `settings/header.js`).

### Tabbalk

Het actieve tabblad heeft een lens die je kunt verslepen, zoals in iOS (`components/TabBar/`). Bij loslaten schuift hij naar het dichtstbijzijnde tabblad en opent dat. Het rekenwerk staat in `drag.js`. Alleen het actieve tabblad heeft `touch-action: none`, zodat je de balk via de andere tabbladen kunt scrollen.

### Ondertitel en badges

Onder de titel staan een ondertitel (datum, weer of waarden) en badges (personen of waarden). De logica staat in `settings/header.js`, de weergave in `components/TabHeader/`.

- Niet ingesteld (`undefined`) is iets anders dan leeg (`[]`). Zonder instelling toont het eerste tabblad datum, weer en personen, en tonen de andere niets.
- Elk onderdeel heeft een naam, tekst (`content`) en icoon. De naam kun je verbergen (`showName`, standaard volgens `showsName`). De instelpagina toont een voorbeeld met dezelfde componenten als het dashboard.
- Is de weerdienst niet bereikbaar, dan staat er "Weer niet bereikbaar". Bestaat de gekozen dienst niet meer, dan staat er "Weer niet gevonden". Er komt nooit ongemerkt een andere dienst voor in de plaats. Alleen bij Automatisch zonder weerdienst staat er niets.
- Andere entiteiten tonen in die gevallen "Niet bereikbaar" of "Niet gevonden".

### Groepen en titels

- Een groep is op een breed scherm een eigen kolom. "Samenvoegen met de groep erboven" (`mergeWithPrevious`) zet hem in dezelfde kolom, met zijn naam als titel. "Eigen groep maken" (`splitAtHeading`) draait dat terug.
- Tussen de tegels kan een titel staan: `{ id, heading, sub? }`. Code die door `group.tiles` loopt, moet dus rekening houden met items zonder `entity`.
- `sectionsOf` verdeelt een groep in stukken. Een titel zonder tekst of zonder zichtbare tegels eronder wordt niet getoond.

## Tegels

Een tegel is een entiteit met opties. Het soort volgt uit het domein (`kindOf` in `hass/selectors.js`).

| Optie | Betekenis | Code |
|---|---|---|
| `columns`, `rows` | Formaat: 3, 4, 6, 8, 9 of 12 van 12 kolommen, en 1 tot 6 rijen | `Tile/size.js`, `SizePicker/` |
| `controls` | Bediening in de tegel. Zonder keuze toont elke extra rij de volgende. | `Tile/controls.js`, `Tile/Control.jsx` |
| `inline` | Bediening naast de naam in plaats van eronder | `Tile/controls.js` |
| `content` | Tekst onder de naam, in de gekozen volgorde | `hass/content.js`, `ContentChoice/` |
| `color` | Kleur als het apparaat aan is | |
| `actions` | Wat tikken, op het icoon tikken, ingedrukt houden en dubbeltikken doen | `Tile/tapActions.js` |
| `showIf` | Alleen tonen als een entiteit een bepaalde stand heeft | `settings/layout.js` |

- Alle tegels gebruiken dezelfde opbouw (`Card` in `Tile.jsx`).
- **Een tegel wordt nooit hoger door zijn tekst.** Eén rij is 64 px, ook met een naam van twee regels. Tekst die niet past, breekt af of loopt voorbij (`RunningText/`).
- Tikken schakelt of voert uit. Ingedrukt houden of rechtsklikken opent het detailblad. Omdraaien kan per tegel.
- Toon alleen opties die voor de entiteit kunnen werken, en ruim oude opties op als de entiteit verandert.
- De tekst onder de naam volgt de tegelkaart van Home Assistant: stand, tijd van wijziging en attributen, met `hass.formatEntityState` en verwante functies. Tijdstempels staan er als "over 1 u 25 min" en verversen elke 30 seconden.
- Nieuwe bediening: voeg een geval toe in `Control.jsx`, en een naam en voorwaarde in `controls.js`.

### Tegels toevoegen

`pages/AddPage.jsx` heeft twee delen: Apparaten, geordend per ruimte (`hass/rooms.js`), en Blokken, voor alles wat geen apparaat is. Zoeken doorzoekt beide.

- Na het kiezen van een apparaat kies je een vorm: een kant-en-klare combinatie van formaat en bediening (`Tile/looks.js`). Staat het apparaat al in de groep, dan verandert alleen de vorm.
- Een nieuw soort blok hoort in de lijst bovenaan `AddPage.jsx`, niet als losse knop op de groepspagina.
- `EntityRooms` (`PickPage.jsx`) is dezelfde lijst voor badges, voorwaarden en gegroepeerde kaarten.

### Gegroepeerde kaart

Een tegel met `members` bedient meerdere apparaten samen en klapt uit om ze apart te bedienen (`components/Bundle/`). "Alles dicht" staat er alleen als dat voor elk apparaat geldt. Anders telt de kaart: "2 dicht · 1 onbekend". Beweegt er een, dan staat er "Gaat open" of "Gaat dicht".

### Grafiek in een tegel

Alleen bij metingen, vanaf twee rijen (`Tile/TileGraph.jsx`). De periode is 6, 12, 24 of 168 uur (`graphHours`, standaard 24). De geschiedenis wordt één keer geladen en daarna aangevuld met nieuwe metingen. Waarden staan alleen in het detailblad.

### Schuiven

Schuiven in een tegel hebben `touch-action: none`. Met `pan-y` nam iOS de aanraking soms na enkele pixels over om te scrollen. Je kunt de pagina dus niet scrollen vanaf een schuif. De kaart zelf is bewust geen dimmer meer, want dat werkte slecht op een aanraakscherm.

### Keuzelijsten

`components/controls/Select/` vervangt de keuzelijst van het systeem, zodat die op elk apparaat hetzelfde werkt. Het menu hangt in `.app`, zodat een tegel of blad het niet afknipt. Klikken in het menu stoppen daar (`stopPropagation`).

Staat de gemelde waarde niet in de lijst, dan toont de knop hem toch, zonder vinkje. "Geen effect" staat er alleen als de lamp `off` als effect meldt.

## Apparaten

### Lampen

- De tegel krijgt de kleur van het licht, en de vulling is de helderheid. Meldt de lamp geen kleur, dan is de tegel warm geel.
- Een lamp die aan is, toont minstens 1%. Meldt hij geen helderheid, dan is de tegel vol en staat er "Aan" zonder percentage. Een lege tegel zou op "uit" lijken.
- Een bolletje of ring in de kleurkiezer (`controls/Color/`) staat er alleen als de lamp die kleur meldt.
- Inline bediening past alleen op een tegel van volle breedte en één rij, en bestaat alleen bij lampen. Verander je het formaat of zet je een tweede bediening aan, dan vervalt `inline`.

### Schakelaars

Bij een onbekende of aangenomen stand (`assumed_state`, zoals bij 433 MHz) toont het detailblad twee knoppen, Aan en Uit, in plaats van een schakelaar (`Detail/OnOffButtons.jsx`).

### Thermostaten

- De kleur en tekst volgen `hvac_action` (`thermostatNow()`): oranje bij verwarmen, blauw bij koelen, neutraal in rust. De modus is daarvoor niet geschikt, want die staat vaak altijd op `heat`.
- De modusknoppen hebben altijd hun eigen kleur.
- De doeltemperatuur heeft vaste kolombreedtes, zodat de knoppen niet verspringen tussen 19,5 en 20. Wijzigingen worden na 700 ms verstuurd.

### Rolluiken en andere zonwering

- Er zijn zeven soorten: rolluik, luifel, gordijn, garagedeur, poort, deur en raam (`hass/covers.js`). Het soort volgt uit `device_class` en is per tegel te wijzigen (`coverType`).
- Een rolluik en garagedeur hangen in het detailblad van boven. De schuif toont het gesloten deel, en naar beneden slepen sluit.
- Een luifel hangt ook van boven, maar naar beneden slepen rolt hem uit. 100% is uitgerold, zoals in Home Assistant.
- Bij gordijn, poort, deur en raam is onder 0 en boven 100.

### Mediaspelers

- Speelt er iets, dan staat de titel groot, met artiest en naam eronder. In elke andere stand staat de stand vooraan of staan alleen naam en stand er, ook als de speler zijn laatste titel nog meldt.
- Het volume is een schuif als de speler een stand meldt. Anders zijn het de knoppen − en + (`VolumeButtons.jsx`).
- De aan/uit-knop volgt `isPlayerOn`: idle, playing, paused, buffering en on tellen als aan.

### Apple TV en andere streamingkastjes

Een speler telt als streamingkastje door zijn naam of omdat er een `remote.*` bij hoort (`hass/appletv.js`, `Detail/RemotePad.jsx`).

- **Tekst** (`streamerStatus`): "Uit", "Aan · Netflix", "Aan · <titel>" of "Aan · <titel> · Gepauzeerd". Een Apple TV meldt de app alleen in `app_name`, niet in `source`. In de geschiedenis staat alleen de stand (`streamerPast`), nooit de titel van nu.
- **Uit** kan ook betekenen dat de Apple TV slaapt terwijl de HomePods spelen. We tonen wat Home Assistant meldt.
- **Aanraken:** op het icoon tikken zet hem standaard aan of uit. Andere mediaspelers hebben dit als keuze. "Afspelen of pauzeren" zet een speler die uit staat aan.
- **Afstandsbediening:** richtingknoppen, Terug, Beginscherm en Afspelen via `remote.send_command`. De knoppen werken alleen als de speler en de remote aan staan. Een geweigerd commando kleurt de knop kort rood.
- **Remote zoeken:** eerst `tile.remote`, anders de remote van hetzelfde apparaat. Nooit op naam. `tile.remote = "none"` betekent bewust geen.
- **Typen** (`apple_tv.set_keyboard_text`) kan alleen als het apparaat een toetsenbordsensor heeft en de `config_entry_id` op te halen is. Dat laatste kunnen alleen beheerders. Het tekstveld heeft `user-select: text`, anders werkt typen op iOS niet.

### Scripts, scènes en knoppen

Na het tikken verschijnt een groen vinkje met "Uitgevoerd", en trilt de telefoon kort. Bij een script staat er "Gestart", want het kan nog bezig zijn. Een knop of script toont verder geen stand.

### Personen

Het detailblad toont een kaart (`Detail/PersonMap.jsx`, `hass/location.js`).

- De kaart komt van OpenStreetMap via Home Assistant (`/api/map_tiles/raster`). De telefoon vraagt dus nooit zelf een locatie op bij een kaartdienst. Dit is geen gedocumenteerde interface. Ontbreekt hij, dan staat er "Kaart niet beschikbaar".
- De locatie is de laatst gemelde coördinaten, anders de zone van de persoon, anders "Locatie niet bekend". De blauwe cirkel is de onnauwkeurigheid van de gps.
- De kaart volgt de persoon tot je hem versleept. De knop linksonder brengt je terug.
- De kaartstijl wordt per apparaat bewaard. Home Assistant levert één lichte kaart; de andere stijlen zijn CSS-filters.
- De vermelding "© OpenStreetMap" is verplicht.

## Detailblad

`components/Detail/`. De stijl volgt de Woning-app van Apple: één groot staand vlak (`.tall`). Dimmen, zonwering en volume gebruiken `LevelSlider`, aan en uit `TallSwitch`. De kleine schakelaar is alleen voor instelschermen.

### Standen en slepen

Het blad heeft twee standen (`detents.js`): half, met alleen de bediening, en volledig, met ook geschiedenis en details.

- Je sleept aan het streepje, de titel of een lege plek. In de volledige stand kun je ook aan de inhoud trekken zodra die bovenaan staat. Tikken op het streepje wisselt van stand.
- Slepen start nooit op iets met een eigen gebaar, zoals een schuif, kaart of grafiek (`OWN_GESTURE`).
- Omlaag trekken aan de inhoud neemt het gebaar na 2 px over. iOS beslist heel snel of er wordt gescrold, en daarna is dat niet meer te stoppen.
- De luisteraars staan op `window`, anders verliest een snelle muis het blad.
- In de halve stand ligt de onderkant gelijk met die van de tabbalk. In de volledige stand loopt het blad tot de schermranden, met alleen ronde bovenhoeken en een maximale breedte van 480 px. `--sheet-t` regelt de overgang.
- De ruimte van 20 px onder `.detail-scroll` is bewust. Zonder die ruimte is de volgende kop zichtbaar in de halve stand.

### Openen terwijl je vinger nog ligt

Het blad opent terwijl je de tegel nog ingedrukt houdt. Daarom geldt:

- Inhoud van het blad is niet selecteerbaar, anders begint de browser tekst te selecteren.
- De achtergrond en de knoppen reageren alleen als de aanraking daar ook begon (`onClickCapture` in `Detail.jsx`). Anders sluit het blad of schakelt er iets bij het loslaten.

## Geschiedenis en grafieken

`Detail/Info.jsx` en `Detail/history.js`. De gegevens komen uit `history/history_during_period` en `logbook/get_events`. Lukt dat niet, dan staat er "niet beschikbaar".

| Soort entiteit | Weergave |
|---|---|
| Meting (eenheid of `state_class`) | Grafiek met laagste, gemiddelde en hoogste waarde |
| Thermostaat | Grafiek met gemeten en ingestelde temperatuur, en wanneer hij verwarmde of koelde |
| Script, scène, knop | Alleen activiteit |
| Tijdstempel, weer | Geen geschiedenis |
| Overig | Kleurenbalk met het percentage per stand |

- **Verloop:** de lijn blijft vlak tot de volgende melding en gaat dan met een korte bocht naar de nieuwe waarde (`linePath`). Een schuine lijn zou waarden tonen die nooit zijn gemeld. Was een sensor onbereikbaar, dan staat er een gat (`trendRuns`).
- **Veel metingen:** `thin` bewaart per stukje tijd de laagste, hoogste en laatste waarde, nooit een gemiddelde.
- **Gemiddelde:** gewogen naar tijd, zoals de statistieken van Home Assistant. Meterstanden en richtingen in graden krijgen geen gemiddelde (`hasAverage`).
- **Aflezen:** slepen over een grafiek toont de laatst gemelde waarde op dat moment (`Scrub.jsx`). `touch-action: pan-y` zorgt dat verticaal vegen blijft scrollen.
- **Bijwerken:** nieuwe meldingen komen er meteen bij. Na meer dan 5 minuten slaapstand wordt alles opnieuw geladen (`hass/useWoke.js`).
- **Van periode wisselen:** de vorige grafiek blijft staan tot de nieuwe binnen is (`useRemote.js`), anders verspringt het blad.
- **Labels** (`axis.js`) zijn per weergave uit te zetten (`appearance.graphLabels`).
- **Thermostaat:** temperaturen zijn attributen, dus deze aanvraag is zwaarder (`fetchClimate`). De tijd van een punt is `lu`, niet `lc`.

### Activiteit en oorzaak

De oorzaak komt mee uit het logboek (`Detail/cause.js`): wie het deed, of welke automatisering en waardoor die startte. Meldt Home Assistant niets, dan staat er ook niets.

Namen van personen ziet iedereen. Namen van andere accounts ziet alleen een beheerder; anderen zien "een ander account". Home Assistant bewaart het logboek ongeveer 5 seconden later, dus na een wijziging vragen we het na 7 seconden opnieuw op (`useSaved`).

## Formule 1

`src/f1/`, `components/F1/` en `pages/SettingsF1Page.jsx` tonen gegevens van [F1 Sensor](https://github.com/Nicxe/f1_sensor). We lezen alleen; er is geen code overgenomen en het is geen fork.

### Koppeling met F1 Sensor

- We gebruiken hun gedocumenteerde data-aansluiting (protocol 1, vanaf versie 6.1): `f1_sensor/entities` en `f1_sensor/data/subscribe`. Namen van entiteiten maken dus niet uit.
- **Alles wat we gebruiken, staat in `f1/contract.js`.** Vul dat bestand aan als je iets nieuws gebruikt. Nieuwe versies van F1 Sensor vergelijken we met de hand met die lijst; pas daarna `CHECKED_VERSION` aan. Een automatische controle is er bewust niet.
- Klopt er iets niet, dan meldt alleen dat blok het (`problemText`).
- F1 Sensor 7 (bèta) schrapt de losse kaarten van F1 Sensor. Wij gebruiken die niet.

### Blokken

Een blok staat tussen de tegels als `{ id, f1: <soort>, … }` (soorten in `f1/blocks.js`), heeft geen `entity` en is altijd zo breed als de groep.

- **Volgende race:** "Bezig" staat er alleen als F1 Sensor dat meldt, "Nu gepland" volgt het schema. F1 Sensor geeft geen eindtijd, dus de duur is een schatting (`sessionsOf`). Wat `session_status` meldt, gaat altijd voor.
- **WK-stand:** coureurs, teams of beide met een schakelaar. Teamkleuren staan in `f1/standings.js`, want de stand bevat ze niet.
- **Race control:** het volledige logboek (`race_control_log/get`), want de gewone gegevens bevatten maar vijf berichten. Berichten blijven Engels.
- **Onderzoeken en straffen:** F1 Sensor wist deze lijst kort na de sessie. Daarna staat er "Alleen tijdens een sessie". We vullen de lijst niet aan uit de FIA-documenten.
- **Tv-vertraging:** werkt via vier entiteiten van F1 Sensor en geldt voor alle schermen (`f1/delay.js`). Meten kan vóór de start, of tijdens een race of sprint op de volgende ronde.

Per blok kies je wanneer het zichtbaar is (`when`): altijd, tijdens een sessie of erbuiten. `useSession` volgt `session_status`, en anders het schema vanaf een kwartier voor de start. Is dat nog niet bekend, dan blijven blokken met `when` verborgen.

De blokken voor tijdens een sessie zijn nog niet met een echte sessie getest. De eerste race is op 14 maart 2027.

### FIA-documenten

- Een document opent in een eigen blad (`Detail/DocumentSheet.jsx`). We tekenen de pagina's zelf met pdf.js, want een iPhone toont in een `iframe` alleen de eerste pagina en kan daar niet zoomen.
- Een browser mag geen bestanden van een andere site lezen. Daarom haalt de integratie de pdf op (`rura_dash/pdf`). Dat werkt alleen voor `https://` op fia.com (`safeUrl`, `pdf.py`).
- pdf.js is 2,4 MB en wordt pas bij het openen geladen. Alleen pagina's in de buurt van het beeld worden getekend, vanwege het geheugen van een iPhone.
- Lukt het ophalen niet, dan valt het blad terug op een `iframe` met uitleg. Die heeft geen `sandbox`, want Chrome toont daarin geen pdf.
- Documenten volgen de tv-vertraging niet.

### Niet gebouwd

Teamradio vraagt ongeveer elke 30 dagen opnieuw inloggen via een browserextensie. Inloggen met een wachtwoord in het dashboard doen we niet.

## Uiterlijk

- Kleuren en maten staan in `styles/tokens.css`. Kleur betekent dat iets aan is.
- Licht of donker, de achtergrond, het glas en de labels bij grafieken zijn per weergave in te stellen.
- Het glas is nagebootst met vervaging en randlicht. Echte lichtbreking met een SVG-filter werkt niet in Safari.

### Glas in Safari

Safari houdt bij `backdrop-filter` soms de oude achtergrondkleur vast. Daarom verandert de achtergrond niet van kleur, maar verschijnt er een nieuwe laag overheen (`Background/layers.js`). Tijdens zo'n wissel vernieuwt `Glass/useGlassRefresh.js` ook het glas.

Dit probleem is in Chromium niet na te bootsen, dus de tests tonen niet aan dat het op iOS werkt. Gebruik voor nieuw glas op de achtergrond `--glass-nudge` in de blur, zoals `Glass.css`.

### Iconen

- De meeste iconen komen van Phosphor. Eigen tekeningen staan in `src/icons`: lampen, zonwering, streamingkastjes, racen en gebouwen in Roermond.
- Lampen en streamingkastjes krijgen automatisch een icoon op basis van hun naam. De gebouwen kies je alleen zelf. Combinaties van drie of vier gebouwen zijn op 22 px niet herkenbaar en zitten er daarom niet in.
- We gebruiken geen logo's van merken, zoals dat van F1 of Apple. De set Custom Brand Icons heeft een licentie die commercieel gebruik verbiedt en is niet overgenomen.

## Integratie

`custom_components/rura_dash/` registreert de pagina `/rura-dash` met de component `rura-dash`, en de opdracht `rura_dash/pdf`. Wijzig die namen niet, want startpagina's en links verwijzen ernaar.

- Het dashboard zelf zit in de map `www`. Die bestaat alleen in de zip van een release.
- Ontbreekt die map, of is het adres al in gebruik, dan meldt de integratie dat.
- De bestanden en de opdracht worden één keer per start van Home Assistant geregistreerd. Opnieuw laden, verwijderen en opnieuw toevoegen werken zonder herstart.
- Getest in Home Assistant 2026.12.3, inclusief hassfest.
