# Ontwikkelen

Rura Dash bestaat uit twee delen:

- **Het dashboard** (`src/`): een React-app, gebouwd met Vite. Home Assistant laadt hem als eigen pagina (`panel_custom`).
- **De integratie** (`custom_components/rura_dash/`): zet die pagina in de zijbalk en haalt pdf's van de FIA op.

Hoe de onderdelen werken, staat in [Ontwerp en werking](ontwerp.md).

## Opdrachten

| Opdracht | Wat het doet |
|---|---|
| `npm install` | Installeert de afhankelijkheden |
| `npm run dev` | Start de testmodus met het demohuis |
| `npm test` | Draait alle tests |
| `npm run build` | Bouwt het dashboard in `dist/` |
| `scripts/package.sh` | Maakt `rura_dash.zip` uit `dist/` en de integratie |

## Mappen

| Map | Inhoud |
|---|---|
| `src/components` | Onderdelen op het scherm: tegels, tabbalk, detailblad, F1 |
| `src/pages` | Het dashboard zelf en de instelschermen |
| `src/settings` | De indeling: opslaan, wijzigen, weergaven en back-up |
| `src/hass` | Alles wat met Home Assistant praat of entiteiten uitleest |
| `src/f1` | Gegevens van F1 Sensor |
| `src/pdf` | Pdf's tekenen |
| `src/icons` | Eigen iconen |
| `src/dev` | De testmodus en het demohuis |
| `tests` | Tests met Vitest |

## Testmodus

De testmodus bootst Home Assistant na. Wat je instelt, blijft in je browser. Achter het adres kun je opties zetten, bijvoorbeeld `?demo&fast`.

| Optie | Wat het nabootst |
|---|---|
| `demo` | Altijd het demohuis, ook als je een eigen huis hebt ingesteld |
| `fast` | Apparaten reageren meteen in plaats van vertraagd |
| `guest` | Een account zonder beheerrechten |
| `tablet` | Het account van een wandtablet, zonder beheerrechten |
| `alarm` | Een actieve lekkagemelding |
| `error` | Home Assistant weigert elke opdracht |
| `old` | Home Assistant zonder opslag voor de indeling |
| `noload` | Het laden van de indeling mislukt |
| `nomap` | Home Assistant zonder kaartdienst |
| `f1=<stand>` | F1 Sensor in een bepaalde stand: `opener`, `pre`, `live`, `stale`, `blocked`, `unavailable`, `missing`, `changed` of `nopdf` |

### Je eigen huis gebruiken

Maak `local/mockHome.js` met dezelfde exports als `src/dev/demoHome.js`. De map `local/` staat in `.gitignore` en komt dus niet op GitHub.

## Bouwen

`npm run build` maakt deze bestanden:

| Bestand | Inhoud |
|---|---|
| `rura-dash.js` | De lader. Dit bestand registreert de integratie. |
| `rura-dash-version.txt` | Het versienummer van het dashboard |
| `rura-dash-app-<versie>-<code>.js` | Het dashboard |
| `rura-dash-pdf-<code>.js` | pdf.js, wordt pas geladen als je een pdf opent |

Browsers bewaren bestanden van Home Assistant tot 31 dagen. Daarom vraagt de lader bij elk openen het versiebestand op, en laadt hij het dashboard dat daarbij hoort. Een update van alleen het dashboard is zo zichtbaar zonder herstart. Gebruik een bestandsnaam nooit opnieuw voor andere inhoud.

## Een versie uitbrengen

1. Verhoog het nummer met `npm version <nummer> --no-git-tag-version`. Iets nieuws verhoogt het middelste nummer, een reparatie het laatste.
2. Beschrijf de wijziging bovenaan `CHANGELOG.md`, met het nummer van de PR. Dit stuk wordt ook de tekst van de release.
3. Zet er **Herstart nodig** bij als er Python in `custom_components/` is gewijzigd.
4. Merge de PR naar `main`. GitHub test en bouwt het project en publiceert de versie als pre-release (`.github/workflows/build.yml`).
5. Test de versie. Is alles goed, open hem dan bij Releases, kies **Edit** en zet **Set as a pre-release** uit. Daarna krijgt iedereen hem.

Bestaat het versienummer al, dan publiceert GitHub niets. De versie in `manifest.json` is in de repo altijd `0.0.0`; `scripts/package.sh` vult het nummer uit `package.json` in.

## De integratie controleren

Home Assistant heeft een eigen controle voor integraties, hassfest. Installeer uit de broncode van Home Assistant het pakket `packages/hassfest` en voer daar dit uit:

```bash
python -m script.hassfest --action validate --integration-path <pad naar custom_components/rura_dash>
```
