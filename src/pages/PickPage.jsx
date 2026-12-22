import { useState } from "react";
import { CaretRight, CheckCircle, Circle } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import Glass from "../components/Glass/Glass.jsx";
import SearchField from "../components/SearchField/SearchField.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useGoBack } from "../hass/navigation.js";
import { entityName, isVisible } from "../hass/selectors.js";
import { byRoom, roomIcon, roomOf } from "../hass/rooms.js";
import { entityIcon, iconById } from "../icons/index.js";
import { badgesOf, subtitleOf } from "../settings/header.js";
import { tabsFrom, updateTile, setMember, setBadges, setSubtitle, newId } from "../settings/layout.js";
import { useSettings } from "../settings/store.js";
import { SettingsScreen, RowIcon, settingsPath } from "./parts.jsx";

const MAX = 60; // more rows at once makes it slow and cluttered; searching is faster
const wordsOf = (query) => query.trim().toLowerCase().split(/\s+/).filter(Boolean);
export const matches = (query, text) => wordsOf(query).every((w) => text.toLowerCase().includes(w));

// All entities, per room of Home Assistant; searching goes through all of them at once. Hidden and diagnostic entities only show up when
// you search. onPick(entity, isSelected). choose: tapping goes on to a next screen instead of ticking (the check mark then only says that it is there).
export function EntityRooms({ query, selected, onPick, choose = false }) {
  const { hass } = useHass();
  const [open, setOpen] = useState(null); // id of the opened room
  const all = Object.values(hass.states);
  const row = (e, room) => {
    const on = selected.includes(e.entity_id);
    return (
      <button key={e.entity_id} type="button" className={`list-row ${room ? "" : "is-in-room"}`} {...(choose ? {} : { role: "checkbox", "aria-checked": on })} onClick={() => onPick(e, on)}>
        <RowIcon icon={entityIcon(e.entity_id, e)} tone="blue" />
        <span className="list-row-label">
          {entityName(e)}
          <small className="settings-sub">{[room, e.entity_id].filter(Boolean).join(" · ")}</small>
        </span>
        {on ? <CheckCircle size={24} weight="fill" color="var(--blue)" aria-label={choose ? "Staat in deze groep" : undefined} /> : choose ? <CaretRight size={14} weight="bold" className="list-row-chevron" /> : <Circle size={24} color="var(--label-3)" />}
      </button>
    );
  };
  if (wordsOf(query).length) {
    const found = all
      .filter((e) => matches(query, `${entityName(e)} ${e.entity_id} ${hass.areas?.[roomOf(hass, e.entity_id)]?.name ?? ""}`))
      .sort((a, b) => entityName(a).localeCompare(entityName(b), "nl"));
    return (
      <Section note={found.length > MAX ? `${MAX} van ${found.length} getoond. Zoek preciezer om de rest te vinden.` : undefined}>
        {found.length ? <Glass className="list-group">{found.slice(0, MAX).map((e) => row(e, hass.areas?.[roomOf(hass, e.entity_id)]?.name ?? "Zonder ruimte"))}</Glass> : <p className="section-note">Geen apparaat gevonden.</p>}
      </Section>
    );
  }
  const rooms = byRoom(hass, all.filter((e) => isVisible(hass, e.entity_id)));
  return (
    <Section note={rooms.some((r) => r.id !== null) ? "De ruimtes komen uit Home Assistant. Verborgen entiteiten vind je met zoeken." : "Verborgen entiteiten vind je met zoeken."}>
      {rooms.map((r) => {
        const isOpen = rooms.length === 1 || open === (r.id ?? "none");
        const count = r.entities.filter((e) => selected.includes(e.entity_id)).length;
        return (
          <Glass key={r.id ?? "none"} className="list-group">
            <button type="button" className={`list-row room-row ${isOpen ? "is-open" : ""}`} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : r.id ?? "none")}>
              <RowIcon icon={iconById(r.id === null ? "squares" : roomIcon(r.name))} tone={r.id === null ? "gray" : "indigo"} />
              <span className="list-row-label">{r.name}</span>
              <span className="list-row-value">{count ? `${count} van ${r.entities.length}` : r.entities.length}</span>
              <CaretRight size={14} weight="bold" className="list-row-chevron" />
            </button>
            {isOpen && r.entities.slice(0, MAX).map((e) => row(e))}
            {isOpen && r.entities.length > MAX && <p className="section-note room-note">{MAX} van {r.entities.length} getoond. Zoek om de rest te vinden.</p>}
          </Glass>
        );
      })}
    </Section>
  );
}

function EntityList(props) {
  const [query, setQuery] = useState("");
  return (
    <>
      <SearchField value={query} onChange={setQuery} placeholder="Zoek op naam, ruimte of entiteit" />
      <EntityRooms query={query} {...props} />
    </>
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
