import { CloudSlash } from "@phosphor-icons/react";
import Guard, { PROBLEM } from "../Guard/Guard.jsx";
import { useDetail } from "../Detail/Detail.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { dateText, useNow } from "../../hass/useNow.js";
import { WEATHER_TEXT, domainOf, formatNumber, isOn, weather } from "../../hass/selectors.js";
import { entityIcon, weatherIcon } from "../../icons/index.js";
import { badgesOf, itemText, nameOf, showsName, subtitleOf } from "../../settings/header.js";
import { useSettings } from "../../settings/store.js";

// Weather in the subtitle. Not reachable is said so, never left out or guessed (hard rule: only facts).
// The one you chose is gone: that is said too, never another one in its place. Nothing at all only when you chose none and there is none.
function WeatherItem({ item }) {
  const { hass } = useHass();
  const w = weather(hass, item.entity);
  if (!w) return item.entity ? <span><CloudSlash size={18} weight="fill" /> Weer niet gevonden</span> : null;
  if (w.state === "unavailable" || w.state === "unknown") {
    return <span><CloudSlash size={18} weight="fill" /> Weer niet bereikbaar</span>;
  }
  const Icon = weatherIcon(w.state);
  const temperature = w.attributes.temperature;
  return (
    <span>
      <Icon size={18} weight="fill" /> {temperature != null && `${formatNumber(temperature, 0)}° `}{WEATHER_TEXT[w.state] ?? ""}
    </span>
  );
}

export function SubtitleItem({ item, now }) {
  const { hass } = useHass();
  if (item.type === "date") return <span>{dateText(now)}</span>;
  if (item.type === "weather") return <WeatherItem item={item} />;
  const e = hass.states[item.entity];
  const Icon = entityIcon(item.entity, e, item.icon, item.name);
  return (
    <span>
      <Icon size={18} weight="fill" /> {showsName(item, "subtitle") && `${nameOf(e, item)} `}{itemText(hass, e, item, now)}
    </span>
  );
}

// The line under the title of a tab: date, weather and values of entities.
export function Subtitle({ tab, index }) {
  const { hass } = useHass();
  const { values } = useSettings();
  const now = useNow();
  const items = subtitleOf(tab, index, values);
  if (!items.length) return null;
  return (
    <p className="greeting-date">
      {items.map((item) => <Guard key={item.id} name={item.entity} watch={[item, hass.states[item.entity]]} fallback={<span>{item.name && `${item.name} `}{PROBLEM}</span>}><SubtitleItem item={item} now={now} /></Guard>)}
    </p>
  );
}

// preview: the same pill, for the settings, without opening anything.
export function Badge({ item, now, preview = false }) {
  const { hass } = useHass();
  const detail = useDetail();
  const e = hass.states[item.entity];
  const person = domainOf(item.entity) === "person";
  const Icon = entityIcon(item.entity, e, item.icon, item.name);
  const name = nameOf(e, item);
  const className = person ? (e?.state === "home" ? "is-home" : "") : `is-entity ${e && isOn(e) ? "is-on" : ""}`;
  return (
    <li className={className}>
      <button type="button" disabled={!e || preview} onClick={() => detail.open({ id: item.id, entity: item.entity, ...(item.name && { name: item.name }) })}>
        {person && e?.attributes.entity_picture ? <img src={e.attributes.entity_picture} alt="" /> : <b aria-hidden>{person ? name[0] : <Icon size={18} weight="fill" />}</b>}
        {showsName(item, "badges") && <span>{name}</span>}
        <small>{itemText(hass, e, item, now)}</small>
      </button>
    </li>
  );
}

// The pills under the subtitle: who is home, or the value of any entity. Tapping opens the details.
export function Badges({ tab, index }) {
  const { hass } = useHass();
  const { values } = useSettings();
  const now = useNow();
  const items = badgesOf(hass, tab, index, values);
  if (!items.length) return null;
  return (
    <ul className="people">
      {items.map((item) => <Guard key={item.id} name={item.entity} watch={[item, hass.states[item.entity]]} fallback={<li className="is-entity"><button type="button" disabled><span>{item.name || item.entity}</span><small>{PROBLEM}</small></button></li>}><Badge item={item} now={now} /></Guard>)}
    </ul>
  );
}
