# Changelog

De nieuwste versie staat bovenaan. Het nummer tussen haakjes verwijst naar de pull request.

## 1.18.0 (26 december 2026)

**Herstart nodig.**

### Nieuw
- Installeren en bijwerken gaat via de Marketplace van Home Assistant (#50).

### Gewijzigd
- Het dashboard heet nu Rura Dash en staat op `/rura-dash` in plaats van `/calm`. Bestaande indelingen blijven bewaard (#50).

### Verwijderd
- Installeren met `calm_dashboard.yaml` en bijwerken met `update.py` (#50).

## 1.17.0 (23 december 2026)

### Nieuw
- Volgorde van de tekst onder de naam aanpassen door te slepen, bij tegels, badges en de ondertitel (#49).

## 1.16.0 (23 december 2026)

### Nieuw
- Activiteit in het detailblad toont wie of wat een wijziging veroorzaakte, als Home Assistant dat weet (#48).

### Opgelost
- Een actie die je uitvoert terwijl het detailblad openstaat, ontbrak vaak bij Activiteit (#48).
- Activiteit van scripts en automatiseringen was deels in het Engels (#48).

## 1.15.3 (22 december 2026)

### Opgelost
- Een fout in één tegel maakte het hele dashboard leeg. Nu toont alleen die tegel "Kan niet getoond worden". Dit geldt ook voor groepen, F1-blokken, badges, het detailblad en pagina's (#47).
- Een indeling kon worden overschreven als het laden was mislukt. Aanpassen kan nu pas als de indeling is geladen (#47).

## 1.15.2 (22 december 2026)

### Opgelost
- Het detailblad versprong bij het wisselen tussen 6 u, 24 u en 7 d (#46).
- De lijst met activiteit knipperde als een apparaat veranderde (#46).

## 1.15.1 (22 december 2026)

### Gewijzigd
- Apparaten die hun stand niet terugmelden, zoals sommige 433MHz-schakelaars, hebben in het detailblad twee knoppen: Aan en Uit (#45).

## 1.15.0 (22 december 2026)

### Nieuw
- Volumeknoppen − en + voor mediaspelers die hun volume niet melden, zoals een Apple TV aan een tv (#44).

### Gewijzigd
- Een script toont na het tikken "Gestart" in plaats van "Uitgevoerd" (#44).
- Een schakelaar met een onbekende stand toont twee knoppen: Aan en Uit (#44).

### Opgelost
- Als de gekozen weerdienst niet meer bestond, verscheen ongemerkt een andere. Nu staat er "Weer niet gevonden" (#44).
- De aan-knop van een mediaspeler was blauw bij een onbekende stand of stand-by (#44).
- Een F1-sessie die uitliep, werd te vroeg als afgelopen getoond (#44).
- De geschiedenis in het detailblad stopte bij het moment van openen (#44).
- Een thermostaat met een onbekende stand toonde "Stand: unknown" (#44).
- Race control meldde het niet als de baanstatus niet bijgewerkt kon worden (#44).

## 1.14.1 (22 december 2026)

### Gewijzigd
- Het gemiddelde bij grafieken telt mee hoelang een waarde gold. Meterstanden en windrichting hebben geen gemiddelde meer (#43).
- De lijn in grafieken blijft vlak tot de volgende meting (#43).
- Een lange naam maakt een tegel van één rij niet meer hoger (#43).

### Opgelost
- Een gegroepeerde kaart telde een onbekende stand als dicht of uit (#43).
- Korte pieken ontbraken in grafieken (#43).
- De geschiedenis van een Apple TV toonde de huidige titel ook bij eerdere momenten (#43).
- Een gepauzeerde of gestopte mediaspeler toonde de laatste titel alsof die nog speelde (#43).
- Een lamp op de laagste stand toonde 0% (#43).
- De geopende app van een Apple TV werd niet herkend (#43).
- Keuzelijsten toonden "Geen app" of "Geen effect" terwijl er wel iets was gemeld (#43).

## 1.14.0 (22 december 2026)

### Nieuw
- WK-stand met coureurs en teams in één kaart, met een schakelaar (#42).

### Gewijzigd
- Bij Toevoegen staat nog één kaart voor de WK-stand. Daarna kies je coureurs, teams of beide (#42).

## 1.13.1 (22 december 2026)

### Opgelost
- FIA-documenten toonden op een iPhone alleen de eerste pagina. Je ziet nu alle pagina's en kunt zoomen (#41).

## 1.13.0 (22 december 2026)

### Nieuw
- F1-blokken voor tijdens een sessie: race control, onderzoeken en straffen, en tv-vertraging (#40).
- F1-blok met de FIA-documenten van het raceweekend (#40).
- Per F1-blok instellen wanneer het zichtbaar is: altijd, tijdens een sessie of erbuiten (#40).
- "Volgende race" toont "Bezig" als F1 Sensor meldt dat de sessie loopt (#40).

## 1.12.0 (22 december 2026)

### Nieuw
- Iconen "Raceauto" en "Racehelm" (#39).

### Gewijzigd
- Toevoegen aan een groep gaat via één knop, met apparaten per ruimte en blokken. Bij een apparaat kies je eerst een vorm (#39).
- Entiteiten staan ook per ruimte bij badges, voorwaarden en gegroepeerde kaarten (#39).

## 1.11.0 (22 december 2026)

### Nieuw
- F1-blokken voor de volgende race en de WK-stand, met gegevens van [F1 Sensor](https://github.com/Nicxe/f1_sensor) 6.1 of nieuwer (#38).
- Icoon "Finishvlag" (#38).

## 1.10.0 (22 december 2026)

### Nieuw
- Titels en ondertitels binnen een groep (#37).
- Groepen samenvoegen tot één kolom, en weer splitsen (#37).

## 1.9.0 (22 december 2026)

### Nieuw
- Waarden en tijden bij grafieken in het detailblad, uit te zetten bij Instellingen › Weergave › Grafieken (#36).

### Opgelost
- De grafiek in het detailblad stopte bij de laatste meting. Hij loopt nu door tot nu, met een gat als de sensor onbereikbaar was (#36).

## 1.8.0 (22 december 2026)

### Nieuw
- Grafiek in de tegel van een meting, over 6, 12 of 24 uur of 7 dagen (#35).

### Gewijzigd
- Tegels van metingen met twee of meer rijen tonen vanzelf een grafiek (#35).
- Een nieuwe groep heeft geen kopje tot je een naam invult (#35).

### Opgelost
- Bij een nieuw tabblad moest je eerst de naam "Nieuw" weghalen (#35).

## 1.7.1 (22 december 2026)

### Opgelost
- Een account terugzetten van een dashboard van Home Assistant naar een weergave werkte niet (#34).
- De keuze bij "Wie ziet wat" werd vastgelegd in het profiel van het account. Dat gebeurt niet meer, en de oude instelling wordt opgeruimd (#34).

## 1.7.0 (22 december 2026)

Bevat alle wijzigingen sinds de eerste versie (#1 tot en met #33).

### Nieuw
- Meerdere weergaven, elk met eigen tabbladen, tegels en uiterlijk (#25, #27).
- Per account kiezen welke weergave of welk dashboard opent (#28).
- Kaart met de locatie van een persoon (#30, #31).
- Detailblad met geschiedenis, activiteit en details (#3, #4, #5).
- Ondertitel en badges per tabblad (#19, #20, #21).
- Apple TV: aan en uit, app kiezen, afstandsbediening en typen (#23, #24).
- Helderheid van lampen als schuif in de tegel (#7).
- Soorten zonwering, zoals luifel, gordijn en garagedeur (#12, #13, #14).
- Tabbladen wisselen door over de tabbalk te slepen (#1).
- Begroeting uitzetten (#32).
- Eigen keuzelijsten in plaats van die van het systeem (#22).
- Iconen voor streamingkastjes en gebouwen in Roermond (#17, #18).
- Versie en bouwcode in Instellingen (#33).

### Gewijzigd
- De tikactie van lampen en schakelaars stel je per tegel in (#10).
- De schakelaars voor de startpagina zijn vervangen door "Wie ziet wat" (#28).

### Opgelost
- Schuiven in tegels stopten soms na een klein stukje (#9).
- Ingedrukt houden opende het detailblad niet altijd (#1, #6).
- Glas hield in Safari soms de oude achtergrondkleur (#2).
- Instelschermen scrolden zijwaarts (#16).
- Kleine verbeteringen aan teksten en rolluiken (#11, #15, #26).

## 1.6.0 (20 december 2026)

Eerste openbare versie.
