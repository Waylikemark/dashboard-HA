import { useEffect, useState } from "react";
import { Flag, Path, Timer } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import F1Block from "../components/F1/F1Block.jsx";
import Segmented from "../components/controls/Segmented/Segmented.jsx";
import Stepper from "../components/controls/Stepper/Stepper.jsx";
import Switch from "../components/controls/Switch/Switch.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { TOP, blockName } from "../f1/blocks.js";
import { CHECKED_VERSION, DOMAIN, MINIMUM_VERSION, compareVersions } from "../f1/contract.js";
import { WHEN } from "../f1/session.js";
import { KINDS, kindOf } from "../f1/standings.js";
import { tabsFrom, updateTile, withOption } from "../settings/layout.js";
import { useSettings } from "../settings/store.js";
import { MorePanel } from "./SettingsTilePage.jsx";
import { SettingsScreen, settingsPath } from "./parts.jsx";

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
            <Segmented
              label="Stand van" value={block.both ? "both" : kindOf(block)} options={[...KINDS, { value: "both", label: "Beide" }]}
              onChange={(v) => { set("both", v === "both"); if (v !== "both") set("teams", v === "teams"); }}
            />
          </Section>
          {block.both && (
            <Section title="Begint met" note="Wisselen doe je met de schakelaar in de kaart. Open je het dashboard opnieuw, dan zie je weer deze stand.">
              <Segmented label="Begint met" value={kindOf(block)} options={KINDS} onChange={(v) => set("teams", v === "teams")} />
            </Section>
          )}
          <Section title="Ingeklapt" note="De rest zie je met de knop onderaan het blok.">
            <Stepper value={block.top ?? TOP} min={1} max={10} step={1} format={(v) => `Top ${v}`} onChange={(v) => set("top", v === TOP ? undefined : v)} />
          </Section>
        </>
      )}
      {block.f1 === "race_control" && (
        <>
          <Section title="Ook tonen" note="Hier komen er veel van. Uit: je ziet alleen de belangrijke berichten.">
            <ListGroup rows={[
              { icon: Flag, tone: "blue", label: "Blauwe vlaggen", value: <Switch checked={Boolean(block.blueFlags)} label="Blauwe vlaggen" onChange={(on) => set("blueFlags", on)} /> },
              { icon: Path, tone: "orange", label: "Track limits", value: <Switch checked={Boolean(block.trackLimits)} label="Track limits" onChange={(on) => set("trackLimits", on)} /> },
            ]} />
          </Section>
          <Section title="Ingeklapt" note="Meer zie je met de knop onderaan het blok.">
            <Stepper value={block.top ?? TOP} min={1} max={15} step={1} format={(v) => `${v} ${v === 1 ? "bericht" : "berichten"}`} onChange={(v) => set("top", v === TOP ? undefined : v)} />
          </Section>
        </>
      )}
      {block.f1 === "documents" && (
        <Section title="Ingeklapt" note="Meer zie je met de knop onderaan het blok. Documenten lopen niet mee met de tv-vertraging: een straf kan hier dus eerder staan dan op tv.">
          <Stepper value={block.top ?? TOP} min={1} max={15} step={1} format={(v) => `${v} ${v === 1 ? "document" : "documenten"}`} onChange={(v) => set("top", v === TOP ? undefined : v)} />
        </Section>
      )}
      <Section title="Wanneer tonen" note="Tijdens een sessie: van ongeveer een uur voor de start tot een kwartier na afloop. Zo wisselt je tabblad vanzelf. De volgorde bepaal je zelf in de groep.">
        <Segmented label="Wanneer tonen" value={block.when ?? "always"} options={WHEN} onChange={(v) => set("when", v === "always" ? undefined : v)} />
      </Section>
      <MorePanel hass={hass} tile={block} tabs={tabs} ids={ids} set={set} />
    </SettingsScreen>
  );
}
