import { CalendarBlank, CloudSun, Plus } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import SortableList from "../components/SortableList/SortableList.jsx";
import Switch from "../components/controls/Switch/Switch.jsx";
import Select from "../components/controls/Select/Select.jsx";
import TextField from "../components/controls/TextField/TextField.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useNavigate } from "../hass/navigation.js";
import { entitiesIn, entityName } from "../hass/selectors.js";
import { entityIcon } from "../icons/index.js";
import { badgesOf, subtitleOf } from "../settings/header.js";
import { inOrder, setBadges, setSubtitle, tabsFrom } from "../settings/layout.js";
import { useSettings } from "../settings/store.js";
import { RowIcon, SettingsScreen, settingsPath } from "./parts.jsx";

// Gear › a tab › subtitle and badges: what is under the title of the tab.
export default function SettingsHeaderPage({ tabId }) {
  const { hass } = useHass();
  const navigate = useNavigate();
  const { values } = useSettings();
  const tabs = tabsFrom(values);
  const tab = tabs.find((t) => t.id === tabId);
  const index = tabs.indexOf(tab);
  const subtitle = tab ? subtitleOf(tab, index, values) : [];
  const badges = tab ? badgesOf(hass, tab, index, values) : [];
  const setSub = (items) => setSubtitle(hass, tabId, items);
  const setBad = (items) => setBadges(hass, tabId, items);
  const has = (type) => subtitle.some((x) => x.type === type);
  const toggle = (type, on) => setSub(on ? [...subtitle, { id: type, type }] : subtitle.filter((x) => x.type !== type));
  const rename = (list, set, id, name) => set(list.map((x) => (x.id === id ? { ...x, name: name || undefined } : x)));
  const nameField = (item, list, set) => (
    <span className="member-name">
      <TextField
        label={`Naam van ${entityName(hass.states[item.entity] ?? { entity_id: item.entity, attributes: {} })}`} value={item.name ?? ""}
        placeholder={hass.states[item.entity] ? entityName(hass.states[item.entity]) : item.entity}
        onChange={(t) => rename(list, set, item.id, t)}
      />
    </span>
  );
  return (
    <SettingsScreen title="Ondertitel en badges" subtitle={tab?.name} backTo={settingsPath(tabId)} exists={Boolean(tab)}>
      {tab && (
        <>
          <Section title="Ondertitel" note="Onderdelen op één regel onder de titel. Sleep aan het greepje voor de volgorde. Is een waarde niet bereikbaar, dan staat dat er.">
            {subtitle.length > 0 && (
              <SortableList
                items={subtitle.map((x) => ({ ...x, label: x.type }))}
                onReorder={(ids) => setSub(inOrder(subtitle, ids))}
                renderRow={(x) =>
                  x.type === "date" ? (
                    <>
                      <RowIcon icon={CalendarBlank} tone="red" />
                      <span className="list-row-label">Datum</span>
                    </>
                  ) : x.type === "weather" ? (
                    <>
                      <RowIcon icon={CloudSun} tone="blue" />
                      <span className="list-row-label">Weer</span>
                      <Select
                        label="Weer" value={x.entity ?? null}
                        onChange={(v) => setSub(subtitle.map((y) => (y.id === x.id ? { ...y, entity: v ?? undefined } : y)))}
                        options={[{ value: null, label: "Automatisch" }, ...entitiesIn(hass, "weather").map((e) => ({ value: e.entity_id, label: entityName(e) }))]}
                      />
                    </>
                  ) : (
                    <>
                      <RowIcon icon={entityIcon(x.entity, hass.states[x.entity])} tone="blue" />
                      {nameField(x, subtitle, setSub)}
                    </>
                  )
                }
              />
            )}
            <ListGroup
              rows={[
                { icon: CalendarBlank, tone: "red", label: "Datum", value: <Switch checked={has("date")} label="Datum tonen" onChange={(on) => toggle("date", on)} /> },
                { icon: CloudSun, tone: "blue", label: "Weer", value: <Switch checked={has("weather")} label="Weer tonen" onChange={(on) => toggle("weather", on)} /> },
                { icon: Plus, tone: "green", label: "Entiteiten kiezen", onClick: () => navigate(settingsPath(tabId, "header", "subtitle")) },
              ]}
            />
          </Section>
          <Section title="Badges" note="Ronde labels onder de ondertitel, bijvoorbeeld wie er thuis is of een temperatuur. Tik op een badge op het scherm voor de details.">
            {badges.length > 0 && (
              <SortableList
                items={badges.map((x) => ({ ...x, label: x.entity }))}
                onReorder={(ids) => setBad(inOrder(badges, ids))}
                renderRow={(x) => (
                  <>
                    <RowIcon icon={entityIcon(x.entity, hass.states[x.entity])} tone="orange" />
                    {nameField(x, badges, setBad)}
                  </>
                )}
              />
            )}
            <ListGroup rows={[{ icon: Plus, tone: "green", label: "Badges kiezen", onClick: () => navigate(settingsPath(tabId, "header", "badges")) }]} />
          </Section>
        </>
      )}
    </SettingsScreen>
  );
}
