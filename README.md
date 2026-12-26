# Rura Dash

[![Laatste versie](https://img.shields.io/github/v/release/Waylikemark/rura-dash?label=versie)](https://github.com/Waylikemark/rura-dash/releases)

Een dashboard voor Home Assistant in iOS-stijl, voor telefoon, tablet en computer. Je stelt alles in op het scherm zelf, zonder YAML.

![Rura Dash op een tablet](docs/images/tablet.jpg)

<p>
  <img src="docs/images/telefoon-thuis.jpg" width="24%" alt="Startscherm op een telefoon">
  <img src="docs/images/telefoon-donker.jpg" width="24%" alt="Woonkamer in donkere modus">
  <img src="docs/images/telefoon-detail.jpg" width="24%" alt="Lamp dimmen in het detailblad">
  <img src="docs/images/telefoon-instellingen.jpg" width="24%" alt="Instellingen">
</p>

De schermafbeeldingen komen uit het meegeleverde demohuis.

## Functies

- **Tabbladen, groepen en tegels.** Maak bijvoorbeeld een tabblad per kamer en sleep alles in de gewenste volgorde.
- **Bediening per apparaat**: lampen, schakelaars, rolluiken en andere zonwering, thermostaten, mediaspelers, Apple TV, stofzuigers, keuzelijsten, scènes en scripts. Van alle andere entiteiten zie je de waarde.
- **Detailblad.** Houd een tegel ingedrukt voor alle bediening, de geschiedenis, de activiteit en de details van een apparaat. Bij een persoon zie je een kaart met de locatie.
- **Grafieken** in tegels en in het detailblad.
- **Meerdere weergaven**, bijvoorbeeld een voor je telefoon en een voor een wandtablet. Je kiest per account welke weergave opent.
- **Lichte en donkere modus**, met een achtergrondkleur per tabblad.
- **Formule 1**: volgende race, WK-stand, FIA-documenten en race control. Hiervoor is de integratie [F1 Sensor](https://github.com/Nicxe/f1_sensor) 6.1 of nieuwer nodig.

## Vereisten

- Home Assistant 2026.11 of nieuwer
- Een beheerdersaccount om het dashboard te installeren en in te stellen

De teksten in het dashboard zijn alleen in het Nederlands beschikbaar.

## Installatie

Rura Dash installeer je via de Marketplace van Home Assistant (voorheen HACS).

1. Voeg deze repository toe aan de Marketplace. Gebruik de knop hieronder, of kies in de Marketplace **Via link toevoegen**, vul `https://github.com/Waylikemark/rura-dash` in en kies als type **Integratie**. Home Assistant kan vragen om eerst je GitHub-account te koppelen.

   [![Open je Home Assistant en voeg deze repository toe](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=Waylikemark&repository=rura-dash&category=integration)

2. Open **Rura Dash** in de Marketplace, kies **Installeren** en herstart Home Assistant.
3. Ga naar **Instellingen › Apparaten en diensten**, kies **Integratie toevoegen** en zoek **Rura Dash**.

Rura Dash staat nu in de zijbalk. Je bestaande dashboards veranderen niet.

## Aan de slag

Een nieuwe installatie begint leeg.

1. Open Rura Dash en tik rechtsboven op het tandwiel.
2. Kies een tabblad, of maak er een met **Tabblad toevoegen**.
3. Kies **Groep toevoegen** en open de groep.
4. Kies **Toevoegen** en selecteer een apparaat of een blok.

Tik daarna op een tegel in de lijst om de naam, het icoon, het formaat, de bediening en de tikacties aan te passen. Wijzigingen worden meteen opgeslagen in Home Assistant en gelden op al je apparaten.

### Openen als startpagina

Ga naar **Instellingen › Weergaven** en kies **Open Home Assistant met dit dashboard**. Zie je die knop niet, dan is dit al ingesteld.

### Een andere weergave per account

1. Maak bij **Instellingen › Weergaven** een extra weergave. Die begint als kopie van de weergave die je op dat moment ziet.
2. Kies bij **Wie ziet wat** per account een weergave. Je kunt ook een gewoon dashboard van Home Assistant kiezen.

Dit werkt alleen als Home Assistant met Rura Dash opent, zie hierboven.

### Back-up van je indeling

Bij **Instellingen › Back-up** kopieer je al je weergaven als tekst. Plak die tekst op dezelfde plek om alles te herstellen. Je indeling zit ook in de gewone back-up van Home Assistant.

## Bijwerken

Home Assistant meldt vanzelf dat er een nieuwe versie is. Dat kan tot twee dagen duren. Kies **Informatie vernieuwen** in het menu van Rura Dash in de Marketplace om meteen te controleren.

Home Assistant vraagt na elke update om een herstart. Die is alleen nodig als dat bij de versie in de [changelog](CHANGELOG.md) staat. In andere gevallen sluit je het dashboard of de app en open je die opnieuw.

- **Vorige versie terugzetten:** kies **Installeer een andere versie** in hetzelfde menu.
- **Testversies ontvangen:** kies **Pre-releases opnemen** in hetzelfde menu.

Welke versie je gebruikt, staat onderaan bij **Instellingen**.

## Problemen oplossen

| Probleem | Oplossing |
|---|---|
| Home Assistant opent met een ander dashboard | Zet in je profiel van Home Assistant **Dashboard** op **Automatisch**. Die keuze gaat voor op de instelling in Rura Dash. Doe dit per account. |
| Na een update zie je nog de oude versie | Sluit de app helemaal af en open hem opnieuw. |
| Je kunt niets aanpassen | Alleen beheerders kunnen het dashboard aanpassen. |
| Een tegel toont "Niet gevonden" | De entiteit is verwijderd of hernoemd. Verwijder de tegel en voeg de entiteit opnieuw toe. |
| Er staan geen F1-blokken bij **Toevoegen** | Installeer F1 Sensor 6.1 of nieuwer. |

Kom je er niet uit? [Maak een issue aan](https://github.com/Waylikemark/rura-dash/issues) en vermeld je versie van Rura Dash en van Home Assistant.

## Verwijderen

1. Verwijder Rura Dash bij **Instellingen › Apparaten en diensten**.
2. Kies in de Marketplace **Verwijderen** in het menu van Rura Dash.

Je indeling blijft in Home Assistant bewaard. Installeer je Rura Dash later opnieuw, dan staat alles er weer.

## Ontwikkelen

```bash
npm install
npm run dev
```

Je ziet dan het demohuis, zonder dat je Home Assistant nodig hebt. Lees verder in:

- [Ontwikkelen](docs/ontwikkelen.md): testmodus, bouwen en een versie uitbrengen
- [Ontwerp en werking](docs/ontwerp.md): hoe de onderdelen werken en welke keuzes daarachter zitten

## Met dank aan

- [mijn-ha-dashboard](https://github.com/1Sjoerd/mijn-ha-dashboard) van Sjoerd: de basis van dit project, gebruikt met zijn toestemming
- [Phosphor Icons](https://phosphoricons.com) (MIT)
- [PDF.js](https://mozilla.github.io/pdf.js/) (Apache 2.0)
