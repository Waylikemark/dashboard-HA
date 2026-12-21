import { useState } from "react";
import { CheckCircle, Circle } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import Glass from "../components/Glass/Glass.jsx";
import SearchField from "../components/SearchField/SearchField.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useGoBack } from "../hass/navigation.js";
import { entityName, isVisible } from "../hass/selectors.js";
import { entityIcon } from "../icons/index.js";
import { badgesOf, subtitleOf } from "../settings/header.js";
import { tabsFrom, removeTile, addTile, updateTile, setMember, setBadges, setSubtitle, newId } from "../settings/layout.js";
import { useSettings } from "../settings/store.js";
import { SettingsScreen, RowIcon, settingsPath } from "./parts.jsx";

const MAX = 60; // more rows at once makes it slow and cluttered; searching is faster

// Searchable list of all entities. Hidden and diagnostic entities only show up when you search.
function EntityList({ selected, onPick }) {
  const { hass } = useHass();
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const all = Object.values(hass.states)
    .filter((e) => {
      const text = `${entityName(e)} ${e.entity_id}`.toLowerCase();
      return words.length ? words.every((w) => text.includes(w)) : isVisible(hass, e.entity_id);
    })
    .sort((a, b) => entityName(a).localeCompare(entityName(b), "nl"));
  return (
    <>
      <SearchField value={query} onChange={setQuery} placeholder="Zoek op naam of entiteit" />
      <Section note={all.length > MAX ? `${MAX} van ${all.length} getoond. Zoek om de rest te vinden.` : undefined}>
        {all.length ? (
          <Glass className="list-group">
            {all.slice(0, MAX).map((e) => {
              const on = selected.includes(e.entity_id);
              return (
                <button key={e.entity_id} type="button" className="list-row" role="checkbox" aria-checked={on} onClick={() => onPick(e, on)}>
                  <RowIcon icon={entityIcon(e.entity_id, e)} tone="blue" />
                  <span className="list-row-label">
                    {entityName(e)}
                    <small className="settings-sub">{e.entity_id}</small>
                  </span>
                  {on ? <CheckCircle size={24} weight="fill" color="var(--blue)" /> : <Circle size={24} color="var(--label-3)" />}
                </button>
              );
            })}
          </Glass>
        ) : (
          <p className="section-note">Niets gevonden.</p>
        )}
      </Section>
    </>
  );
}

// Tick which entities are in the group.
export function PickTiles({ tabId, groupId }) {
  const { hass } = useHass();
  const group = tabsFrom(useSettings().values).find((t) => t.id === tabId)?.groups.find((g) => g.id === groupId);
  return (
    <SettingsScreen title="Tegels kiezen" subtitle={group?.name} backTo={settingsPath(tabId, groupId)} exists={Boolean(group)}>
      {group && (
        <EntityList
          selected={group.tiles.map((x) => x.entity)}
          onPick={(e, on) => {
            if (!on) return addTile(hass, tabId, groupId, e.entity_id);
            const tile = group.tiles.find((x) => x.entity === e.entity_id);
            return removeTile(hass, tabId, groupId, tile.id);
          }}
        />
      )}
    </SettingsScreen>
  );
}

// Pick the entity that decides whether a tile is visible. Its current state is filled in.
export function PickCondition({ tabId, groupId, tileId }) {
  const { hass } = useHass();
  const to = settingsPath(tabId, groupId, tileId);
  const goBack = useGoBack(to);
  const tile = tabsFrom(useSettings().values).find((t) => t.id === tabId)?.groups.find((g) => g.id === groupId)?.tiles.find((x) => x.id === tileId);
  return (
    <SettingsScreen title="Alleen tonen als" subtitle="Waar hangt het van af?" backTo={to} exists={Boolean(tile)}>
      <EntityList
        selected={tile?.showIf ? [tile.showIf.entity] : []}
        onPick={(e) => {
          updateTile(hass, tabId, groupId, tileId, (x) => ({ ...x, showIf: { entity: e.entity_id, state: e.state } }));
          goBack();
        }}
      />
    </SettingsScreen>
  );
}

// Tick which devices share one card.
export function PickMembers({ tabId, groupId, tileId }) {
  const { hass } = useHass();
  const tile = tabsFrom(useSettings().values).find((t) => t.id === tabId)?.groups.find((g) => g.id === groupId)?.tiles.find((x) => x.id === tileId);
  return (
    <SettingsScreen title="Apparaten kiezen" subtitle={tile?.name} backTo={settingsPath(tabId, groupId, tileId)} exists={Boolean(tile?.members)}>
      <EntityList selected={tile?.members?.map((l) => l.entity) ?? []} onPick={(e, on) => setMember(hass, tabId, groupId, tileId, e.entity_id, !on)} />
    </SettingsScreen>
  );
}

// Tick which entities are in the subtitle or the badges of a tab.
export function PickHeader({ tabId, kind }) {
  const { hass } = useHass();
  const { values } = useSettings();
  const tabs = tabsFrom(values);
  const tab = tabs.find((t) => t.id === tabId);
  const badges = kind === "badges";
  const current = tab ? (badges ? badgesOf(hass, tab, tabs.indexOf(tab), values) : subtitleOf(tab, tabs.indexOf(tab), values)) : [];
  const chosen = current.filter((x) => badges || x.type === "entity");
  const save = badges ? setBadges : setSubtitle;
  return (
    <SettingsScreen title={badges ? "Badges kiezen" : "Entiteiten kiezen"} subtitle={tab?.name} backTo={settingsPath(tabId, "header")} exists={Boolean(tab)}>
      {tab && (
        <EntityList
          selected={chosen.map((x) => x.entity)}
          onPick={(e, on) =>
            save(hass, tabId, on ? current.filter((x) => !(x.entity === e.entity_id && (badges || x.type === "entity"))) : [...current, badges ? { id: newId(), entity: e.entity_id } : { id: newId(), type: "entity", entity: e.entity_id }])
          }
        />
      )}
    </SettingsScreen>
  );
}
