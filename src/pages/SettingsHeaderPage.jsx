import { CalendarBlank, CaretRight, CloudSun, Plus } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import SortableList from "../components/SortableList/SortableList.jsx";
import Switch from "../components/controls/Switch/Switch.jsx";
import Select from "../components/controls/Select/Select.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useNavigate } from "../hass/navigation.js";
import { entitiesIn, entityName } from "../hass/selectors.js";
import { entityIcon } from "../icons/index.js";
import { badgesOf, itemText, subtitleOf } from "../settings/header.js";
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
  // An entity: the name and what it shows as the row; tap for all options (name, text, icon, remove).
  const entityRow = (x, kind) => {
    const e = hass.states[x.entity];
    return (
      <>
        <RowIcon icon={entityIcon(x.entity, e, x.icon, x.name)} tone={kind === "badges" ? "orange" : "blue"} />
        <span className={`list-row-label ${e ? "" : "is-dim"}`}>
          {x.name || (e ? entityName(e) : x.entity)}
          <small className="settings-sub">{itemText(hass, e, x, new Date()) ?? "Geen tekst"}</small>
        </span>
        <CaretRight size={14} weight="bold" className="list-row-chevron" />
      </>
    );
  };
  return (
    <SettingsScreen title="Ondertitel en badges" subtitle={tab?.name} backTo={settingsPath(tabId)} exists={Boolean(tab)}>
      {tab && (
        <>
          <Section title="Ondertitel" note="Onderdelen op één regel onder de titel. Tik op een entiteit voor naam, wat er staat en icoon, of om hem te verwijderen. Sleep aan het greepje voor de volgorde.">
            {subtitle.length > 0 && (
              <SortableList
                items={subtitle.map((x) => ({ ...x, label: x.type === "entity" ? x.name || hass.states[x.entity]?.attributes.friendly_name || x.entity : x.type, selectable: x.type === "entity" }))}
                onReorder={(ids) => setSub(inOrder(subtitle, ids))}
                onSelect={(x) => navigate(settingsPath(tabId, "header", "subtitle", x.id))}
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
                        label="Weer" value={x.entity ?? null} placeholder="Niet gevonden"
                        onChange={(v) => setSub(subtitle.map((y) => (y.id === x.id ? { ...y, entity: v ?? undefined } : y)))}
                        options={[{ value: null, label: "Automatisch" }, ...entitiesIn(hass, "weather").map((e) => ({ value: e.entity_id, label: entityName(e) }))]}
                      />
                    </>
                  ) : (
entityRow(x, "subtitle")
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
          <Section title="Badges" note="Ronde labels onder de ondertitel, bijvoorbeeld wie er thuis is of een temperatuur. Tik op een badge hierboven voor naam, wat er staat en icoon, of om hem te verwijderen. Op het scherm opent een badge de details.">
            {badges.length > 0 && (
              <SortableList
                items={badges.map((x) => ({ ...x, label: x.name || hass.states[x.entity]?.attributes.friendly_name || x.entity }))}
                onReorder={(ids) => setBad(inOrder(badges, ids))}
                onSelect={(x) => navigate(settingsPath(tabId, "header", "badges", x.id))}
                renderRow={(x) => entityRow(x, "badges")}
              />
            )}
            <ListGroup rows={[{ icon: Plus, tone: "green", label: "Badges kiezen", onClick: () => navigate(settingsPath(tabId, "header", "badges")) }]} />
          </Section>
        </>
      )}
    </SettingsScreen>
  );
}
