# Rura Dash

Dashboard voor Home Assistant. *Rura* is de Latijnse naam van de Roer, de rivier waar Roermond naar genoemd is.

Een rustig dashboard in iOS-stijl als eigen pagina in Home Assistant (`panel_custom`, React + Vite).

- Een tabblad per kamer, met tegels voor lampen, rolluiken, thermostaat, muziek, stofzuiger, sensoren en scripts.
- Alles stel je in op het scherm zelf: tabbladen, tegels, namen, iconen, formaat en kleuren. Geen YAML.
- Meerdere weergaven, bijvoorbeeld een voor je telefoon en een voor een muurtablet. Je kiest per account wie wat ziet.
- Groepen met titels en ondertitels. Op een breed scherm staan groepen naast elkaar; voeg je ze samen, dan staan ze in één kolom.
- Een grafiek in de tegel van een meting, zoals de buitentemperatuur.
- Formule 1: de volgende race met alle sessies, de WK-stand, de documenten van de FIA, en tijdens een sessie race control, onderzoeken en straffen en de vertraging voor de tv, als je de integratie [F1 Sensor](https://github.com/Nicxe/f1_sensor) (6.1 of nieuwer) hebt.
- Lang indrukken opent een blad met bediening, geschiedenis en activiteit; bij personen ook een kaart met de locatie.
- Het toont alleen standen die Home Assistant echt heeft gemeld.
- Instellingen staan in Home Assistant en gelden op al je apparaten.

Nodig: Home Assistant 2026.11 of nieuwer. De teksten op het scherm zijn Nederlands.

## Bekijken zonder Home Assistant

```bash
npm install
npm run dev
```

Je ziet dan een verzonnen huis. Wat je instelt, blijft in je browser.

## Installeren

Het dashboard komt naast je bestaande dashboards te staan. Je installeert het met de Marketplace, die in Home Assistant zit.

1. Ga naar **Instellingen › Marketplace** en voeg in het menu een eigen repository toe: `https://github.com/Waylikemark/rura-dash`,
   soort *Integratie*.
2. Open **Rura Dash** en download het. Vraagt Home Assistant om een herstart, doe die dan.
3. Ga naar **Instellingen › Apparaten en diensten › Integratie toevoegen** en kies **Rura Dash**. Daarna staat **Rura Dash** in de zijbalk.
4. Open het dashboard en voeg via het tandwiel rechtsboven je tabbladen en tegels toe. Dat kan alleen als beheerder.

## Overstappen van de oude installatie

Alleen nodig als je het dashboard vóór versie 1.18.0 met de hand hebt geïnstalleerd (`calm_dashboard.yaml` en `update.py`). Je indeling staat in
Home Assistant zelf en blijft bewaard.

1. Maak een back-up van Home Assistant, en kopieer de tekst bij Instellingen › Back-up van het dashboard.
2. Volg alle stappen van *Installeren*. Het nieuwe dashboard komt naast het oude te staan, met dezelfde indeling: beide gebruiken dezelfde opslag.
3. Open **Rura Dash** en kijk of alles klopt. Bij Instellingen › Versie van dit dashboard staat 1.18.0 of hoger.
4. Opent Home Assistant met het oude dashboard, kies dan in het nieuwe bij Instellingen › Weergaven *Open Home Assistant met dit dashboard*.
   Pas eigen links en snelkoppelingen aan: het adres is nu `/rura-dash` in plaats van `/calm`.
5. Verwijder `/config/packages/calm_dashboard.yaml` en herstart Home Assistant. Het oude dashboard is nu weg.

Werkt alles, dan kan dit weg:

| Waar | Wat |
|---|---|
| `/config` | de map `calm-dashboard` |
| `/config/www` | alle bestanden die met `calm-dashboard` beginnen |
| `secrets.yaml` | de regel `calm_dashboard_webhook` |
| `configuration.yaml` | de regel `packages: ...`, maar alleen als er niets anders in de map `packages` staat |
| GitHub › Settings › Webhooks | de webhook naar je Home Assistant |
| Cloudflare › IP access rules | de regels voor GitHub, als je ze alleen hiervoor had gemaakt |

Een tegel met het script *Dashboard bijwerken* toont daarna "Niet gevonden"; haal die weg. Werkt het niet? Zet `calm_dashboard.yaml` terug
en herstart: dan heb je het oude dashboard weer.

## Weergaven en accounts

Bij Instellingen › Weergaven maak je extra indelingen, elk met eigen tabbladen, tegels en uiterlijk. Onder **Wie ziet wat** kies je per
account van Home Assistant een weergave van dit dashboard, of een gewoon dashboard van Home Assistant.

- Home Assistant moet daarvoor met dit dashboard openen; staat dat nog niet zo, dan staat er een knop om het aan te zetten. Dit dashboard
  stuurt het account dan door naar wat je gekozen hebt.
- Een scherm dat al open staat wisselt meestal meteen, anders de volgende keer dat Home Assistant opent.
- Heeft een account in Profiel zelf een dashboard gekozen, dan gaat dat voor. Zet het daar op *Automatisch* om de keuze van hier te volgen.

## Bijwerken

Wat er per versie veranderd is, staat in [CHANGELOG.md](CHANGELOG.md). Welke versie je hebt, zie je bij Instellingen › Versie van dit
dashboard, bijvoorbeeld `1.7.0 (a1b2c3d4)`. De code tussen haakjes hoort bij precies één bouw: is die op twee apparaten gelijk, dan draaien
ze hetzelfde.

Is er een nieuwe versie, dan toont Home Assistant een update. Dat kan tot twee dagen duren; ververs de repository in de Marketplace om meteen te
kijken. Na het bijwerken vraagt Home Assistant om een herstart. Meestal is die niet nodig en is het genoeg om het dashboard opnieuw te
openen (sluit de app op je telefoon helemaal af). Is een herstart wel nodig, dan staat dat bij de versie.

Terug naar een eerdere versie: download hem opnieuw in de Marketplace en kies het versienummer.

**Testversies.** Nieuwe versies komen eerst uit als testversie (*pre-release*). Wil je die ook, kies dan in het menu van de repository om
pre-releases mee te nemen.

### Een versie uitbrengen (voor de eigenaar van de repo)

1. Merge een PR met een nieuw versienummer. GitHub test en bouwt (`.github/workflows/build.yml`) en zet de versie als *pre-release* bij
   Releases. De allereerste is meteen een gewone versie.
2. Goed bevonden? Open die versie bij Releases, kies *Edit* en zet *Set as a pre-release* uit. Iedereen krijgt dan precies dezelfde bestanden.

Zelf een installeerbaar bestand maken: `npm run build` en daarna `scripts/package.sh`.

## Back-up van je indeling

Instellingen › Back-up toont al je weergaven als tekst, met wie wat ziet. Bewaar die tekst, of plak hem daar terug om alles te herstellen.

## Je eigen huis in de testmodus

Zet een bestand `local/mockHome.js` neer met dezelfde exports als `src/dev/demoHome.js`. De map `local/` staat in `.gitignore`
en komt dus niet op GitHub. Met `?demo` achter het adres zie je weer het verzonnen huis.

## Herkomst

Gebaseerd op [mijn-ha-dashboard](https://github.com/1Sjoerd/mijn-ha-dashboard) van Sjoerd (commit `d136f39`),
gebruikt met zijn toestemming. Iconen: [Phosphor Icons](https://phosphoricons.com) (MIT).
