# Rura Dash: dashboard voor Home Assistant (iOS-stijl, overzichtelijk)

Dit bestand wordt automatisch door Claude Code gelezen. Werk het bij als beslissingen veranderen.

## Werkafspraken
- **Deze repo is openbaar.** Nooit erin: echte entiteiten, namen van bewoners, adressen, tokens, webhookcodes of e-mailadressen.
  Wat privé is maar wel nodig, staat in `local/` of `CLAUDE.local.md` (beide in `.gitignore`). Tests gebruiken alleen het demohuis.
- Antwoord altijd in het Nederlands. Docs (README, dit bestand, changelogs) en alles wat je op het scherm ziet of hoort
  (UI-teksten, aria-labels, meldingen in HA) ook Nederlands.
- **Code volledig in het Engels**: bestandsnamen, namen, commentaar, CSS-klassen, opgeslagen velden, routes, tests, logregels.
- Wees eerlijk over wat je wel/niet kunt testen. Niets claimen als "opgelost" zonder dat het aantoonbaar is
  (`npm test` of `npm run dev`).
- Bestanden die in HA geladen worden krijgen een **versie in de bestandsnaam** (`npm run build` regelt dit; alleen de vaste lader
  heeft geen versie): HA laat browsers deze bestanden 31 dagen bewaren. Nooit dezelfde naam hergebruiken.
- Code gaat via een branch en een PR die de eigenaar zelf merget. **Uitzondering: een wijziging in alleen CLAUDE.md** mag Claude zonder goedkeuring zelf
  op `main` zetten, met `[skip ci]` in de commit (dan wordt er niet onnodig gebouwd en uitgerold).
- **Versie en docs horen bij elke PR met code:** verhoog het nummer met `npm version <nummer> --no-git-tag-version` (iets nieuws = middelste nummer, reparatie = laatste) en
  zet in dezelfde PR bovenaan `CHANGELOG.md` wat er voor de gebruiker verandert, met het PR-nummer. `tests/version.test.js` faalt als die nummers verschillen. Kijk ook of de README nog klopt.
  Bij een wijziging in alleen CLAUDE.md hoeft dit niet. Instellingen toont versie plus bouwcode (`src/version.js`, uit de bestandsnaam).

## Harde eisen
- Moderne iOS-uitstraling (moet blijven).
- Overzichtelijk, niet druk: weinig tegelijk op het scherm, duidelijke hiërarchie.
- Alles aanpasbaar via een GUI (lamp erbij/weg, namen, iconen, volgorde) zonder YAML of opnieuw bouwen.
- Zo compatibel mogelijk met HA, ook bij major updates: alleen stabiele, publieke interfaces
  (`hass`-object, `hass.callService`, `panel_custom` / kaart-API). Geen afhankelijkheid van interne
  HA-componenten die kunnen veranderen (en waar het niet anders kan: stil terugvallen, nooit crashen).
- Werkt in de HA-app (iOS/Android) en desktopbrowser.

## Beslissingen
- React/Vite als `panel_custom`, met de code van [Sjoerd](https://github.com/1Sjoerd/mijn-ha-dashboard) als basis.
- Geen carrousel met grote kamerkaarten, maar tabbladen: Thuis met algemene zaken en een tabblad per kamer, met een
  iOS-tabbalk onderin. Knop voor de zijbalk links, instellingen rechts.
- Een nieuwe installatie begint leeg. Een indeling van een echt huis hoort niet in de code.

## Hoe het in elkaar zit
- Model: tabbladen › groepen › tegels, in code `tabs › groups › tiles` (`src/settings/defaultLayout.js` = lege start, `layout.js` = wijzigen,
  `store.js` = opslag in HA, per weergave: zie Weergaven). Een tegel is een entiteit plus opties; het soort volgt uit het domein
  (`kindOf` in `selectors.js`, weergave in `components/Tile/`).
- Tegels werken zoals de tegelkaart van HA, maar dan eenvoudiger. Opties per tegel, allemaal optioneel:
  - `columns` (3/4/6/8/9/12 van 12) en `rows` (1–6): `Tile/size.js`; slepen aan de hoek: `components/SizePicker/`.
  - `controls`: wat erin zit ("features"), `Tile/controls.js` + `Control.jsx`. Niet ingesteld: elke extra rij toont het volgende.
  - `content`: tekst onder de naam (`hass/content.js`), in de volgorde van de lijst; kiezen en slepen in `components/ContentChoice/` (ook voor badges en ondertitel). `color`: kleur als hij aan is.
  - `actions` {tap, iconTap, hold, doubleTap}: `Tile/tapActions.js`. Lampen/schakelaars: tikken = schakelen; omdraaien kan alleen per tegel (geen algemene instelling meer).
  Nieuwe bediening: geval in `Control.jsx`, naam en voorwaarde in `controls.js`.
- Onder de titel van elk tabblad staan een ondertitel (één regel: datum, weer, waarde van een entiteit) en badges (pillen: wie er thuis is, of
  de waarde van een entiteit; tikken opent het detailblad). Per tabblad instelbaar (Instellingen › tabblad › Ondertitel en badges):
  `tab.subtitle` en `tab.badges`, logica in `settings/header.js`, weergave in `components/TabHeader/`. Niet gekozen (`undefined`) is iets
  anders dan leeg (`[]`): het eerste tabblad toont dan datum, weer en personen (met de oude instellingen `weather` en `hiddenPeople` uit
  `store.js` als begin), andere tabbladen niets. Alleen feiten: weer dat `unavailable` of `unknown` is, toont "Weer niet bereikbaar"
  (nooit weglaten of een oude temperatuur); een gekozen weer-entiteit die niet meer bestaat = "Weer niet gevonden" (nooit een andere in de plaats); alleen bij Automatisch zonder enkele weer-entiteit staat er niets. Waarde niet bereikbaar =
  "Niet bereikbaar", onbekende entiteit = "Niet gevonden".
  Elke entiteit in de ondertitel of badges heeft dezelfde opties als een tegel: naam, wat er staat (`content`: stand, laatst veranderd,
  attributen... via `contentOptions` en `contentText`; `itemText` in `header.js`), icoon en verwijderen
  (`pages/SettingsHeaderItemPage.jsx`, route `/settings/<tab>/header/<subtitle|badges>/<item>`). Tik op een rij in de lijst.
  De naam is weg te laten (`item.showName`; standaard: bij badges aan, in de ondertitel alleen als je een naam invult, zie `showsName`):
  sommige waarden spreken voor zich. De instelpagina toont altijd een voorbeeld van het hele onderdeel (icoon, naam, tekst), met
  dezelfde componenten als op de pagina zelf (`Badge` en `SubtitleItem` in `TabHeader`).
- Begroeting ("Goedemorgen, ..."): titel van het eerste tabblad, standaard aan. Uit te zetten bij Instellingen › eerste tabblad › Begroeting (`tab.greeting = false`, `greets` in `settings/header.js`,
  dus per weergave); dan staat de naam van het tabblad er, zoals bij de andere tabbladen.
- Alle tegels delen één opbouw (`Card` in `Tile.jsx`). **Een tegel wordt nooit hoger door zijn tekst** (eigenaar): één rij = 64 px, ook met een naam van twee regels. Past tekst niet, dan breekt hij af naar een tweede regel of loopt hij voorbij (`components/RunningText/`, nu in de gegroepeerde kaart).
- Fouten opvangen (`components/Guard/Guard.jsx`): zonder Guard haalt React bij één fout het hele dashboard weg. Er zit er een om elke tegel, elk F1-blok, elke groep, elk onderdeel van ondertitel en badges, het detailblad, elke pagina
  en het geheel (`panel.jsx`). Een nieuw soort onderdeel op een tabblad: ook een Guard eromheen. De vervangende tekst ("Kan niet getoond worden") gebruikt niets van de entiteit, want die kan de oorzaak zijn. Opnieuw proberen: als de entiteit of de instelling verandert (`watch`) en elke halve minuut.
- Bewaren kan pas als de indeling van HA binnen is (`loaded` in `settings/store.js`, bewaakt in `saveAll`): anders overschrijft een lege of oude kopie de echte indeling van iedereen. Laden mislukt = elke 10 s opnieuw. Tests die iets bewaren roepen eerst `loadSettings()` aan (`tests/loaded.js`).
- Titels binnen een groep: tussen de tegels in `group.tiles` kan een item `{ id, heading, sub? }` staan (`isHeading` in `layout.js`; `sub` = ondertitel, kleiner). Alles wat over `group.tiles` loopt moet dus rekening
  houden met items zonder `entity`. `sectionsOf` verdeelt de groep in stukken: een titel zonder zichtbare tegels eronder (tot de volgende titel, ondertitels tellen mee) of zonder tekst wordt niet getoond.
  Elke groep is op een breed scherm een eigen kolom; "Samenvoegen met de groep erboven" (`mergeWithPrevious`) zet hem in dezelfde kolom met zijn naam als titel, "Eigen groep maken" (`splitAtHeading`) is de weg terug.
  Instelpagina: `SettingsHeadingPage.jsx`, zelfde route als een tegel.
- F1 (`src/f1/`, `components/F1/`, `pages/SettingsF1Page.jsx`): blokken met gegevens van de integratie F1 Sensor (Nicxe/f1_sensor). Bewust geen fork en niets overgenomen: alleen lezen en in onze stijl tonen. Een blok staat tussen de tegels als
  `{ id, f1: soort, ...opties }` (`isF1` in `layout.js`, soorten in `f1/blocks.js`), heeft geen `entity` en is altijd volle breedte. Gegevens komen uit hun gedocumenteerde data-aansluiting (`f1_sensor/entities`, `f1_sensor/data/subscribe`,
  protocol 1, vanaf 6.1), dus niet uit entiteiten: namen en gekozen sensoren maken niet uit. **Alles wat we gebruiken staat in `f1/contract.js`**: gebruik je iets nieuws, zet het daar bij, want nieuwe versies vergelijken we met die lijst
  (met de hand, als de eigenaar erom vraagt; bewust geen automatische controle). Nagekeken met een nieuwere versie? Pas dan `CHECKED_VERSION` aan. Past er iets niet, dan zegt alleen dat blok het (`problemText`). Een voorlopige racetijd (`race_start_estimated`) tonen we gewoon, met "De racetijd is voorlopig" eronder. "Nu gepland" = volgens het schema; "Bezig" alleen als F1 Sensor het meldt. F1 Sensor geeft geen eindtijd, dus de duur is een schatting (`sessionsOf`); wat `session_status` meldt (bezig of afgelopen) gaat daar altijd voor.
  WK-stand: `teams`, of `both` = schakelaar in de kaart (`teams` is dan het begin; de schakelaar zelf wordt niet bewaard). In Toevoegen één kaart, daarna kiezen op de instelpagina.
  Teamkleuren staan in `f1/standings.js` (de stand bevat ze niet). Demo: `?f1=opener|stale|blocked|unavailable|missing|changed|pre|live` (`live` = nagemaakte race).
  Omschakelen tijdens een sessie: per blok `when` ("live", "idle" of niets = altijd), gefilterd in `Group.jsx`; geen aparte instelling per tabblad. `useSession` (`f1/session.js`): wat `session_status` meldt telt (ongeveer een uur voor tot een kwartier na de sessie, ook
  bij een herhaling), anders het schema (vanaf een kwartier voor de start); nog niet bekend = blokken met `when` nog niet tonen. Race control komt uit het hele logboek (`race_control_log/get` plus events), want de dataset heeft maar vijf berichten; berichten blijven Engels.
  Tv-vertraging (`f1/delay.js`) gaat via vier entiteiten, opgezocht met `f1_sensor/entities` (namen verschillen per installatie), en geldt voor alle schermen. Meten kan alleen als het zin heeft: vóór de start op de start, tijdens race of sprint op de volgende ronde.
  Nog niet getest met een echte sessie (winterstop; eerste race 14 maart 2027). FIA-documenten (`f1/documents.js`): tikken opent de pdf in `Detail/DocumentSheet.jsx`, een eigen blad op volle hoogte. We tekenen de pagina's
  zelf (`src/pdf/`, pdf.js): in een `iframe` toont een iPhone alleen de eerste pagina en kun je niet zoomen (gemeld door de eigenaar op 1.13.0). HA haalt de pdf op (websocket-opdracht `rura_dash/pdf` → `pdf.py` van de integratie, alleen fia.com, komt als base64 terug), want een browser
  mag geen bestanden van een andere site lezen. pdf.js (2,4 MB) is een los bestand (`vite.pdf.config.js`, gebouwd vóór het dashboard), pas geladen bij het openen; het gaat mee in de zip. Ontbreekt een van de twee, dan valt het blad terug
  op de `iframe` (zonder `sandbox`, want Chrome toont daarin geen pdf), met een uitleg. Alleen https-links naar fia.com (`safeUrl`). Alleen pagina's in de buurt van het beeld zijn getekend (geheugen van een iPhone). Demo: `?f1=nopdf` = HA kan de pdf niet ophalen.
  Documenten lopen niet mee met de tv-vertraging.
  Onderzoeken en straffen: F1 Sensor wist die lijst (en het logboek van race control) kort na de sessie, dus daarna staat er "Alleen tijdens een sessie". Straffen van later staan alleen in de FIA-documenten. Bewust niet aangevuld uit die documenten of uit de pdf's. Teamradio voorlopig niet: vraagt ongeveer elke 30 dagen opnieuw inloggen met een browserextensie; zelf laten inloggen met een wachtwoord doen we niet.
  Versie 7 van F1 Sensor (nu bèta) schrapt hun losse kaarten.
- Toevoegen aan een groep (`pages/AddPage.jsx`, route `/settings/<tab>/<groep>/new`): één knop, naar voorbeeld van de kaartkiezer van HA. Twee delen: Apparaten (per ruimte, `hass/rooms.js`: ruimte van de entiteit, anders van het apparaat) en
  Blokken (alles wat geen los apparaat is, met een voorbeeld; F1 alleen als F1 Sensor er is). Zoeken gaat door beide. Een nieuw soort blok: zet het in de lijst bovenaan `AddPage.jsx`, nooit een losse knop op de groepspagina.
  Bij een apparaat kies je eerst een vorm (`.../new/<entiteit>`, keuze van de eigenaar): kant-en-klare combinaties van formaat en bediening in `Tile/looks.js`, met echte tegels als voorbeeld. Daarna terug naar de lijst voor het volgende apparaat.
  Staat het apparaat al in de groep, dan wisselt een andere vorm alleen `columns`, `rows`, `controls` en `inline`. `EntityRooms` (`PickPage.jsx`) is dezelfde lijst voor badges, voorwaarden en leden van een gegroepeerde kaart, daar met vinkjes.
- Iconen voor racen (`icons/race.jsx`: `race-car`, `helmet`): eigen tekeningen; het officiële F1-logo is een merk en nemen we niet over.
- Gegroepeerde kaart (`components/Bundle/`): een tegel met `members`; samen bedienen, uitklappen voor apart.
  Samenvatting (`summary` in `Bundle.jsx`): "Alles dicht" alleen als het voor elk lid geldt; anders tellen ("2 dicht · 1 onbekend"). Onbekend is nooit dicht of uit. Beweegt er een, dan "Gaat open" of "Gaat dicht" (zoals een covergroep van HA).
- Weergave (Instellingen › Weergave, geldt voor de weergave die je bekijkt, zie hieronder): licht/donker/automatisch, achtergrond (standaard een kleur
  per tabblad, of effen), liquid glass aan/uit. Kleuren staan in `styles/tokens.css` (`data-mode="dark"`).
- Weergaven (`settings/views.js`, Instellingen › Weergaven, `pages/SettingsViewsPage.jsx` en `SettingsViewPage.jsx`): meerdere indelingen naast elkaar, bijvoorbeeld
  een voor de telefoon en een voor een muurtablet. Elke weergave heeft eigen tabbladen, tegels en uiterlijk (licht/donker, achtergrond, glas); alles in
  de HA-opslag staat nu als `{ views: [{ id, name, tabs, weather, hiddenPeople, appearance }], assign: { <HA-gebruiker-id>: <weergave-id> } }`
  (`sanitizeAll` in `store.js`). Oude opslag (één indeling in de root) wordt vanzelf de eerste weergave "Standaard". Wie niets toegewezen kreeg, ziet de
  eerste. Een beheerder koppelt per HA-account een weergave (rij met keuzelijst; de accounts komen uit `config/auth/list`, alleen beheerders; lukt dat niet,
  dan staat er een melding). Zo kiest een tablet met een eigen account zijn weergave zonder dat er iets op de tablet ingesteld hoeft te worden, ook niet
  als dat account geen beheerder is. `useSettings().values` is altijd de weergave die getoond wordt (`pickViewId`), dus de rest van de app merkt er niets
  van; `save()` wijzigt alleen die weergave, `saveAll()` alles. Een beheerder kan een andere weergave bekijken om hem aan te passen (`setPreview`, alleen
  in het geheugen: na opnieuw openen zie je weer je eigen weergave). "Bekijk deze weergave" (op de pagina van een weergave) gaat meteen naar het dashboard met
  die weergave; in Instellingen staat dan bovenaan "Terug naar <eigen weergave>", dat ook meteen naar het dashboard gaat. Zelf een weergave kiezen in
  "Wie ziet wat" beëindigt het voorbeeld ook, en het kader noemt beide weergaves bij naam. Nieuwe weergave = kopie van de getoonde; verwijderen kan zolang er één overblijft;
  "Startindeling herstellen" maakt alleen de getoonde weergave leeg. Voor het eerste scherm wordt de laatst bekende weergave op het apparaat onthouden
  (`calm-dashboard-settings`, tot het account bekend is). "Wie ziet wat" (één lijst, geen losse startpagina-schakelaars meer): per account een weergave van dit dashboard OF een
  dashboard van HA zelf (`nativeDashboards` uit `hass.panels`). Zo'n HA-dashboard staat in `start: { <HA-gebruiker-id>: <pad> }`. HA laat een beheerder de startpagina van een ander account niet
  wijzigen (`frontend/set_user_data` geldt alleen voor wie ingelogd is), en dit dashboard staat niet in de keuzelijst in Profiel. Daarom (`settings/defaultPanel.js`): HA opent voor iedereen met dit dashboard
  (`default_panel` in de systeemdata; staat dat niet zo, dan toont de pagina een knop), en dit dashboard gaat bij het openen meteen door naar het gekozen HA-dashboard. Bewust NIET in het profiel van het account
  vastleggen (deed 1.7.0): dat is alleen vanuit dat account terug te draaien, dus terugzetten werkte niet; `forgetOldStart` ruimt het op. Alleen doorsturen als HA met zijn startpagina of dit dashboard geladen is
  (`launchedAt`, adres waarmee de pagina geladen is), niet via de zijbalk. Eén luisteraar (`listen`) blijft actief zolang HA geladen is, ook op een HA-dashboard, en wisselt meteen, maar alleen een scherm dat de
  vorige keuze toont (`nextPlace`). Grens: is HA rechtstreeks op een HA-dashboard geladen (pagina ververst, of de app opent de laatste pagina), dan draait onze code niet en wisselt het pas bij de volgende keer
  openen; op te lossen door de integratie een extra module te laten laden (`frontend.add_extra_js_url`), nog niet gedaan. Back-up bevat alle weergaves; een oude back-uptekst (één indeling) vervangt alleen de getoonde weergave.
  Getest in een echte HA met een tablet-account door de eigenaar (23-12-2026). Demo: `?tablet` is het account zonder beheerrechten.
- Liquid glass is nagebootst met vervaging en randlicht; echte lichtbreking (SVG-filter) werkt niet in Safari.
- Lamp: de hele kaart krijgt de kleur van het licht, vulling = helderheid. Aan is minstens 1%. Aan zonder gemelde helderheid = vol (bewuste keuze van de eigenaar: leeg zou "uit" lijken, en in een groep waar alleen een niet-dimbare lamp brandt, brandt die ook vol); de tekst zegt dan "Aan", geen percentage. Eigen iconen in `icons/lamps.jsx`, gekozen op naam. Gebouwen uit Roermond (`icons/roermond.jsx`, overgetrokken silhouetten): `Skyline` (id `skyline-roermond`, kathedraal + Munsterkerk),
  Munsterkerk, Kathedraal, Cuypershuis, Stadhuis. Alleen via de iconenkeuze te kiezen, nooit automatisch op naam. Combinaties van drie of
  vier gebouwen zijn bewust niet opgenomen: op 22 px worden ze een streepje.
- Tegel van een mediaspeler (`MediaTile`, niet voor streamingkastjes): speelt hij, dan titel groot en artiest · naam eronder. Elke andere stand staat vooraan ("Gepauzeerd · ..."). Niet actief, stand-by, uit of onbekend: alleen naam en stand, ook als hij zijn laatste titel nog meldt.
- Mediaspeler: `Streamer` (`icons/media.jsx`, id `streamer`) voor streamingkastjes; automatisch bij "Apple TV", "AppleTV" of "ATV" in de naam. Eigen tekening, geen merkafbeelding: de set Custom Brand Icons (`phu:`) is CC BY-NC-SA (niet commercieel, naamsvermelding) en is dus niet overgenomen.
- Standaard: tikken = schakelen/uitvoeren; lang indrukken of rechtsklikken = detailblad (`components/Detail/`).
- Detailblad in de stijl van de Woning-app (bewuste keuze): één groot staand vlak (`.tall`, maten in `tokens.css`).
  Dimbaar, rolluik, volume = `LevelSlider` staand; alleen aan/uit = `controls/TallSwitch/`, bij een onbekende of aangenomen stand (`assumed_state`: apparaat meldt niets terug, bijv. 433 MHz) twee knoppen Aan en Uit (`Detail/OnOffButtons.jsx`, zoals HA; ook de aan/uit-knop van een mediaspeler). Geen iOS-schuifschakelaartje of greepjes in
  tegels of detailblad; het kleine `Switch` is alleen voor instelschermen.
- Detailblad heeft twee standen (`Detail/detents.js`, getest in `tests/detail-sheet.test.js`): half (alleen de bediening) en bijna
  volledig (daaronder meer info, scrollbaar). Omhoog slepen aan het streepje of de titel (of in half op een lege plek), omlaag
  slepen of vegen verkleint, ver omlaag sluit. Tikken op het streepje wisselt ook (toetsenbord en muis). In volledig kun je ook
  vanaf elke plek in de inhoud omlaag trekken zodra die bovenaan staat (native touch-luisteraar met `passive: false`, in
  `Detail.jsx`; start je midden in het scrollen, dan scrolt eerst de inhoud en trek je daarna opnieuw, net als in Safari zelf).
  Sleep nooit starten op iets met een eigen gebaar (schuif, kleurwiel, knop): zie `OWN_GESTURE`; alleen het bedieningselement zelf, niet de lege ruimte ernaast (die sleept juist het blad). Omlaag trekken in de inhoud neemt het gebaar al na 2 px over: op iOS beslist Safari binnen een paar pixels of er gescrold wordt, en daarna kan een pagina de beweging niet meer stoppen (dan trekt de inhoud los met lege ruimte erboven). Bij hoge bediening zonder echte halve stand sluit een korte sleep omlaag. De luisteraars staan op `window`,
  anders verliest een snelle muis het blad. Half: de onderkant van het blad ligt op dezelfde plek als de onderkant van de tabbalk
  (`max(14px, --safe-bottom)`, zijkanten 10px); dat moet zo blijven. Volledig (zoals iOS): rand tot rand en tot de onderkant van het
  scherm, alleen de bovenhoeken rond; op een breed scherm blijft de breedte 480px, gecentreerd. Daartussen volgt alles `--sheet-t`
  (0 = half, 1 = volledig, `progress()` in `detents.js`), dus het blad wordt tijdens het slepen geleidelijk breder. De 20px onder het
  scrollgebied staat bewust buiten `.detail-scroll`, anders schemert de volgende kop door in de halve stand.
- Persoon: kaart met de locatie bovenaan het detailblad (`Detail/PersonMap.jsx`, rekenwerk in `hass/location.js`), al te zien in de halve stand. Geen kaartbibliotheek: losse
  plaatjes (tegels) van OpenStreetMap die HA zelf ophaalt en doorgeeft (`/api/map_tiles/raster`, met een tijdelijke code uit `map_tiles/access_token`), dus de telefoon vraagt de locatie nooit bij een
  kaartdienst op. Aanwezig in HA 2026.9 en later (ouder niet nagekeken), geen gedocumenteerde interface: ontbreekt hij, dan staat er "Kaart niet beschikbaar". Locatie = laatst gemelde coördinaten,
  anders de zone waarin de persoon is (`in_zones`; zoals HA, bewust zonder vermelding), anders "Locatie niet bekend". Blauwe cirkel = onnauwkeurigheid van de gps. Slepen over de kaart verschuift de kaart, niet het blad
  (`.person-map` staat in `OWN_GESTURE`; het blad sleep je aan de titel of het streepje), knijpen of + en − zoomt. Zolang je niet sleept volgt de kaart de persoon; daarna brengt de knop linksonder je terug.
  Kaartstijl (keuze linksboven, per apparaat bewaard in `calm-dashboard-map`): Automatisch, Licht, Donker, Rustig. HA geeft maar één kaart door (licht, geen satelliet); de andere zijn CSS-filters. "© OpenStreetMap" is verplicht. Demo: getekende nepkaart, `?nomap` = HA zonder kaartdienst. Getest in een echte HA door de eigenaar (23-12-2026).
- Info in het detailblad (`Detail/Info.jsx`, gegevens in `Detail/history.js`) hangt van de entiteit af. `historyKind`: cijfers
  (eenheid of `state_class`) krijgen een grafiek met laagste/gemiddeld/hoogste, al het andere een kleurenbalk zoals de geschiedenis
  van HA met per stand het percentage van de tijd (zo toont een Uptime Kuma-sensor ook zijn beschikbaarheid). Scripts, scènes en
  knoppen: alleen activiteit; tijdstempels en weer: geen geschiedenis. Metingen staan niet in het logboek, dus daar ook geen
  activiteit. Details (`detailRows` in `hass/content.js`): eerst wat bij dat soort apparaat hoort, daarna de rest. Alles komt uit
  `history/history_during_period` en `logbook/get_events` via `hass.callWS`; lukt dat niet, dan staat er "niet beschikbaar",
  nooit iets verzonnen. Perioden: 6 u / 24 u / 7 d.
  Oorzaak bij activiteit (`Detail/cause.js`): komt mee in het antwoord van het logboek (`context_*`, `source`), niets extra's opvragen. Zoals HA, plus wat de automatisering startte. Niets gemeld (knop aan de muur, sensor) = geen tekst, nooit raden.
  Namen van personen ziet iedereen (`user_id` van `person.*`, zoals HA), die van andere accounts alleen een beheerder (`config/auth/list`); anders "een ander account". HA bewaart het logboek ongeveer 5 s later, dus na een wijziging vragen we het na 7 s nog eens op (`useSaved`).
  Gemiddelde (`average`): gewogen naar tijd zoals de statistieken van HA; tijd zonder gegevens telt niet mee. Geen gemiddelde bij een meterstand (`state_class` total of total_increasing) of een richting in graden (`hasAverage`).
  Zolang het blad openstaat loopt de geschiedenis door: nieuwe meldingen komen erbij (`useAdded`) en de periode schuift mee; na meer dan 5 minuten slapen opnieuw laden (`hass/useWoke.js`, ook voor de tegel).
  Bij een andere periode blijft de vorige grafiek staan, met zijn eigen tijdas, tot de nieuwe binnen is (`Detail/useRemote.js`): een leeg vlak ertussen maakte het blad korter, zodat het versprong (gemeld door de eigenaar).
  Labels (`Axes` in `Info.jsx`, ronde waarden en tijden uit `Detail/axis.js`): waarden links, tijden onder, dunne hulplijnen; alleen in het detailblad, niet in tegels. Uit te zetten bij Instellingen ›
  Weergave › Grafieken (`appearance.graphLabels`, per weergave, standaard aan); uit = ook geen tijden onder de kleurenbalk. De lijn komt uit `trendRuns`: loopt door tot nu, met een gat waar niets gemeld is.
  Tekenen (tegel, detailblad en gemeten temperatuur): `linePath` houdt de lijn vlak tot de volgende melding en gaat dan met een zachte bocht (hoogstens 7 van 300 breed) naar de nieuwe waarde, nooit eroverheen. Geen schuine of vloeiende lijn tússen metingen: die verzint waarden.
  Veel metingen: `thin` bewaart per stukje tijd de laagste, hoogste en laatste waarde, zoals HA; nooit een gemiddelde.
  Thermostaat (`historyKind` = "climate"): één grafiek zoals in HA: gemeten temperatuur (lijn), ingestelde temperatuur (trapjes) en
  verwarmen/koelen als gekleurd vlak, alleen als de thermostaat `hvac_action` meldt. Temperaturen zijn attributen, dus deze aanvraag
  haalt attributen op (`fetchClimate`, zwaarder dan gewone geschiedenis; bij 7 d is dat de duurste). Tijd van een punt = `lu`, niet `lc`.
  Over een grafiek of kleurenbalk slepen (aanraken of muis) toont een lijn met een bubbel met de waarden van dat moment (`Detail/Scrub.jsx`):
  thermostaat gemeten/ingesteld/wat hij deed, cijfers de waarde, kleurenbalk de stand en sinds wanneer. Het is altijd het laatst gemelde
  voor dat moment (`at()` en `segmentAt()` in `history.js`), er wordt niets tussen twee metingen verzonnen; voor de eerste meting staat er
  "Nog geen gegevens". De bubbel verdwijnt bij loslaten. `.scrub` staat in `OWN_GESTURE` (het blad gaat er niet door slepen) en heeft
  `touch-action: pan-y`: verticaal vegen scrolt het blad en verbergt de bubbel.
- Dimmen in een tegel: een gewone schuif (`BrightnessBar` in `controls/Color/`, dik iOS-vlak, direct slepen). Schuiven in een tegel hebben `touch-action: none` (met `pan-y` kan iOS de aanraking na enkele px alsnog voor scrollen nemen en stopte het slepen bij ~3%; niet in Chromium te reproduceren). Pagina scrollen kan dus niet vanaf de schuif zelf.
  Per tegel kies je de plaats van de bediening, zoals in HA: **Onderkant** (eigen rij, de tegel groeit mee) of **Inline** (`tile.inline`,
  één bediening naast de naam; dwingt volle breedte en 1 rij af, `setInline` in `Tile/controls.js`; alleen bij lampen). De kaart zelf is
  geen dimmer meer (`DimSurface` is bewust verwijderd: werkte slecht op touch). Wijzig je de breedte of hoogte zelf, of zet je een tweede
  bediening aan, dan vervalt `inline` (`chooseControls`).
- Grafiek in een tegel (`Tile/TileGraph.jsx`, bediening `graph` in `controls.js`): alleen bij metingen (`historyKind` = "graph"), vanaf 2 rijen, van rand tot rand onderin en hoger als de tegel hoger is.
  Periode `tile.graphHours` (6/12/24/168, standaard 24), kleur `tile.color`. Geschiedenis één keer laden, daarna elke nieuwe meting erbij; na meer dan 5 minuten slapen opnieuw laden. Lijn uit `trendRuns`
  (`Detail/history.js`): was de sensor onbereikbaar, dan blijft er een gat. Geen cijfers of bubbel in de tegel (die staan in het detailblad); tikken op de grafiek = tikken op de tegel.
- Namen van iets nieuws: een nieuw tabblad heet "Nieuw" (`NEW_TAB`), maar het naamveld toont dat als voorbeeldtekst; een nieuwe groep heeft een lege naam (geen kopje).
- Soorten cover (`hass/covers.js`): rolluik, luifel, gordijn, garagedeur, poort, deur, raam. Automatisch uit `device_class`, per tegel te
  kiezen (`tile.coverType`, Instellingen › tegel › Uiterlijk › Soort). Eigen icoon per soort (`icons/covers.jsx`). Luifel: knoppen met uitklap-symbolen (←|→ uit, →|← in) en in het detailblad
  dezelfde staande schuif als een rolluik, maar met gestreept luifeldoek en een golfrand als vulling (`.awning` in `LevelSlider.css`;
  `inverted`: het doek hangt van boven, naar beneden slepen = uitrollen, de golfrand hangt onderaan; boven = dicht, onder = open). Zoals in HA:
  100% = open = uitgerold; de tekst Open/Dicht blijft. Geen omkeeroptie: komt een luifel omgekeerd, voeg die dan toe voor de schuif.
- Rolluik en garagedeur in het detailblad: ook een doek dat van boven hangt (met lamellen), want ze gaan van boven naar beneden dicht:
  de schuif toont het gesloten deel (`100 - positie`, label "Gesloten"), naar beneden slepen = sluiten. Gordijn, poort, deur en raam
  blijven onder = 0, boven = 100.
- Lampkleur: `controls/Color/` (dimmer, kleurenwiel, stalen, kleurbalk). Een bolletje of ring alleen als de lamp die kleur meldt. Meldt hij geen kleur, dan is de tegel warm geel, zoals het standaardgeel van HA (bewust).
- Tabbalk (`components/TabBar/`): de lens (actieve tabblad) is vast te pakken en te slepen, zoals in iOS. De lens volgt je vinger, het
  tabblad eronder kleurt mee, en bij loslaten glijdt hij naar het dichtstbijzijnde tabblad en wordt dat gekozen. Rekenwerk staat in
  `TabBar/drag.js` (getest in `tests/tabbar-drag.test.js`). Alleen het actieve tabblad heeft `touch-action: none`; de andere tabbladen
  blijven de balk gewoon scrollen als hij niet past.
- Detailblad en lang indrukken: het blad opent terwijl je vinger nog op de tegel ligt. Daarom is alles in het blad niet selecteerbaar
  (anders begint de browser met dezelfde aanraking tekst te selecteren) en sluit de achtergrond alleen als de aanraking daar ook begon
  (anders sluit de klik bij het loslaten het blad meteen weer). Hetzelfde geldt voor alles in het blad: een klik telt alleen als de aanraking
  ook in het blad begon (`onClickCapture` in `Detail.jsx`), anders klapt het blad open of schakelt een knop als je vinger toevallig op het
  streepje of een knop loslaat. Niet terugdraaien.
- Glas en kleurwissel: Safari (dus ook de iPhone-app) laat glas met `backdrop-filter` soms de OUDE achtergrondtint houden tot er iets
  opnieuw getekend wordt (scrollen, tikken). De tint komt van de gemaskeerde vlakken in `Background`. Daarom verandert de achtergrond niet
  meer door de kleur zelf te animeren, maar fadet een nieuwe laag er in (alleen `opacity`) over de oude heen (`Background/layers.js`);
  dat is dezelfde soort verandering als scrollen, en die volgt Safari wel. Daarbovenop herstelt `Glass/useGlassRefresh.js` het glas
  tijdens een kleurwissel (elk frame een kwart pixel blur-verschil, `[data-glass-refresh]` in `Glass.css`). In Chromium was dit probleem
  niet te reproduceren (daar is het glas na een wissel pixel-gelijk aan een vers geladen tabblad), dus de werking op iOS is niet in de tests
  aangetoond. Nieuw glas dat op de achtergrond ligt: gebruik `--glass-nudge` in de blur, zoals `Glass.css`.
- Keuzelijsten (`components/controls/Select/`, ook `Choice` in `Tile/Control.jsx` en het effect in het detailblad): geen systeemkeuzelijst
  (`<select>`), maar een eigen knop met menu, op elk apparaat hetzelfde: glas, vinkje bij de keuze, onder de knop (of erboven als daar
  meer ruimte is), hoogstens het halve scherm hoog en daarin scrollen; de gekozen optie staat in beeld. Pijltjes, Home/End, Enter en Escape werken;
  buiten tikken of scrollen sluit. Het menu hangt in `.app` (portal), zodat geen tegel of blad het afknipt. Geen blauwe rand na een klik
  (alleen `:focus-visible` met het toetsenbord). Staat de gemelde waarde niet in de lijst, dan toont de knop hem toch, zonder vinkje. Niets gemeld = "Kies een app/effect"; "Geen effect" alleen als de lamp `off` als effect meldt. In tegels staat de waarde rechts. Klikken in het menu stoppen bij het menu (`stopPropagation`).
- Streamingkastje (Apple TV, `hass/appletv.js`, `Detail/RemotePad.jsx`, `MediaControls` in `Detail.jsx`): bij een mediaspeler toont het detailblad
  alleen wat HA aanbiedt. **Aan/uit** = één ronde knop op de stand van HA (`setPower`: `media_player.turn_on`/`turn_off`, die schakelt de Apple TV
  echt; onderweg-signaal `power`): `isPlayerOn`: idle, playing, paused, buffering en on zijn aan; off, stand-by en onbekend niet (zoals HA), dan zet de knop hem aan. Let op: HA meldt `off` ook als
  de Apple TV slaapt maar zijn HomePods nog muziek spelen; wat HA meldt, tonen we. Tekst (`streamerStatus`, alleen voor streamingkastjes, herkend op
  naam of omdat er een eigen `remote.*` is): "Uit", "Aan" (idle; met de app uit `source`, anders `app_name` (`appOf`; een Apple TV meldt alleen `app_name`): "Aan · Netflix"), "Aan · <titel>"
  als er iets speelt, "Aan · <titel> · Gepauzeerd". In de geschiedenis alleen de stand (`streamerPast`: Uit, Aan, Speelt, Gepauzeerd), nooit de titel of app van nu. Andere spelers houden de tekst van HA. Aanraken (Instellingen › tegel › Aanraken): bij een mediaspeler die aan en uit kan, is er naast "Afspelen of pauzeren" ook de keuze
  "Aan of uit" (`power`, `tapActions.js`); bij een streamingkastje is "Op icoon tikken" standaard "Aan of uit" (`powerDefault`), de rest blijft zoals bij andere
  spelers. Icoon tikken werkt ook op de hoes van een mediaspeler (`.tile-art`, `useTap.js`). "Afspelen of pauzeren" zet hem aan als hij uit staat. Verder: Volume (een schuif als hij een stand meldt; anders, als hij het kan en aan is, − en + (`VolumeButtons.jsx`, `stepsVolume`), zonder stand); **App** = `source_list` met `media_player.select_source`
  (`selectSource`, onderweg-signaal `source`); en als er een `remote.*`-entiteit is: richtingknoppen (omhoog/omlaag/links/rechts/OK; geen veegvlak), Terug (`menu`),
  Beginscherm (`home`) en Afspelen/pauzeren via `remote.send_command`. De knoppen staan uit ("Zet hem aan om te bedienen") zolang de speler of de
  remote `off` meldt. De remote is een commando-entiteit: er staat nooit een stand van de Apple TV zelf, een geweigerd commando kleurt de knop
  kort rood, een onbereikbare remote zet de knoppen uit met "Niet bereikbaar". Remote zoeken: eerst `tile.remote`, anders de `remote.*` van
  hetzelfde apparaat (`hass.entities[...].device_id`), nooit raden op naam (`tile.remote = "none"`: bewust geen; Instellingen › tegel › Uiterlijk ›
  Afstandsbediening). Typen (`apple_tv.set_keyboard_text`) staat alleen als er een `binary_sensor` met "keyboard" in de id op hetzelfde apparaat is
  EN de `config_entry_id` op te halen is (`config/entity_registry/get`, alleen beheerders); het veld is uit zolang het toetsenbord niet in beeld is.
  Knoppen en typen getest op een echte Apple TV door de eigenaar (23-12-2026). De demo (`demo_apple_tv`) bootst het na. Het tekstveld heeft `user-select: text` (de rest van het blad niet),
  anders werkt typen op iOS niet.
- Back-up (`settings/backup.js`, Instellingen › Back-up): alle instellingen als tekst bewaren en terugzetten.
- Alle tabbladen staan naast elkaar in een scroll-snap-baan (`pages/TabsPage.jsx`); instelschermen schuiven eroverheen. Instelschermen (`Page.css`) scrollen nooit zijwaarts (`overflow-x: hidden`): de formaatgreep van een tegel op volle breedte steekt 18 px buiten de tegel en maakte de pagina 2 px te breed.
- Kleur alleen als iets aan is; actieve alarmen (rook, lekkage…) staan rood bovenaan Thuis.

## Harde regel: alleen feiten
Toon nooit een stand die Home Assistant nog niet heeft gemeld (Sjoerds origineel deed dat wel).
**Bedoeling (uitleg van de eigenaar):** het gaat om standen van apparaten. Tik je op verwarmen, dan tonen we pas dat hij verwarmt als de entiteit dat zegt. Het is geen reden om gegevens weg te laten die een integratie wel geeft,
zoals een voorlopige racetijd: die tonen we, met een korte vermelding dat hij voorlopig is.
**De sensor is leidend** (eigenaar, 22-12-2026): een blok of tegel toont wat zijn eigen bron meldt. Geen gegevens uit andere bronnen samenvoegen, afleiden of zelf onthouden om een lege sensor aan te vullen; dat is niet de kern van HA.
- `entity.state` en `attributes` zijn altijd echt. Wat gevraagd maar niet bevestigd is, staat apart in
  `entity._requested` (`src/hass/requested.js`) en geeft alleen een "onderweg"-signaal (`.is-pending`,
  streepje op een schuif). Uitzondering: de waarde onder je vinger, en wat je met − en + instelt (doeltemperatuur, tv-vertraging van F1):
  dat knippert zacht tot het bevestigd is (akkoord van de eigenaar).
- Thermostaat: kleur en tekst via `thermostatNow()` in `selectors.js`, alleen op `hvac_action`.
- Vinkje na scène/script/knop pas als HA de opdracht heeft aangenomen; bij een fout een kruisje.
- Nieuwe bediening: voeg een geval toe aan `tests/facts.test.jsx`.
- Onbereikbaar = "Niet bereikbaar", nooit "uit" of "dicht"; een rolluik zonder positie toont geen percentage.

## Lessen / ontwerpbeslissingen om te behouden
- **Thermostaat:** kleuren op basis van `hvac_action` (heating = oranje, cooling = blauw, idle = neutraal),
  NIET op de modus (die staat vaak altijd op `heat`). De modus-knoppen hebben altijd hun eigen kleur
  (heat = oranje, cool = blauw, off = grijs), los van de kaartkleur.
- **Doeltemperatuur met −/+:** vaste kolombreedtes en cijfers van gelijke breedte, anders verspringen de knoppen
  bij 19,5 vs 20. Wijzigingen debouncen (700 ms) en lokaal tonen tot de service-call klaar is.
- **Knop/script:** zichtbare bevestiging zodra HA de opdracht heeft aangenomen (groene check, "Uitgevoerd", bij een script "Gestart" want dan is het pas begonnen, kort trillen). Knoppen/scripts
  tonen geen zinloze status.
- **Entiteit-bewuste opties:** toon alleen instellingen die voor die entiteit kunnen werken
  (dimmer alleen bij dimbare lamp, knoppen bij cover/vacuum, tijdweergave bij timestamp-sensoren).
  Bij wisselen van entiteit verouderde opties opruimen.
- **Statusinhoud** zoals de standaard HA-tile: lijst van `state` / `last_changed` / `last_updated` /
  attributen, per entiteit andere keuzes; verstandige defaults per domein (cover: status + positie,
  licht: status + helderheid). Gebruik `hass.formatEntityState` / `formatEntityAttributeValue` /
  `formatEntityAttributeName` met veilige terugval.
- **Timestamp-sensoren** (bijv. eindtijd vaatwasser/droger): relatieve weergave ("over 1 u 25 min")
  of resterend; verversen elke 30 s.

## Stappen
1. [x] Basis, tabbladen, tegels, instellingen via de GUI, gegroepeerde kaarten, lampkleur, weergave.
2. [x] Back-up van de indeling als tekst.
3. [ ] Proef in een echte Home Assistant (app, Safari, Edge).
   - [x] "Wie ziet wat" met een tablet-account: getest door de eigenaar (23-12-2026), wisselen werkt.
4. [ ] Later: knoppen vorige en volgende in het detailblad van een mediaspeler (`media_previous_track`, `media_next_track`), naast afspelen/pauzeren.
5. [ ] Later, geen haast: meerdere voorwaarden per tegel (nu één, `showIf`).

## Uitrollen naar Home Assistant
Eén manier voor iedereen, ook voor de eigenaar: de Marketplace van HA (voorheen HACS), als eigen repository (besluit 26-12-2026).
- `custom_components/rura_dash/` is een kleine integratie: zet de pagina in de zijbalk (`/rura-dash`, component `rura-dash`; niet wijzigen) en haalt pdf's op. Het dashboard zelf zit in de map `www`,
  die alleen in de zip van een release bestaat (`scripts/package.sh`). Versie in `manifest.json` van de repo is altijd 0.0.0; de zip krijgt die uit `package.json`.
- Merge naar `main` → GitHub test, bouwt en maakt release `v<versie>` als **pre-release** (`build.yml`). De eigenaar heeft testversies aan staan, anderen (zoals zijn ouders) niet. Vrijgeven = het vinkje
  "Set as a pre-release" uitzetten. **Dat doet de eigenaar, of Claude alleen als hij erom vraagt.** Bestaat de versie al, dan gebeurt er niets.
- HA vraagt na elke update om een herstart. Alleen nodig als er Python in `custom_components/` wijzigt; **zet dat dan bij die versie in `CHANGELOG.md`** ("Herstart nodig"). Verder leest de lader bij elk openen het versiebestand.
- Naam sinds 26-12-2026: Rura Dash (Rura = Latijn voor de Roer), eerst Calm Dashboard. **De opslag houdt de oude naam**: `calm_dashboard` in HA, `calm-dashboard-settings` en `calm-dashboard-map` in de browser. Nooit wijzigen, anders is ieders indeling weg.
- De tekst van een release is het bovenste stuk van `CHANGELOG.md`.
- Getest in een tijdelijke HA 2026.12.3 (26-12-2026): toevoegen naast de oude installatie, overstappen, bijwerken zonder herstart, herladen, verwijderen, foutmeldingen, en hassfest zonder fouten.
  Nog niet getest: installeren en bijwerken via de Marketplace zelf (kan pas met een release) en het maken van die release.
  Zelf nog eens hassfest draaien: `python -m script.hassfest --action validate --integration-path <map>` vanuit de broncode van HA, met het pakket `packages/hassfest` geïnstalleerd.

Draaien: `npm run dev` (demohuis, of je eigen huis uit `local/mockHome.js`; `?demo` = altijd demohuis, `?error` = HA weigert alles,
`?alarm`, `?fast`, `?guest`, `?tablet`, `?nomap`, `?f1=...`, `?old` = HA zonder opslag, `?noload` = indeling laden mislukt), `npm test`, `npm run build`.
