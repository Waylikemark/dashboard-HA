import { Eye, TextAa, TextT } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import Segmented from "../components/controls/Segmented/Segmented.jsx";
import Switch from "../components/controls/Switch/Switch.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useGoBack } from "../hass/navigation.js";
import { entityName } from "../hass/selectors.js";
import { useNow } from "../hass/useNow.js";
import { Badge, SubtitleItem } from "../components/TabHeader/TabHeader.jsx";
import { contentOptions } from "../hass/content.js";
import { entityIcon } from "../icons/index.js";
import { badgesOf, showsName, subtitleOf } from "../settings/header.js";
import { setBadges, setSubtitle, tabsFrom } from "../settings/layout.js";
import { useSettings } from "../settings/store.js";
import { DangerButton, FieldRow, IconPicker, SettingsScreen, settingsPath } from "./parts.jsx";

// Gear › a tab › subtitle and badges › one entity: name, what it shows, icon. The same choices as for a tile.
export default function SettingsHeaderItemPage({ tabId, kind, itemId }) {
  const { hass } = useHass();
  const { values } = useSettings();
  const now = useNow();
  const to = settingsPath(tabId, "header");
  const back = useGoBack(to);
  const tabs = tabsFrom(values);
  const tab = tabs.find((t) => t.id === tabId);
  const badges = kind === "badges";
  const list = tab ? (badges ? badgesOf(hass, tab, tabs.indexOf(tab), values) : subtitleOf(tab, tabs.indexOf(tab), values)) : [];
  const item = list.find((x) => x.id === itemId && (badges || x.type === "entity"));
  const e = item && hass.states[item.entity];
  const save = badges ? setBadges : setSubtitle;
  const update = (fn) => save(hass, tabId, list.map((x) => (x.id === itemId ? fn(x) : x)));
  const set = (key, value) => update(({ [key]: _old, ...x }) => (value === undefined || value === "" ? x : { ...x, [key]: value }));
  const content = item?.content;
  const options = e ? contentOptions(hass, e) : [];
  const setContent = (next) => update(({ content: _old, ...x }) => (next ? { ...x, content: next } : x));
  return (
    <SettingsScreen title={item ? item.name || (e ? entityName(e) : item.entity) : "Onderdeel"} subtitle={badges ? "Badge" : "Ondertitel"} backTo={to} exists={Boolean(item)}>
      {item && (
        <>
          <Section title="Voorbeeld" note="Zo staat het op de pagina.">
            <div className="header-preview page-hero">
              {badges ? (
                <ul className="people"><Badge item={item} now={now} preview /></ul>
              ) : (
                <p className="greeting-date"><SubtitleItem item={item} now={now} /></p>
              )}
            </div>
          </Section>
          <Section title="Naam" note="Laat de naam weg als de waarde voor zich spreekt, bijvoorbeeld een temperatuur. Laat het veld leeg voor de naam uit Home Assistant.">
            <ListGroup rows={[{
              icon: Eye, tone: showsName(item, kind) ? "blue" : "gray", label: "Naam tonen",
              value: <Switch checked={showsName(item, kind)} label="Naam tonen" onChange={(on) => update((x) => ({ ...x, showName: on }))} />,
            }]} />
            {showsName(item, kind) && (
              <FieldRow icon={TextAa} label="Naam" value={item.name ?? ""} placeholder={e ? entityName(e) : item.entity} onChange={(t) => set("name", t)} />
            )}
          </Section>
          {e && (
            <Section
              title="Wat er staat" note={content?.length ? "Meldt het apparaat iets even niet, dan blijft het weg. Is het apparaat zelf niet bereikbaar, dan staat dat er altijd." : undefined}
            >
              <Segmented
                label="Wat er staat" value={!content ? "default" : content.length ? "custom" : "none"}
                options={[{ value: "default", label: "Standaard" }, { value: "custom", label: "Zelf kiezen" }, { value: "none", label: "Niets" }]}
                onChange={(v) => setContent({ custom: content?.length ? content : ["state"], none: [] }[v])}
              />
              {content?.length > 0 && (
                <ListGroup
                  rows={options.map((o) => ({
                    icon: TextT, tone: content.includes(o.id) ? "blue" : "gray", label: o.label,
                    value: (
                      <Switch
                        checked={content.includes(o.id)} label={o.label}
                        onChange={(on) => setContent(on ? [...content, o.id] : content.filter((x) => x !== o.id))}
                      />
                    ),
                  }))}
                />
              )}
            </Section>
          )}
          <Section title="Icoon">
            <IconPicker selected={item.icon} automatic={entityIcon(item.entity, e, undefined, item.name)} onChange={(id) => set("icon", id)} />
          </Section>
          <Section note="Het apparaat zelf blijft gewoon in Home Assistant bestaan.">
            <DangerButton
              label={badges ? "Badge verwijderen" : "Uit de ondertitel halen"}
              confirmLabel="Tik nogmaals om te verwijderen"
              onClick={() => {
                back();
                save(hass, tabId, list.filter((x) => x.id !== itemId));
              }}
            />
          </Section>
        </>
      )}
    </SettingsScreen>
  );
}
