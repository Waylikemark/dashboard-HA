# Wijzigingen

Nieuwste bovenaan. Iets nieuws verhoogt het middelste nummer (1.7.0 → 1.8.0), een reparatie het laatste (1.7.0 → 1.7.1).
Welke versie je hebt, staat in het dashboard bij Instellingen › Versie van dit dashboard.

## 1.18.0 (26 december 2026)

### Nieuw
- **Installeren en bijwerken via de Marketplace** van Home Assistant (voorheen HACS), in plaats van bestanden kopiëren. Je krijgt een melding als er een nieuwe versie is, leest wat er verandert en kunt terug naar een oudere versie (#50).
- **Het dashboard heet nu Rura Dash.** Het adres is `/rura-dash` in plaats van `/calm`; je indeling blijft gewoon staan (#50).

### Let op
- De oude manier (`update.py`, `calm_dashboard.yaml` en het seintje van GitHub) stopt hiermee. Heb je het dashboard zo geïnstalleerd, volg dan één keer "Overstappen van de oude installatie" in de README. Je indeling blijft bewaard (#50).

## 1.17.0 (23 december 2026)

### Nieuw
- **Volgorde van de tekst onder de naam:** kies je bij een tegel zelf wat er staat, dan sleep je de onderdelen nu in de volgorde die je wilt. Dat kan ook bij badges en in de ondertitel (#49).

## 1.16.0 (23 december 2026)

### Nieuw
- **Wie of wat deed het?** Bij Activiteit in het detailblad staat nu onder elke regel de oorzaak, als Home Assistant die weet: wie het deed, welke automatisering of welk script, en bij een automatisering ook waardoor die startte (#48).

### Opgelost
- **Activiteit** toont een actie nu ook als je hem uitvoert terwijl het blad openstaat. Eerst ontbrak de laatste regel vaak (#48).
- Bij een script of automatisering stond er Engelse tekst ("started"); dat is nu "Gestart" (#48).

## 1.15.3 (22 december 2026)

### Opgelost
- **Eén kapotte tegel maakt niet meer het hele dashboard leeg.** Alleen die tegel toont "Kan niet getoond worden"; de rest blijft werken. Hij probeert het vanzelf opnieuw. Hetzelfde geldt voor een groep, een F1-blok, een badge, het detailblad en een hele pagina (#47).
- **Je indeling kan niet meer overschreven worden als het laden mislukt.** Aanpassen kan pas zodra je indeling van Home Assistant binnen is. Tot die tijd zie je waarom het niet kan, en blijft het dashboard het proberen (#47).

## 1.15.2 (22 december 2026)

### Opgelost
- **Detailblad verspringt niet meer** als je bij de geschiedenis wisselt tussen 6 u, 24 u en 7 d. De vorige grafiek blijft staan tot de nieuwe er is. Ook de lijst met activiteit knippert niet meer als een apparaat verandert (#46).

## 1.15.1 (22 december 2026)

### Opgelost
- **Apparaten die hun stand niet terugmelden** (zoals sommige 433MHz-schakelaars) tonen in het detailblad twee knoppen, Aan en Uit, in plaats van een schakelaar. Zo kun je altijd beide kiezen, ook als Home Assistant de stand verkeerd aanneemt (#45).

## 1.15.0 (22 december 2026)

### Nieuw
- **Volume zachter en harder** in het detailblad van een mediaspeler die niet meldt hoe hard hij staat, zoals een Apple TV aan een tv. Meldt hij dat wel, dan blijft het de schuif (#44).

### Opgelost
- **Weer:** bestaat de weerdienst die je koos niet meer, dan staat er "Weer niet gevonden". Eerst kwam er ongemerkt een andere dienst voor in de plaats (#44).
- **Aan-knop van een mediaspeler:** is niet meer blauw als de stand onbekend of stand-by is. Tikken zet hem dan aan, zoals in Home Assistant (#44).
- **F1, volgende race:** een sessie die uitloopt blijft blauw zolang F1 Sensor meldt dat hij bezig is, en wordt grijs zodra hij is afgevlagd. Eerst telde alleen een geschatte duur (#44).
- **Script:** na het tikken staat er "Gestart" in plaats van "Uitgevoerd", want het script kan nog bezig zijn (#44).
- **Geschiedenis in het detailblad** loopt door zolang het blad openstaat, in plaats van te stoppen bij het moment van openen (#44).
- **Schakelaar met onbekende stand:** toont twee knoppen, Aan en Uit, in plaats van een schakelaar die op uit staat (#44).
- **Thermostaat met onbekende stand:** toont "Onbekend" in plaats van "Stand: unknown" (#44).
- **Race control:** meldt het als de baanstatus niet bijgewerkt kon worden (#44).

## 1.14.1 (22 december 2026)

### Opgelost
- **Gegroepeerde kaart:** een apparaat waarvan de stand onbekend is, telt niet meer als dicht of uit. "Alles dicht" staat er alleen als het voor alles geldt; anders zie je bijvoorbeeld "2 dicht · 1 onbekend". Beweegt er een rolluik, dan staat er "Gaat open" of "Gaat dicht" (#43).
- **Gemiddelde onder grafieken:** telt nu hoelang een waarde gold, in plaats van hoe vaak hij gemeld werd. Bij meterstanden (kWh, gas, water) en windrichting staat er geen gemiddelde meer, want dat zegt daar niets (#43).
- **Lijn in grafieken:** korte pieken verdwijnen niet meer. De lijn blijft vlak tot er iets nieuws gemeld wordt en gaat dan met een zachte bocht naar de nieuwe waarde; er staat dus geen verloop meer dat er nooit was (#43).
- **Geschiedenis van een Apple TV:** toont alleen de stand (Uit, Aan, Speelt, Gepauzeerd). Eerst stond de titel van nu ook bij gisteren (#43).
- **Mediaspeler op pauze:** de tegel zegt nu "Gepauzeerd" voor de artiest. Speelt er niets, dan zie je de naam en de stand in plaats van de laatste titel (#43).
- **Lamp op de laagste stand:** toont nu 1% in plaats van 0% (#43).
- **App van een Apple TV:** de tegel ("Aan · Netflix") en de keuzelijst herkennen nu welke app openstaat, en een keuze wordt meteen bevestigd (#43).
- **Keuzelijsten:** "Geen app" en "Geen effect" staan er niet meer als er wel iets gemeld is. Staat de gemelde naam niet in de lijst, dan zie je hem toch (#43).
- **Tegels blijven even hoog:** een lange naam maakt een tegel van één rij niet meer hoger (#43).

## 1.14.0 (22 december 2026)

### Nieuw
- **WK-stand met een schakelaar:** coureurs en teams in één kaart. Je kiest zelf met welke van de twee hij begint (#42).

### Veranderd
- Bij Toevoegen staat nog maar één kaart "WK-stand". Daarna kies je: coureurs, teams of beide. Kaarten die je al had, blijven zoals ze zijn (#42).

## 1.13.1 (22 december 2026)

### Opgelost
- **FIA-documenten:** je ziet nu alle pagina's, passend op de breedte van je scherm. Zoomen kan met twee vingers, dubbeltikken of de knoppen − en + (#41).
  Hiervoor moet je **eenmalig bestanden kopiëren naar Home Assistant**: zie "FIA-documenten" in de README. Zonder die stap blijft de oude weergave.

## 1.13.0 (22 december 2026)

### Nieuw
- **Drie F1-blokken voor tijdens een sessie** (Toevoegen › Blokken, #40):
  - **Race control:** alle berichten van de wedstrijdleiding met vlagkleuren en de toestand van de baan. Blauwe vlaggen en track limits staan standaard uit.
  - **Onderzoeken en straffen:** wat loopt er, tegen wie en waarom.
  - **Tv-vertraging:** instellen met −5, −1, +1 en +5 seconden, of meten door te tikken zodra je het moment op tv ziet.
- **FIA-documenten** als F1-blok: beslissingen, oproepen en overtredingen van dit raceweekend. Tik op een document en de pdf opent in een blad binnen het dashboard (#40).
- **Je F1-tabblad wisselt vanzelf:** per F1-blok kies je "Altijd", "Tijdens sessie" of "Buiten sessie". Race control, onderzoeken en tv-vertraging staan op "Tijdens sessie": van ongeveer een uur voor de start tot een kwartier na afloop (#40).
- "Volgende race" toont "Bezig" zodra F1 Sensor meldt dat de sessie loopt (#40).

## 1.12.0 (22 december 2026)

### Nieuw
- **Toevoegen aan een groep gaat via één knop**, in plaats van vier. Je kiest tussen apparaten en blokken; zoeken doorzoekt allebei (#39).
  - **Apparaten** staan per ruimte, zoals in Home Assistant. Tik je er een aan, dan kies je eerst hoe hij eruitziet, met echte voorbeelden. Daarna kun je meteen de volgende toevoegen.
  - **Blokken** hebben een klein voorbeeld: titel, ondertitel, gegroepeerde kaart en F1. "F1 toevoegen" is dus geen losse knop meer.
- Iconen "Raceauto" en "Racehelm" (#39).

### Gewijzigd
- Ook bij het kiezen van badges, voorwaarden en apparaten voor een gegroepeerde kaart staan entiteiten nu per ruimte (#39).

## 1.11.0 (22 december 2026)

### Nieuw
- **F1-blokken**, met gegevens van de integratie [F1 Sensor](https://github.com/Nicxe/f1_sensor) (6.1 of nieuwer): Instellingen › tabblad › groep › F1 toevoegen. De knop staat er alleen als F1 Sensor in je Home Assistant draait (#38).
  - **Volgende race:** aftellen en alle sessies in jouw tijd. Vrije trainingen zijn te verbergen.
  - **WK-stand:** coureurs of teams, met een top die je zelf kiest en een knop voor de rest.
- Icoon "Finishvlag" voor een tabblad of tegel (#38).

## 1.10.0 (22 december 2026)

### Nieuw
- **Titels en ondertitels binnen een groep**, zoals in Home Assistant: Instellingen › tabblad › groep › Titel toevoegen. Je versleept ze tussen de tegels. Zijn alle tegels eronder verborgen, dan verdwijnt de titel ook (#37).
- **Samenvoegen met de groep erboven:** zo zet je op een breed scherm groepen onder elkaar in één kolom. De naam van de groep blijft als titel staan en alle instellingen van de tegels blijven bewaard. Losmaken kan met "Eigen groep maken" bij de titel (#37).

## 1.9.0 (22 december 2026)

### Nieuw
- **Labels bij grafieken** in het detailblad: waarden links en tijden eronder, met dunne hulplijnen. Uit te zetten bij Instellingen › Weergave › Grafieken (#36).

### Opgelost
- De grafiek in het detailblad stopte bij de laatste meting; hij loopt nu door tot nu. Was een sensor onbereikbaar, dan blijft er een gat in de lijn (#36).

## 1.8.0 (22 december 2026)

### Nieuw
- **Grafiek in een tegel:** bij metingen zoals temperatuur of vermogen toont de tegel het verloop van de laatste 6, 12 of 24 uur of 7 dagen. Aan te zetten per tegel bij Formaat; de kleur kies je bij Uiterlijk (#35).

### Gewijzigd
- Een tegel van een meting die al twee of meer rijen hoog was, toont nu vanzelf de grafiek (#35).
- Een nieuwe groep heeft geen kopje tot je er een invult, in plaats van "Nieuwe groep" (#35).

### Opgelost
- De naam van een nieuw tabblad kun je meteen intypen; "Nieuw" hoef je niet meer eerst weg te halen (#35).

## 1.7.1 (22 december 2026)

### Opgelost
- **Wie ziet wat:** een account terugzetten van een dashboard van Home Assistant naar een weergave werkt nu ook. Een scherm dat al open staat, wisselt meestal meteen (#34).
- De keuze wordt niet meer vastgezet in het profiel van het account; wat versie 1.7.0 daar had ingesteld, wordt opgeruimd zodra dat account dit dashboard opent (#34).

## 1.7.0 (22 december 2026)

Alles sinds de eerste versie; het nummer was tot nu toe niet opgehoogd (PR #1 tot en met #33).

### Nieuw
- **Weergaven:** meerdere indelingen naast elkaar, bijvoorbeeld een voor de telefoon en een voor een muurtablet, elk met eigen tabbladen, tegels en uiterlijk (#25, #27).
- **Wie ziet wat:** per account een weergave van dit dashboard of een dashboard van Home Assistant zelf (#28).
- **Personen:** kaart met de locatie in het detailblad, met slepen, zoomen en een keuze voor de kaartstijl (#30, #31).
- **Detailblad:** twee standen, met geschiedenis, activiteit en details. Slepen over een grafiek toont de waarden van dat moment (#3, #4, #5).
- **Ondertitel en badges** per tabblad in te stellen, met eigen naam, tekst en icoon (#19, #20, #21).
- **Apple TV:** aan en uit, app kiezen, afstandsbediening en typen (#23, #24).
- **Lampen:** helderheid als schuif, onderaan of naast de naam (#7).
- **Rolluiken en meer:** eigen soorten zoals luifel, gordijn en garagedeur, met een passende schuif (#12, #13, #14).
- **Tabbalk:** de lens is te slepen, zoals in iOS (#1).
- **Begroeting** op het startscherm is uit te zetten (#32).
- **Eigen keuzemenu** in plaats van dat van het systeem (#22).
- **Iconen** voor streamingkastjes en gebouwen uit Roermond (#17, #18).
- **Versie:** Instellingen toont ook de code van de bouw, en deze lijst bestaat (#33).

### Gewijzigd
- De algemene tik-instelling voor lampen en schakelaars is weg; dit stel je per tegel in (#10).
- De losse schakelaars voor de startpagina zijn opgegaan in "Wie ziet wat" (#28).

### Opgelost
- Schuiven in tegels stopten op een aanraakscherm soms na een klein stukje (#9).
- Lang indrukken opende het detailblad niet altijd goed, en gebaren zaten elkaar in de weg (#1, #6).
- Glas hield in Safari soms de oude achtergrondkleur (#2).
- Instelschermen scrolden zijwaarts (#16).
- Kleine verbeteringen aan teksten, de schuif van rolluiken en het bekijken van een andere weergave (#11, #15, #26).

## 1.6.0 (20 december 2026)

Eerste versie in deze repo.
