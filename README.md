# Dashboard voor Home Assistant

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

Nodig: Home Assistant 2025.12 of nieuwer. De kaart bij personen heeft een nieuwere versie nodig (werkt in elk geval vanaf 2026.9); zonder kaart
werkt de rest gewoon. De teksten op het scherm zijn Nederlands.

## Bekijken zonder Home Assistant

```bash
npm install
npm run dev
```

Je ziet dan een verzonnen huis. Wat je instelt, blijft in je browser.

## Installeren

Het dashboard komt naast je bestaande dashboards te staan.

1. **Bestanden in Home Assistant** (met File editor, Studio Code Server of Samba):
   - `ha/update.py` naar `/config/calm-dashboard/update.py`
   - `ha/calm_dashboard.yaml` naar `/config/packages/calm_dashboard.yaml`
   - `ha/pdf.py` naar `/config/calm-dashboard/pdf.py` (alleen nodig voor de FIA-documenten van F1)
   - een lege map `/config/www`, als die er nog niet is
2. **Webhookcode.** Verzin een lange, willekeurige code (bijvoorbeeld met `openssl rand -hex 32`) en zet in `/config/secrets.yaml`:

   ```yaml
   calm_dashboard_webhook: DE_CODE
   ```

3. **In `configuration.yaml`**, onder het blok `homeassistant:` (maak het als het er niet is):

   ```yaml
   homeassistant:
     packages: !include_dir_named packages
   ```

4. Controleer de configuratie en herstart Home Assistant. Na het opstarten haalt hij het dashboard op en staat
   **Dashboard** in de zijbalk.
5. Open het dashboard en voeg via het tandwiel rechtsboven je tabbladen en tegels toe. Dat kan alleen als beheerder.

## FIA-documenten

Een iPhone toont van een pdf op een andere site alleen de eerste pagina. Daarom haalt Home Assistant de pdf op bij de FIA en tekent het
dashboard de pagina's zelf. Had je het dashboard al vóór versie 1.13.1, dan doe je dit één keer:

1. Kopieer deze drie bestanden opnieuw naar Home Assistant: `ha/update.py` en `ha/pdf.py` naar `/config/calm-dashboard/`, en
   `ha/calm_dashboard.yaml` naar `/config/packages/`.
2. Start Home Assistant opnieuw. Bij het opstarten haalt het ook het extra bestand op waarmee het dashboard pdf's kan tekenen.

`pdf.py` haalt alleen pdf's van fia.com op.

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

Home Assistant haalt de nieuwste versie op bij het opstarten, en als je het script **Dashboard bijwerken** start.
Gaat er iets mis, dan krijg je een melding met de reden en blijft de oude versie werken.

### Meteen bijwerken na een push (voor je eigen repo of fork)

Elke push naar `main` wordt door GitHub getest en gebouwd (`.github/workflows/build.yml`). Het resultaat staat in de tak `ha`.
Daarna kan GitHub je Home Assistant een seintje geven. Je Home Assistant moet daarvoor van buitenaf bereikbaar zijn.

1. Gebruik je een fork? Zet dan je eigen repo bij `REPO` in `ha/update.py`.
2. Ga op GitHub naar Settings › Webhooks › Add webhook en vul in:
   - **Payload URL:** `https://JOUW-HA-ADRES/api/webhook/DE_CODE`
   - **Content type:** `application/json` (anders reageert Home Assistant niet)
   - **Secret:** leeg laten
   - **Which events:** *Let me select individual events* › alleen **Workflow runs** (zet *Pushes* uit)

Werkt het? Start op GitHub de bouw opnieuw (Actions › Test and build › Run workflow) en kijk in HA of de automatisering
"Dashboard automatisch bijwerken" net is uitgevoerd. Bij de webhook op GitHub staat onder *Recent Deliveries* welk antwoord
er terugkwam. Alleen een 200 bewijst niets: HA antwoordt ook zo op een webhook die hij niet kent.

**Achter Cloudflare** kan Bot Fight Mode het seintje tegenhouden (403 bij *Recent Deliveries*). Een *custom rule* helpt daar niet
tegen, *IP access rules* wel. Laat deze drie toe (*Allow*), alleen voor je eigen domein: `AS36459`, `9.234.106.0/24` en
`9.234.98.0/24`. Ze staan onder Security › Security rules › Create rule › IP access rules. Die keuze verschijnt pas als je al zo'n
regel hebt; maak de eerste anders via de [API](https://developers.cloudflare.com/api/resources/firewall/subresources/access_rules/methods/create/).
Deze adressen slaan daarna ook je andere Cloudflare-regels over. GitHub kan ze wijzigen: de actuele lijst staat bij `hooks` op
<https://api.github.com/meta>.

Zet de webhookcode en het adres van je Home Assistant nooit in de repo zelf.

Terug naar een eerdere versie: draai de wijziging terug in git (`git revert`) en push.

Met de hand kan ook: `npm run build`, kopieer `dist/` naar `/config/www/` en zet `calm-dashboard-version.txt` er als laatste neer.

## Back-up van je indeling

Instellingen › Back-up toont al je weergaven als tekst, met wie wat ziet. Bewaar die tekst, of plak hem daar terug om alles te herstellen.

## Je eigen huis in de testmodus

Zet een bestand `local/mockHome.js` neer met dezelfde exports als `src/dev/demoHome.js`. De map `local/` staat in `.gitignore`
en komt dus niet op GitHub. Met `?demo` achter het adres zie je weer het verzonnen huis.

## Herkomst

Gebaseerd op [mijn-ha-dashboard](https://github.com/1Sjoerd/mijn-ha-dashboard) van Sjoerd (commit `d136f39`),
gebruikt met zijn toestemming. Iconen: [Phosphor Icons](https://phosphoricons.com) (MIT).
