import { createContext, useContext, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowsVertical, Check, Palette, Power, SpeakerHigh, Stop, Sun, Thermometer, X } from "@phosphor-icons/react";
import Glass from "../Glass/Glass.jsx";
import GlassButton from "../GlassButton/GlassButton.jsx";
import LevelSlider from "../controls/LevelSlider/LevelSlider.jsx";
import KelvinSlider from "../controls/KelvinSlider/KelvinSlider.jsx";
import ThermostatDial from "../controls/ThermostatDial/ThermostatDial.jsx";
import Segmented from "../controls/Segmented/Segmented.jsx";
import Select from "../controls/Select/Select.jsx";
import TallSwitch from "../controls/TallSwitch/TallSwitch.jsx";
import { BrightnessSlider, ColorWheel, Swatches } from "../controls/Color/Color.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { useNavigate } from "../../hass/navigation.js";
import { MODE_ICONS } from "../Tile/Control.jsx";
import { currentTabs } from "../../settings/layout.js";
import { entityIcon } from "../../icons/index.js";
import { useNow } from "../../hass/useNow.js";
import {
  HVAC_TEXT, domainOf, isOn, isUnavailable, canDim, canColor, canColorTemp, lampStyle, mediaCan, entityName, coverCan, kindOf, statusText, thermostatNow, momentText,
} from "../../hass/selectors.js";
import { selectOption, moveCover, toggle, setTargetTemp, setEffect, setMode, setPosition, setVolume } from "../../hass/actions.js";

const DetailContext = createContext({ open: () => {} });
export const useDetail = () => useContext(DetailContext);

// Sheet that slides up from the bottom with the full controls of one device.
export function DetailProvider({ children }) {
  const [tile, setTile] = useState(null);
  const [api] = useState(() => ({ open: setTile }));
  return (
    <DetailContext.Provider value={api}>
      {children}
      {tile && <Sheet tile={tile} close={() => setTile(null)} />}
    </DetailContext.Provider>
  );
}

// Where is this tile (or the bundle it belongs to)? For the "adjust tile" button.
function placeOf(id) {
  for (const t of currentTabs()) for (const g of t.groups) for (const x of g.tiles)
    if (x.id === id || x.members?.some((l) => l.id === id)) return [t.id, g.id, x.id];
  return null;
}

function Sheet({ tile, close }) {
  const { hass, element } = useHass();
  const navigate = useNavigate();
  const now = useNow();
  const e = hass.states[tile.entity];
  // A hold opens this sheet while your finger is still down on the tile. When you let go, the browser sends a click to whatever is
  // under your finger by then: the backdrop. That click must not close the sheet, so the backdrop only closes if the press started on it.
  const pressedBackdrop = useRef(false);
  useEffect(() => {
    const onKey = (ev) => ev.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!e) return null;
  const label = tile.name || entityName(e);
  const Icon = entityIcon(e.entity_id, e, tile.icon, label);
  const place = hass.user?.is_admin && placeOf(tile.id);
  const changed = e.last_changed && momentText(e.last_changed, now);
  return (
    <div className="detail">
      <div
        className="detail-backdrop"
        onPointerDown={() => (pressedBackdrop.current = true)}
        onPointerCancel={() => (pressedBackdrop.current = false)}
        onClick={() => {
          const wasPressed = pressedBackdrop.current;
          pressedBackdrop.current = false;
          if (wasPressed) close();
        }}
      />
      <Glass strong className="detail-sheet" role="dialog" aria-modal="true" aria-label={label}>
        <header>
          <div>
            <h2>{label}</h2>
            <p>{statusText(hass, e, now)}{changed && ` · gewijzigd ${changed}`}</p>
          </div>
          <GlassButton icon={X} label="Sluiten" onClick={close} />
        </header>
        {!isUnavailable(e) && <DetailControls e={e} label={label} icon={Icon} color={tile.color} />}
        <footer>
        {place && (
          <button type="button" className="detail-more" onClick={() => (close(), navigate(`/settings/${place.map(encodeURIComponent).join("/")}`))}>
            Tegel aanpassen
          </button>
        )}
        <button
          type="button"
          className="detail-more"
          onClick={() => {
            close();
            element.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: e.entity_id }, bubbles: true, composed: true }));
          }}
        >
          Meer in Home Assistant
        </button>
        </footer>
      </Glass>
    </div>
  );
}

const withIcon = (Icon) => () => <span className="slider-content"><Icon size={34} weight="fill" /></span>;

function DetailControls({ e, label, icon, color }) {
  const { hass } = useHass();
  const kind = kindOf(e.entity_id);
  if (kind === "toggle") {
    const light = domainOf(e.entity_id) === "light";
    if (light && canDim(e)) return <LampControls e={e} label={label} />;
    return (
      <div className="detail-control" style={light ? lampStyle(e) : { "--color": `var(--${color ?? "green"})` }}>
        <TallSwitch on={isOn(e)} pending={e._requested?.on != null} label={label} icon={icon} onChange={() => toggle(hass, e)} />
      </div>
    );
  }
  if (kind === "choice") {
    return (
      <div className="detail-options" role="radiogroup" aria-label={label}>
        {(e.attributes.options ?? []).map((o) => (
          <button key={o} type="button" role="radio" aria-checked={o === e.state} className={e._requested?.mode === o ? "is-pending" : ""} onClick={() => selectOption(hass, e, o)}>
            {statusText(hass, { ...e, state: o })} {o === e.state && <Check size={18} weight="bold" />}
          </button>
        ))}
      </div>
    );
  }
  if (kind === "thermostat") {
    const a = e.attributes;
    const now = thermostatNow(e);
    return (
      <>
        {a.temperature != null && (
          <ThermostatDial
            value={a.temperature} requested={e._requested?.temperature} current={a.current_temperature} min={a.min_temp} max={a.max_temp}
            step={a.target_temp_step ?? 0.5} tone={now.color} size={240} sublabel={now.text} disabled={e.state === "off"}
            onChange={(v) => setTargetTemp(hass, e, v)}
          />
        )}
        <Segmented
          label="Modus" value={e.state} requested={e._requested?.mode} onChange={(m) => setMode(hass, e, m)}
          options={(a.hvac_modes ?? []).map((m) => ({ value: m, label: HVAC_TEXT[m] ?? m, icon: MODE_ICONS[m] }))}
        />
      </>
    );
  }
  if (kind === "cover") {
    const can = coverCan(e);
    const button = (allowed, text, Icon, command) => allowed && (
      <button type="button" onClick={() => moveCover(hass, e, command)}><Icon size={20} weight="bold" /> {text}</button>
    );
    return (
      <>
        {can.position && e.attributes.current_position != null && (
          <div className="detail-control">
            <LevelSlider
              className="tall" orientation="vertical" label="Positie" value={e.attributes.current_position} requested={e._requested?.position}
              onChange={(p) => setPosition(hass, e, p)} content={withIcon(ArrowsVertical)}
            />
          </div>
        )}
        <div className="detail-buttons">
          {button(can.open, "Open", ArrowUp, "open")}
          {button(can.stop, "Stop", Stop, "stop")}
          {button(can.close, "Dicht", ArrowDown, "close")}
        </div>
      </>
    );
  }
  if (kind === "media" && mediaCan(e).volume && e.attributes.volume_level != null) {
    return (
      <div className="detail-control">
        <LevelSlider
          className="tall" orientation="vertical" label="Volume" value={Math.round(e.attributes.volume_level * 100)} requested={e._requested?.volume}
          onChange={(p) => setVolume(hass, e, p)} content={withIcon(SpeakerHigh)}
        />
      </div>
    );
  }
  return null;
}

// Round button below the control, as in the Home app and Control Center.
const RoundButton = ({ icon: Icon, label, selected, pending, role, onClick }) => (
  <button type="button" role={role} aria-checked={role ? selected : undefined} aria-label={label} title={label} className={`round-button ${selected ? "is-selected" : ""} ${pending ? "is-pending" : ""}`} onClick={onClick}>
    <Icon size={26} weight={Icon === Power ? "bold" : selected ? "fill" : "regular"} />
  </button>
);

// Dimmable lamp: one large surface at a time. Brightness, white (warm below, cool above) or color; only what the lamp can do.
function LampControls({ e, label }) {
  const { hass } = useHass();
  const parts = [
    ["brightness", "Helderheid", Sun], canColorTemp(e) && ["white", "Warm of koel wit", Thermometer], canColor(e) && ["color", "Kleur", Palette],
  ].filter(Boolean);
  const [part, setPart] = useState("brightness");
  const effects = e.attributes.effect_list;
  return (
    <>
      <div className="detail-control">
        {part === "brightness" && <BrightnessSlider e={e} label={label} />}
        {part === "white" && <KelvinSlider entity={e} upright />}
        {part === "color" && <><ColorWheel e={e} /><Swatches e={e} /></>}
      </div>
      <div className="round-buttons" style={lampStyle(e)}>
        <RoundButton icon={Power} role="switch" label={label} selected={isOn(e)} pending={e._requested?.on != null} onClick={() => toggle(hass, e)} />
        {parts.length > 1 && <span className="round-buttons-group" role="radiogroup" aria-label="Wat stel je in?">
          {parts.map(([id, text, Icon]) => <RoundButton key={id} icon={Icon} role="radio" label={text} selected={part === id} onClick={() => setPart(id)} />)}
        </span>}
      </div>
      {effects?.length > 0 && (
        <label className="detail-row">
          <span>Effect</span>
          <span className={e._requested?.effect ? "is-pending" : ""}>
            <Select label="Effect" value={effects.includes(e.attributes.effect) ? e.attributes.effect : null} options={[...(effects.includes(e.attributes.effect) ? [] : [{ value: null, label: "Geen" }]), ...effects.map((x) => ({ value: x, label: x }))]} onChange={(x) => x && setEffect(hass, e, x)} />
          </span>
        </label>
      )}
    </>
  );
}
