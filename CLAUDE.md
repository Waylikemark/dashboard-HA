# Rura Dash

Dashboard voor Home Assistant (HA) in iOS-stijl: een React-app als `panel_custom`, met een kleine integratie eromheen. Gebaseerd op de code van [Sjoerd](https://github.com/1Sjoerd/mijn-ha-dashboard).

Dit bestand bevat de regels voor het werk aan dit project. De uitleg staat in:

- `docs/ontwerp.md`: werking en keuzes per onderdeel. **Lees het betreffende stuk voordat je een onderdeel wijzigt.** Draai een keuze die daar staat niet terug zonder overleg.
- `docs/ontwikkelen.md`: opdrachten, testmodus, bouwen en uitbrengen.

## Privacy

**Deze repo is openbaar.** Zet er nooit echte entiteiten, namen van bewoners, adressen, tokens, webhookcodes of e-mailadressen in. Wat privé maar wel nodig is, hoort in `local/` of `CLAUDE.local.md` (beide in `.gitignore`). Tests en schermafbeeldingen gebruiken alleen het demohuis.

## Taal

- Antwoord altijd in het Nederlands.
- Nederlands: documentatie, changelog en alles wat de gebruiker ziet of hoort (teksten op het scherm, aria-labels, meldingen in HA).
- Engels: alle code, dus ook bestandsnamen, commentaar, CSS-klassen, opgeslagen velden, routes, tests en logregels.
- Schrijf documentatie kort en feitelijk: wat het doet en wat je moet doen.

## Eisen

- Moderne iOS-uitstraling.
- Overzichtelijk: weinig tegelijk op het scherm, met een duidelijke hiërarchie.
- Alles is in te stellen op het scherm, zonder YAML of opnieuw bouwen.
- Alleen stabiele, publieke interfaces van HA. Kan het niet anders, dan stil terugvallen en nooit crashen.
- Werkt in de HA-app (iOS en Android) en in een desktopbrowser.
- Een nieuwe installatie begint leeg. Een indeling van een echt huis hoort niet in de code.
- **Alleen feiten:** toon nooit een stand die HA niet heeft gemeld. De sensor is leidend: niets aanvullen, afleiden of onthouden. Zie "Uitgangspunten" in `docs/ontwerp.md`.
- **De opslagnamen `calm_dashboard`, `calm-dashboard-settings` en `calm-dashboard-map` nooit wijzigen**, anders is ieders indeling weg.

## Werkwijze

- Code gaat via een branch en een PR. De eigenaar merget zelf.
- Uitzondering: een wijziging in alleen `CLAUDE.md` mag Claude zelf op `main` zetten, met `[skip ci]` in de commit.
- Elke PR met code verhoogt de versie, krijgt een stuk bovenaan `CHANGELOG.md` en werkt de README en `docs/` bij als die niet meer kloppen. Stappen: "Een versie uitbrengen" in `docs/ontwikkelen.md`. `tests/version.test.js` controleert de nummers.
- Een PR met alleen documentatie verhoogt de versie niet.
- Een nieuwe versie is eerst een pre-release. **Vrijgeven doet de eigenaar**, of Claude alleen als hij daarom vraagt.
- Zeg eerlijk wat wel en niet is getest. Noem iets pas opgelost als dat is aangetoond met `npm test`, `npm run dev` of een echte HA.

## Nog te doen

- [ ] Testen in Safari en Edge op een computer.
- [ ] Installeren en bijwerken via de Marketplace: installeren werkt (26-12-2026), bijwerken nog testen bij de volgende versie.
- [ ] F1-blokken testen met een echte sessie (vanaf 14 maart 2027).
- [ ] Later: knoppen voor vorige en volgende in het detailblad van een mediaspeler.
- [ ] Later, geen haast: meerdere voorwaarden per tegel (nu één, `showIf`).
