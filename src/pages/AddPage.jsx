import { useState } from "react";
import { CheckCircle, Rows, Stack } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import SearchField from "../components/SearchField/SearchField.jsx";
import Segmented from "../components/controls/Segmented/Segmented.jsx";
import F1Block from "../components/F1/F1Block.jsx";
import { DocumentsView } from "../components/F1/Documents.jsx";
import { InvestigationsView } from "../components/F1/Investigations.jsx";
import { RaceControlView } from "../components/F1/RaceControl.jsx";
import { Tiles } from "../components/Group/Group.jsx";
import { TileText } from "../components/Tile/Tile.jsx";
import { hasLook, looksOf, withLook } from "../components/Tile/looks.js";
import { blockName } from "../f1/blocks.js";
import * as sample from "../f1/examples.js";
import { hasF1 } from "../f1/contract.js";
import { useHass } from "../hass/HassContext.jsx";
import { useGoBack, useNavigate } from "../hass/navigation.js";
import { entityName } from "../hass/selectors.js";
import { addBundle, addF1, addHeading, addTile, removeTile, tabsFrom, updateTile } from "../settings/layout.js";
import { useSettings } from "../settings/store.js";
import { EntityRooms, matches } from "./PickPage.jsx";
import { DangerButton, SettingsScreen, settingsPath } from "./parts.jsx";

const useGroup = (tabId, groupId) => tabsFrom(useSettings().values).find((t) => t.id === tabId)?.groups.find((g) => g.id === groupId);

// What is not one device. add(hass, tabId, groupId): puts it in the group; an id in return means there is still something to fill in or choose.
// Live blocks have invented examples (there is no session most of the time) and start with "during a session".
const f1 = (options, example) => ({ name: blockName(options), section: "Formule 1", words: "f1 formule race", example: example ?? <F1Block block={{ id: "example", ...options }} />, add: (...to) => void addF1(...to, options) });
const LAYOUT = [
  { name: "Titel", section: "Indeling", words: "kop tekst", example: <h2>Titel</h2>, add: (...to) => addHeading(...to) },
  { name: "Ondertitel", section: "Indeling", words: "kop tekst", example: <h3>Ondertitel</h3>, add: (...to) => addHeading(...to, true) },
  {
    name: "Gegroepeerde kaart", section: "Indeling", words: "bundel samen meerdere apparaten",
    example: <div className="tile is-bare"><span className="tile-in"><TileText icon={Rows} name="Alle rolluiken" status="Drie in één kaart" /></span><Stack size={26} style={{ marginRight: 14, flex: "none" }} /></div>,
    add: (...to) => addBundle(...to),
  },
];
const F1 = [
  f1({ f1: "race_control", when: "live" }, <RaceControlView block={{ f1: "race_control" }} items={sample.messages} track="YELLOW" session={{ phase: "live", name: "Race" }} />),
  f1({ f1: "investigations", when: "live" }, <InvestigationsView block={{ f1: "investigations" }} data={sample.investigations} drivers={sample.drivers} />),
  f1({ f1: "documents" }, <DocumentsView block={{ f1: "documents" }} data={sample.documents} />),
  f1({ f1: "delay", when: "live" }),
  f1({ f1: "next_race" }),
  // One card for drivers, teams or both: after adding it you choose on its own page.
  { ...f1({ f1: "standings", both: true }), words: "f1 formule race coureurs teams constructeurs", add: (...to) => addF1(...to, { f1: "standings", both: true }) },
];

function Blocks({ blocks, onPick }) {
  const sections = [...new Set(blocks.map((b) => b.section))];
  return sections.map((section) => (
    <Section key={section} title={section}>
      <div className="block-choices">
        {blocks.filter((b) => b.section === section).map((b) => (
          <div key={b.name} className="block-choice">
            <div className="block-example" inert="" aria-hidden><div>{b.example}</div></div>
            <span className="block-name" aria-hidden>{b.name}</span>
            <button type="button" aria-label={`${b.name} toevoegen`} onClick={() => onPick(b)} />
          </div>
        ))}
      </div>
    </Section>
  ));
}

// Gear › tab › group › "Toevoegen": devices per room, or blocks with an example. Searching goes through both.
export default function AddPage({ tabId, groupId }) {
  const { hass } = useHass();
  const navigate = useNavigate();
  const back = useGoBack(settingsPath(tabId, groupId));
  const group = useGroup(tabId, groupId);
  const [query, setQuery] = useState("");
  const [part, setPart] = useState("devices");
  const searching = query.trim() !== "";
  const blocks = [...LAYOUT, ...(hasF1(hass) ? F1 : [])].filter((b) => matches(query, `${b.name} ${b.section} ${b.words}`));
  const pick = (block) => {
    const id = block.add(hass, tabId, groupId);
    if (id) navigate(settingsPath(tabId, groupId, id), { replace: true }); // its own page, to fill in or choose
    else back();
  };
  return (
    <SettingsScreen title="Toevoegen" subtitle={group?.name} backTo={settingsPath(tabId, groupId)} exists={Boolean(group)}>
      {group && (
        <>
          <SearchField value={query} onChange={setQuery} placeholder="Zoek een apparaat of blok" />
          {!searching && <Segmented label="Wat wil je toevoegen?" value={part} options={[{ value: "devices", label: "Apparaten" }, { value: "blocks", label: "Blokken" }]} onChange={setPart} />}
          {(searching || part === "blocks") && <Blocks blocks={blocks} onPick={pick} />}
          {(searching || part === "devices") && (
            <EntityRooms query={query} choose selected={group.tiles.map((x) => x.entity)} onPick={(e) => navigate(settingsPath(tabId, groupId, "new", e.entity_id))} />
          )}
        </>
      )}
    </SettingsScreen>
  );
}

// Next step for a device: how should it look? Real examples with its current state. Back in the list you can add the next one.
export function PickLook({ tabId, groupId, entityId }) {
  const { hass } = useHass();
  const back = useGoBack(settingsPath(tabId, groupId, "new"));
  const group = useGroup(tabId, groupId);
  const e = hass.states[entityId];
  const present = group?.tiles.find((x) => x.entity === entityId);
  const choose = ({ options }) => {
    back();
    if (present) updateTile(hass, tabId, groupId, present.id, (x) => withLook(x, options));
    else addTile(hass, tabId, groupId, entityId, options);
  };
  return (
    <SettingsScreen title={e && entityName(e)} subtitle="Hoe moet het eruitzien?" backTo={settingsPath(tabId, groupId, "new")} exists={Boolean(group && e)}>
      {group && e && (
        <>
          <Section>
            <p className="section-note look-note">{present ? "Staat al in deze groep. Tik op een andere vorm om te wisselen; naam en andere opties blijven." : "Tik op een vorm om hem toe te voegen. Later aanpassen kan altijd."}</p>
            <div className="looks">
              {looksOf(e).map((look) => {
                const current = present && hasLook(present, look);
                return (
                  <div key={look.label}>
                    <span className="look-label" aria-hidden>{look.label}{current && <CheckCircle size={18} weight="fill" color="var(--blue)" />}</span>
                    <div className="look">
                      <div inert="" aria-hidden><Tiles tiles={[{ ...withLook(present ?? { entity: entityId }, look.options), id: look.label }]} /></div>
                      <button type="button" aria-label={look.label} aria-pressed={present ? Boolean(current) : undefined} onClick={() => choose(look)} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>
          {present && <Section note="Het apparaat zelf blijft gewoon in Home Assistant bestaan."><DangerButton label="Uit deze groep halen" onClick={() => { back(); removeTile(hass, tabId, groupId, present.id); }} /></Section>}
        </>
      )}
    </SettingsScreen>
  );
}
