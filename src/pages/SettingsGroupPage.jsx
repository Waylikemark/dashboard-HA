import { ArrowLineUp, CaretRight, Plus, Stack, TextAa, TextH, WarningCircle } from "@phosphor-icons/react";
import Guard from "../components/Guard/Guard.jsx";
import Section from "../components/Section/Section.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import SortableList from "../components/SortableList/SortableList.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useGoBack, useNavigate } from "../hass/navigation.js";
import { entityIcon } from "../icons/index.js";
import { blockIcon, blockName } from "../f1/blocks.js";
import { tileName, inOrder, isF1, isHeading, mergeWithPrevious, tabsFrom, removeGroup, updateGroup } from "../settings/layout.js";
import { useSettings } from "../settings/store.js";
import { SizeFields, DangerButton, SettingsScreen, RowIcon, FieldRow, settingsPath } from "./parts.jsx";

const TileIcon = ({ tile: x }) => <RowIcon icon={x.members ? Stack : entityIcon(x.entity, x.e, x.icon, undefined, x.coverType)} tone={x.members ? "indigo" : x.e ? "blue" : "gray"} />;

// Gear › tab › a group: name and tiles.
export default function SettingsGroupPage({ tabId, groupId }) {
  const { hass } = useHass();
  const navigate = useNavigate();
  const back = useGoBack(settingsPath(tabId));
  const tab = tabsFrom(useSettings().values).find((t) => t.id === tabId);
  const group = tab?.groups.find((g) => g.id === groupId);
  const previous = tab?.groups[tab.groups.indexOf(group) - 1];
  const onlyTiles = group?.tiles.filter((x) => !isHeading(x) && !isF1(x)) ?? [];
  return (
    <SettingsScreen title={group?.name || "Groep"} subtitle={tab?.name} backTo={settingsPath(tabId)} exists={Boolean(group)}>
      {group && (
        <>
          <Section title="Tegels" note="Tik op een tegel of titel om hem aan te passen. Sleep aan het greepje voor de volgorde.">
            {group.tiles.length > 0 && (
              <SortableList
                items={group.tiles.map((x) => ({ ...x, e: x.members ?? hass.states[x.entity], label: tileName(hass, x) }))}
                onReorder={(ids) => updateGroup(hass, tabId, groupId, (g) => ({ ...g, tiles: inOrder(g.tiles, ids) }))}
                onSelect={(x) => navigate(settingsPath(tabId, groupId, x.id))}
                renderRow={(x) => isHeading(x) ? (
                  <>
                    <RowIcon icon={TextH} tone="purple" />
                    <span className={`list-row-label ${x.heading ? "is-heading" : "is-dim"}`}>
                      {x.heading || "Zonder tekst"}
                      <small className="settings-sub">{x.sub ? "Ondertitel" : "Titel"}</small>
                    </span>
                    <CaretRight size={14} weight="bold" className="list-row-chevron" />
                  </>
                ) : isF1(x) ? (
                  <>
                    <RowIcon icon={blockIcon(x)} tone="red" />
                    <span className="list-row-label">{blockName(x)}<small className="settings-sub">{["F1", { live: "tijdens een sessie", idle: "buiten een sessie" }[x.when], x.showIf && "onder voorwaarde"].filter(Boolean).join(" · ")}</small></span>
                    <CaretRight size={14} weight="bold" className="list-row-chevron" />
                  </>
                ) : (
                  <>
                    <Guard name={x.entity} watch={[x.e]} fallback={<RowIcon icon={WarningCircle} tone="gray" />}><TileIcon tile={x} /></Guard>
                    <span className={`list-row-label ${x.e ? "" : "is-dim"}`}>
                      {x.label}
                      {(x.members || !x.e || x.showIf) && <small className="settings-sub">{x.members ? `${x.members.length} apparaten in één kaart` : x.e ? "Alleen onder voorwaarde" : "Niet gevonden"}</small>}
                    </span>
                    <CaretRight size={14} weight="bold" className="list-row-chevron" />
                  </>
                )}
              />
            )}
            <ListGroup rows={[{ icon: Plus, tone: "green", label: "Toevoegen", onClick: () => navigate(settingsPath(tabId, groupId, "new")) }]} />
          </Section>
          {onlyTiles.length > 1 && (
            <Section title="Formaat van alle tegels" note="Hoger toont meer bediening. Per tegel aanpassen kan ook: tik hierboven op een tegel.">
              <SizeFields tiles={onlyTiles} onChange={(part) => updateGroup(hass, tabId, groupId, (g) => ({ ...g, tiles: g.tiles.map((x) => (isHeading(x) || isF1(x) ? x : { ...x, ...part })) }))} />
            </Section>
          )}
          <Section title="Naam" note="Laat leeg voor een groep zonder kopje.">
            <FieldRow icon={TextAa} label="Naam" value={group.name} placeholder="Geen kopje" onChange={(t) => updateGroup(hass, tabId, groupId, (g) => ({ ...g, name: t }))} />
          </Section>
          {previous && (
            <Section
              title="Samenvoegen"
              note={`Op een breed scherm staan groepen naast elkaar. Na samenvoegen staan deze tegels onder die van ${previous.name ? `"${previous.name}"` : "de groep erboven"}${group.name ? `, met "${group.name}" als titel. Losmaken kan via die titel.` : "."}`}
            >
              <ListGroup
                rows={[{
                  icon: ArrowLineUp, tone: "blue", label: "Samenvoegen met de groep erboven",
                  onClick: () => {
                    back();
                    mergeWithPrevious(hass, tabId, groupId);
                  },
                }]}
              />
            </Section>
          )}
          <Section note="De apparaten zelf blijven gewoon in Home Assistant bestaan.">
            <DangerButton
              label="Groep verwijderen"
              confirmLabel="Tik nogmaals om te verwijderen"
              onClick={() => {
                back();
                removeGroup(hass, tabId, groupId);
              }}
            />
          </Section>
        </>
      )}
    </SettingsScreen>
  );
}
