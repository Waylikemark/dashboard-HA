import { ArrowDown, ArrowUp, ArrowsHorizontal, ArrowsInLineHorizontal, ArrowsOutLineHorizontal, ArrowsVertical, House, Pause, Play, Power, Flame, Snowflake, SkipForward, SpeakerHigh, Stop, Sun } from "@phosphor-icons/react";
import LevelSlider from "../controls/LevelSlider/LevelSlider.jsx";
import KelvinSlider from "../controls/KelvinSlider/KelvinSlider.jsx";
import Segmented from "../controls/Segmented/Segmented.jsx";
import Select from "../controls/Select/Select.jsx";
import Stepper from "../controls/Stepper/Stepper.jsx";
import { BrightnessBar, ColorBar, Swatches } from "../controls/Color/Color.jsx";
import TileGraph from "./TileGraph.jsx";
import { graphHoursOf } from "./controls.js";
import { useHass } from "../../hass/HassContext.jsx";
import { coverKindOf } from "../../hass/covers.js";
import { HVAC_TEXT, effectText, formatNumber, isUnavailable, mediaCan, coverCan, kindOf, statusText, vacuumCan } from "../../hass/selectors.js";
import { selectOption, playPause, moveCover, sendVacuum, nextTrack, setTargetTemp, setEffect, setMode, setPosition, setVolume } from "../../hass/actions.js";

export const MODE_ICONS = { off: Power, heat: Flame, auto: Sun, heat_cool: Sun, cool: Snowflake };

// One control in a tile (see controls.js). beside: in the row itself instead of below it.
export default function Control({ type, e, tile, label, columns, beside }) {
  const { hass } = useHass();
  const a = e.attributes;
  if (isUnavailable(e) && !beside) return null;
  switch (type) {
    case "brightness": return <BrightnessBar e={e} label={label} />;
    case "colorTemp": return <KelvinSlider entity={e} />;
    case "color": return <ColorBar e={e} label={label} />;
    case "swatches": return <Swatches e={e} />;
    case "effect":
      return <Choice label={`Effect ${label}`} value={a.effect} empty={effectText(a.effect)} show={effectText} options={a.effect_list ?? []} pending={e._requested?.effect != null} onChange={(x) => setEffect(hass, e, x)} />;
    case "choice":
      return (
        <Choice
          label={label} value={e.state} empty={statusText(hass, e)} options={a.options ?? []} unavailable={isUnavailable(e)} pending={Boolean(e._requested)}
          show={(o) => statusText(hass, { ...e, state: o })} onChange={(o) => selectOption(hass, e, o)}
        />
      );
    case "position":
      return a.current_position == null ? null : (
        <Slider icon={coverKindOf(e, tile?.coverType) === "awning" ? ArrowsHorizontal : ArrowsVertical} label={`Positie ${label}`} value={a.current_position} requested={e._requested?.position} onChange={(p) => setPosition(hass, e, p)} />
      );
    case "volume":
      return a.volume_level == null ? null : (
        <Slider icon={SpeakerHigh} label={`Volume ${label}`} value={Math.round(a.volume_level * 100)} requested={e._requested?.volume} onChange={(p) => setVolume(hass, e, p)} />
      );
    case "targetTemp":
      if (e.state === "off" || a.temperature == null || isUnavailable(e)) return null;
      return (
        <div className="thermostat-target">
          <Stepper
            compact value={a.temperature} requested={e._requested?.temperature} min={a.min_temp} max={a.max_temp}
            step={a.target_temp_step ?? 0.5} format={(v) => `${formatNumber(v)}°`} onChange={(v) => setTargetTemp(hass, e, v)}
          />
        </div>
      );
    case "mode":
      return (
        <Segmented
          label={`Modus ${label}`} value={e.state} requested={e._requested?.mode} onChange={(m) => setMode(hass, e, m)}
          options={a.hvac_modes.map((m) => ({ value: m, name: HVAC_TEXT[m] ?? m, label: columns > 6 || !MODE_ICONS[m] ? HVAC_TEXT[m] ?? m : "", icon: MODE_ICONS[m] }))}
        />
      );
    case "buttons":
      return <Buttons label={label} unavailable={isUnavailable(e)} pending={Boolean(e._requested)} buttons={buttonsOf(hass, e, tile)} />;
    case "graph": return <TileGraph e={e} hours={graphHoursOf(tile)} label={label} />;
    default: return null;
  }
}

const Slider = ({ icon: Icon, ...rest }) => (
  <LevelSlider className="tile-slider" {...rest} content={(v, dragging) => <span className="slider-content"><Icon size={20} weight="bold" />{dragging && <b>{Math.round(v)}%</b>}</span>} />
);

function buttonsOf(hass, e, tile) {
  switch (kindOf(e.entity_id)) {
    case "cover": return coverButtons(coverCan(e), (command) => moveCover(hass, e, command), coverKindOf(e, tile?.coverType));
    case "media": {
      const playing = e.state === "playing";
      return [
        [playing ? "Pauzeren" : "Afspelen", playing ? Pause : Play, () => playPause(hass, e)],
        mediaCan(e).next && ["Volgende", SkipForward, () => nextTrack(hass, e)],
      ];
    }
    default: {
      const can = vacuumCan(e);
      const run = (service) => () => sendVacuum(hass, e, service);
      return [
        e.state === "cleaning" ? can.pause && ["Pauzeer", Pause, run("pause")] : can.start && ["Start", Play, run("start")],
        can.return_to_base && ["Naar het station", House, run("return_to_base")],
      ];
    }
  }
}

// buttons: [[name, icon, function], …]
export function Buttons({ label, buttons, unavailable, pending }) {
  return (
    <span className={`tile-buttons ${pending ? "is-pending" : ""}`}>
      {buttons.filter(Boolean).map(([name, Icon, run]) => (
        <button key={name} type="button" aria-label={`${label}: ${name}`} title={name} disabled={unavailable} onClick={run}>
          <Icon size={18} weight={[Play, Pause, SkipForward].includes(Icon) ? "fill" : "bold"} />
        </button>
      ))}
    </span>
  );
}

// The arrows follow the movement: an awning rolls out and in sideways, the rest goes up and down.
export const coverArrows = (kind) => (kind === "awning" ? { open: ArrowsOutLineHorizontal, close: ArrowsInLineHorizontal } : { open: ArrowUp, close: ArrowDown });
export const coverButtons = (can, run, kind) => [
  can.open && ["Open", coverArrows(kind).open, () => run("open")],
  can.stop && ["Stop", Stop, () => run("stop")],
  can.close && ["Dicht", coverArrows(kind).close, () => run("close")],
];

// Pick list: the menu of the dashboard (controls/Select). empty: text when the value is not in the list.
const Choice = ({ label, value, empty, options, show = (o) => o, unavailable, pending, onChange }) => (
  <Select
    className={`tile-select ${pending ? "is-pending" : ""}`} label={label} value={options.includes(value) ? value : null} placeholder={empty} disabled={unavailable}
    options={options.map((o) => ({ value: o, label: show(o) }))} onChange={(v) => v && onChange(v)}
  />
);
