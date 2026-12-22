import { CaretRight, HandWaving, Plus, SquaresFour, TextAa, TextAlignLeft } from "@phosphor-icons/react";
import { COLOR_NAMES, TAB_COLORS, colorOfTab } from "../components/Background/Background.jsx";
import Section from "../components/Section/Section.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import SortableList from "../components/SortableList/SortableList.jsx";
import Switch from "../components/controls/Switch/Switch.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useGoBack, useNavigate } from "../hass/navigation.js";
import { badgesOf, greets, subtitleOf } from "../settings/header.js";
import { NEW_TAB, addGroup, inOrder, isHeading, tabsFrom, removeTab, updateTab } from "../settings/layout.js";
import { useSettings } from "../settings/store.js";
import { DangerButton, IconPicker, SettingsScreen, RowIcon, FieldRow, settingsPath } from "./parts.jsx";

// Gear › a tab: name, icon and groups.
export default function SettingsTabPage({ tabId }) {
  const { hass } = useHass();
  const navigate = useNavigate();
  const back = useGoBack("/settings");
  const { values } = useSettings();
  const tabs = tabsFrom(values);
  const tab = tabs.find((t) => t.id === tabId);
  const update = (part) => updateTab(hass, tabId, (t) => ({ ...t, ...part }));
  return (
    <SettingsScreen title={tab?.name} subtitle="Tabblad" backTo="/settings" exists={Boolean(tab)}>
      {tab && (
        <>
          <Section title="Groepen" note="Een groep is een kopje met tegels eronder. Sleep aan het greepje voor de volgorde.">
            {tab.groups.length > 0 && (
              <SortableList
                items={tab.groups.map((g) => ({ ...g, label: g.name || "Zonder naam" }))}
                onReorder={(ids) => updateTab(hass, tabId, (t) => ({ ...t, groups: inOrder(t.groups, ids) }))}
                onSelect={(g) => navigate(settingsPath(tabId, g.id))}
                renderRow={(g) => (
                  <>
                    <RowIcon icon={SquaresFour} tone="indigo" />
                    <span className="list-row-label">{g.label}</span>
                    <span className="list-row-value">{g.tiles.filter((x) => !isHeading(x)).length}</span>
                    <CaretRight size={14} weight="bold" className="list-row-chevron" />
                  </>
                )}
              />
            )}
            <ListGroup rows={[{ icon: Plus, tone: "green", label: "Groep toevoegen", onClick: () => navigate(settingsPath(tabId, addGroup(hass, tabId))) }]} />
          </Section>
          {tabs[0].id === tabId && (
            <Section title="Begroeting" note={`Goedemorgen, goedemiddag, goedenavond of goedenacht als titel. Uit: dan staat er ${tab.name || "de naam van het tabblad"}.`}>
              <ListGroup
                rows={[{
                  icon: HandWaving, tone: "blue", label: "Begroeting tonen",
                  // on is the default, so only "off" is stored
                  value: <Switch checked={greets(tab, 0)} label="Begroeting tonen" onChange={(on) => update({ greeting: on ? undefined : false })} />,
                }]}
              />
            </Section>
          )}
          <Section title="Onder de titel" note="De regel met datum, weer of waarden, en de badges.">
            <ListGroup
              rows={[{
                icon: TextAlignLeft, tone: "orange", label: "Ondertitel en badges",
                value: `${subtitleOf(tab, tabs.indexOf(tab), values).length} onderdelen · ${badgesOf(hass, tab, tabs.indexOf(tab), values).length} badges`,
                onClick: () => navigate(settingsPath(tabId, "header")),
              }]}
            />
          </Section>
          <Section title="Naam en icoon">
            <FieldRow icon={TextAa} label="Naam" value={tab.name === NEW_TAB ? "" : tab.name} placeholder={NEW_TAB} onChange={(t) => t && update({ name: t })} />
            <IconPicker selected={tab.icon} onChange={(icon) => update({ icon })} />
          </Section>
          {values.appearance.background === "tab" && (
            <Section title="Kleur van de achtergrond">
              <div className="settings-colors" role="radiogroup" aria-label="Kleur">
                {TAB_COLORS.map((k) => (
                  <button key={k} type="button" role="radio" aria-label={COLOR_NAMES[k]} aria-checked={colorOfTab(tab, tabs.indexOf(tab)) === k} style={{ "--color": `var(--${k})` }} onClick={() => update({ color: k })} />
                ))}
              </div>
            </Section>
          )}
          {tabs.length > 1 && (
            <Section note="De apparaten zelf blijven gewoon in Home Assistant bestaan.">
              <DangerButton
                label="Tabblad verwijderen"
                confirmLabel={`Tik nogmaals om ${tab.name} te verwijderen`}
                onClick={() => {
                  back();
                  removeTab(hass, tabId);
                }}
              />
            </Section>
          )}
        </>
      )}
    </SettingsScreen>
  );
}
