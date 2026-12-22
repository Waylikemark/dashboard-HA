import { useEffect, useState } from "react";
import { CaretRight, Timer } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import Glass from "../components/Glass/Glass.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import F1Block from "../components/F1/F1Block.jsx";
import Segmented from "../components/controls/Segmented/Segmented.jsx";
import Stepper from "../components/controls/Stepper/Stepper.jsx";
import Switch from "../components/controls/Switch/Switch.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useGoBack } from "../hass/navigation.js";
import { BLOCKS, TOP, blockName } from "../f1/blocks.js";
import { CHECKED_VERSION, DOMAIN, MINIMUM_VERSION, compareVersions } from "../f1/contract.js";
import { addF1, tabsFrom, updateTile, withOption } from "../settings/layout.js";
import { useSettings } from "../settings/store.js";
import { MorePanel } from "./SettingsTilePage.jsx";
import { RowIcon, SettingsScreen, settingsPath } from "./parts.jsx";

// Gear › tab › group › "F1 toevoegen": which block?
export function PickF1({ tabId, groupId }) {
  const { hass } = useHass();
  const back = useGoBack(settingsPath(tabId, groupId));
  const group = tabsFrom(useSettings().values).find((t) => t.id === tabId)?.groups.find((g) => g.id === groupId);
  return (
    <SettingsScreen title="F1 toevoegen" subtitle={group?.name} backTo={settingsPath(tabId, groupId)} exists={Boolean(group)}>
      <Section note="De gegevens komen van de integratie F1 Sensor in je Home Assistant.">
        <Glass className="list-group">
          {Object.entries(BLOCKS).map(([f1, { label, icon, about }]) => (
            <button key={f1} type="button" className="list-row" onClick={() => { back(); addF1(hass, tabId, groupId, { f1 }); }}>
              <RowIcon icon={icon} tone="red" />
              <span className="list-row-label">{label}<small className="settings-sub">{about}</small></span>
              <CaretRight size={14} weight="bold" className="list-row-chevron" />
            </button>
          ))}
        </Glass>
      </Section>
    </SettingsScreen>
  );
}

// Which version of F1 Sensor runs here, and is that one we have looked at?
function useVersionText(hass) {
  const [version, setVersion] = useState(undefined);
  useEffect(() => {
    let current = true;
    hass.callWS({ type: "manifest/get", integration: DOMAIN }).then((m) => current && setVersion(m?.version ?? null), () => current && setVersion(null));
    return () => void (current = false);
  }, []);
  if (version === undefined) return "";
  if (!version) return "Welke versie van F1 Sensor hier draait, is niet bekend.";
  const text = `F1 Sensor ${version}.`;
  if (compareVersions(version, MINIMUM_VERSION) < 0) return `${text} Dit blok heeft minstens ${MINIMUM_VERSION} nodig.`;
  if (compareVersions(version, CHECKED_VERSION) > 0) return `${text} Dit dashboard is nagekeken met ${CHECKED_VERSION}, dus met een oudere versie.`;
  return `${text} Dit dashboard is nagekeken met ${CHECKED_VERSION}.`;
}

// Gear › tab › group › a block with F1 data.
export default function SettingsF1Page({ block, ids }) {
  const { hass } = useHass();
  const tabs = tabsFrom(useSettings().values);
  const version = useVersionText(hass);
  const set = (key, value) => updateTile(hass, ids.tabId, ids.groupId, ids.tileId, (x) => withOption(x, key, value));
  return (
    <SettingsScreen title={blockName(block)} subtitle="F1" backTo={settingsPath(ids.tabId, ids.groupId)}>
      <Section note={version}><F1Block block={block} /></Section>
      {block.f1 === "next_race" && (
        <Section title="Sessies">
          <ListGroup rows={[{ icon: Timer, tone: "blue", label: "Vrije trainingen tonen", value: <Switch checked={!block.noPractice} label="Vrije trainingen tonen" onChange={(on) => set("noPractice", !on)} /> }]} />
        </Section>
      )}
      {block.f1 === "standings" && (
        <>
          <Section title="Stand van">
            <Segmented label="Stand van" value={block.teams ? "teams" : "drivers"} options={[{ value: "drivers", label: "Coureurs" }, { value: "teams", label: "Teams" }]} onChange={(v) => set("teams", v === "teams")} />
          </Section>
          <Section title="Ingeklapt" note="De rest zie je met de knop onderaan het blok.">
            <Stepper value={block.top ?? TOP} min={1} max={10} step={1} format={(v) => `Top ${v}`} onChange={(v) => set("top", v === TOP ? undefined : v)} />
          </Section>
        </>
      )}
      <MorePanel hass={hass} tile={block} tabs={tabs} ids={ids} set={set} />
    </SettingsScreen>
  );
}
