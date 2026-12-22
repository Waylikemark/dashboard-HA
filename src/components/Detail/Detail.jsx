import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowsVertical, Check, Palette, Power, SpeakerHigh, Stop, Sun, Thermometer, X } from "@phosphor-icons/react";
import Glass from "../Glass/Glass.jsx";
import GlassButton from "../GlassButton/GlassButton.jsx";
import Guard, { SheetProblem } from "../Guard/Guard.jsx";
import LevelSlider from "../controls/LevelSlider/LevelSlider.jsx";
import { coverKindOf } from "../../hass/covers.js";
import { coverArrows } from "../Tile/Control.jsx";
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
import DocumentSheet from "./DocumentSheet.jsx";
import Info from "./Info.jsx";
import PersonMap from "./PersonMap.jsx";
import { mediumHeight, progress, settle, velocityOf, visual } from "./detents.js";
import {
  HVAC_TEXT, effectText, domainOf, isOn, isUnavailable, canDim, canColor, canColorTemp, lampStyle, mediaCan, entityName, coverCan, kindOf, statusText, isAssumed, isPlayerOn, stepsVolume, thermostatNow, momentText,
} from "../../hass/selectors.js";
import OnOffButtons from "./OnOffButtons.jsx";
import RemotePad from "./RemotePad.jsx";
import VolumeButtons from "./VolumeButtons.jsx";
import { appOf, remoteOf, sourcesOf } from "../../hass/appletv.js";
import { setPower, selectSource, selectOption, moveCover, toggle, turn, setTargetTemp, setEffect, setMode, setPosition, setVolume } from "../../hass/actions.js";

const DetailContext = createContext({ open: () => {}, openDocument: () => {} });
export const useDetail = () => useContext(DetailContext);

// Sheet that slides up from the bottom with the full controls of one device (open), or with a pdf (openDocument).
export function DetailProvider({ children }) {
  const [tile, setTile] = useState(null);
  const [doc, setDoc] = useState(null); // see f1/documents.js
  const [api] = useState(() => ({ open: setTile, openDocument: setDoc }));
  return (
    <DetailContext.Provider value={api}>
      {children}
      {tile && <Guard name="the detail sheet" watch={[tile]} fallback={<SheetProblem close={() => setTile(null)} />}><Sheet tile={tile} close={() => setTile(null)} /></Guard>}
      {doc && <Guard name="the document" watch={[doc]} fallback={<SheetProblem close={() => setDoc(null)} />}><DocumentSheet doc={doc} close={() => setDoc(null)} /></Guard>}
    </DetailContext.Provider>
  );
}

// Where is this tile (or the bundle it belongs to)? For the "adjust tile" button.
function placeOf(id) {
  for (const t of currentTabs()) for (const g of t.groups) for (const x of g.tiles)
    if (x.id === id || x.members?.some((l) => l.id === id)) return [t.id, g.id, x.id];
  return null;
}

const PULL_PX = 2; // pulling down on the content takes over after this much: small, see the touch handler
const GRAB_PX = 6; // as far as you have to drag before it counts as dragging (a tap stays a tap)
// Dragging the sheet may never start on something with a gesture of its own (sliders, wheel, dial, buttons, graph, map). Only the control
// itself counts, not the empty space around it: next to a slider you pull the sheet, on the slider you set the value.
const OWN_GESTURE = 'button, a, input, select, textarea, label, [role="slider"], [role="radio"], [role="switch"], [role="application"], .dial, .scrub, .person-map';
const PAD = 36; // padding above and below the controls in the scrolling part

function Sheet({ tile, close }) {
  const { hass, element } = useHass();
  const navigate = useNavigate();
  const now = useNow();
  const e = hass.states[tile.entity];
  // A hold opens this sheet while your finger is still down on the tile. When you let go, the browser sends a click to whatever is
  // under your finger by then: the backdrop. That click must not close the sheet, so the backdrop only closes if the press started on it.
  const pressedBackdrop = useRef(false);
  const root = useRef(null);
  const sheet = useRef(null);
  const bounds = useRef(null);
  const grab = useRef(null);
  const scroller = useRef(null);
  const primary = useRef(null);
  const size = useRef({ medium: 0, full: 0 });
  const drag = useRef(null);
  const justDragged = useRef(false);
  const pressedInSheet = useRef(false);
  const modeRef = useRef("medium");
  const [mode, setModeState] = useState("medium"); // "medium": the controls; "full": almost the whole screen, with more info
  const setMode = (m) => {
    modeRef.current = m;
    setModeState(m);
  };

  const show = (height) => {
    const v = visual(height, size.current.medium, size.current.full);
    sheet.current.style.setProperty("--sheet-h", `${v.height}px`);
    sheet.current.style.setProperty("--sheet-shift", `${v.shift}px`);
    sheet.current.style.setProperty("--sheet-t", String(progress(height, size.current.medium, size.current.full)));
  };
  const heightOf = (m) => size.current[m];
  const settleTo = (m) => {
    if (m === "medium" && size.current.requiresFull) m = "full";
    const el = sheet.current;
    el.classList.add("is-settling");
    setTimeout(() => el.classList.remove("is-settling"), 450);
    setMode(m);
    show(heightOf(m));
    if (m === "medium") scroller.current.scrollTo({ top: 0, behavior: "smooth" });
  };
  const dismiss = () => {
    const el = sheet.current;
    if (!el || root.current.classList.contains("is-closing")) return;
    root.current.classList.add("is-closing");
    el.classList.add("is-settling");
    el.style.setProperty("--sheet-shift", `${el.offsetHeight + 60}px`);
    setTimeout(close, 300);
  };

  // Sizes: medium = just the controls (or, without controls, a good piece of the info); full = up to just under the top.
  const measure = () => {
    if (!sheet.current) return;
    const full = bounds.current.offsetHeight;
    const controls = primary.current.offsetHeight;
    const content = grab.current.offsetHeight + PAD + (controls > 24 ? controls : Math.min(scroller.current.scrollHeight - PAD, full * 0.6));
    const requiresFull = controls > 24 && content > full - 56;
    size.current = { medium: mediumHeight(content, full), full, requiresFull };
    if (requiresFull && modeRef.current === "medium") setMode("full");
    if (!drag.current?.started) show(heightOf(modeRef.current));
  };
  useLayoutEffect(() => {
    if (!sheet.current) return;
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    [bounds.current, grab.current, primary.current, scroller.current.querySelector(".detail-info")].forEach((x) => x && watch.observe(x));
    return () => watch.disconnect();
  }, [!!e]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (ev) => ev.key === "Escape" && dismiss();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      drag.current?.stop(); // closed while dragging
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Dragging, whatever starts it (finger on the grip, mouse, or a pull down on the content): begin, follow, let go.
  // `stop` removes the listeners of that drag.
  const beginDrag = (id, y, t, stop) => {
    const h = heightOf(modeRef.current);
    drag.current = { id, y0: y, h0: h, height: h, started: false, samples: [{ t, y }], stop };
  };
  const followDrag = (y, t) => {
    const d = drag.current;
    const up = d.y0 - y;
    if (!d.started) {
      if (Math.abs(up) < GRAB_PX) return;
      d.started = true;
      sheet.current.classList.add("is-dragging");
    }
    d.samples.push({ t, y });
    if (d.samples.length > 8) d.samples.shift();
    d.height = d.h0 + up;
    show(d.height);
  };
  const finishDrag = (cancelled) => {
    const d = drag.current;
    drag.current = null;
    d.stop?.();
    sheet.current?.classList.remove("is-dragging");
    if (!d.started) return;
    justDragged.current = true; // the click that follows letting go is not a tap on the grip
    setTimeout(() => (justDragged.current = false), 100);
    const { medium, full, requiresFull } = size.current;
    const go = cancelled ? modeRef.current : settle({ height: d.height, velocity: velocityOf(d.samples), medium, full, requiresFull });
    if (go === "close") dismiss();
    else settleTo(go);
  };

  // Pointer (mouse, pen, and a finger on the grip): by the grip and the title; in medium also by an empty spot.
  // Up = bigger, down = smaller, far down = close.
  const onPointerDown = (ev) => {
    if (drag.current) return;
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    const hit = ev.target.closest?.(OWN_GESTURE);
    const inGrip = grab.current.contains(ev.target) && (!hit || hit.classList.contains("detail-grabber"));
    if (!inGrip && !(modeRef.current === "medium" && !hit)) return;
    beginDrag(ev.pointerId, ev.clientY, ev.timeStamp, () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
    });
    // On the window, so that a fast mouse that leaves the sheet is still followed (a finger is followed anyway).
    const onMove = (e2) => drag.current?.id === e2.pointerId && followDrag(e2.clientY, e2.timeStamp);
    const onEnd = (e2) => {
      if (drag.current?.id !== e2.pointerId) return;
      if (e2.type === "pointerup") {
        drag.current.samples.push({ t: e2.timeStamp, y: e2.clientY });
        if (drag.current.samples.length > 8) drag.current.samples.shift();
      }
      finishDrag(e2.type === "pointercancel");
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
  };

  // Touch on the content of the full sheet: you scroll, but as soon as you pull down while the content is at the top, the
  // sheet takes over and gets smaller (as in iOS). Native touch events, because the browser only lets us stop scrolling
  // with a listener that is not passive (React's are).
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let t = null; // { id, y, atTop, taking }
    const find = (ev) => t && [...ev.touches].find((x) => x.identifier === t.id);
    const down = (ev) => {
      if (modeRef.current !== "full" || drag.current || ev.touches.length !== 1 || ev.target.closest?.(OWN_GESTURE)) return;
      t = { id: ev.touches[0].identifier, x: ev.touches[0].clientX, y: ev.touches[0].clientY, atTop: el.scrollTop <= 1, taking: false };
    };
    const move = (ev) => {
      const f = find(ev);
      if (!f) return;
      if (t.taking) {
        ev.preventDefault();
        followDrag(f.clientY, ev.timeStamp);
        return;
      }
      if (el.scrollTop > 1) { t.atTop = false; return; }
      if (!t.atTop) { t.atTop = true; t.x = f.clientX; t.y = f.clientY; return; } // just arrived at the top: pulling counts from here
      // At the top and pulling down: take over right away. The first moves are the only ones iOS lets us cancel; a few pixels
      // later it has started to scroll (and bounce) the content, and then it is too late.
      const dy = f.clientY - t.y;
      if (dy >= PULL_PX && dy >= Math.abs(f.clientX - t.x)) {
        if (!ev.cancelable) { t = null; return; }
        ev.preventDefault();
        t.taking = true;
        beginDrag("touch", f.clientY, ev.timeStamp, () => {});
        drag.current.started = true; // the pull counts from here, so the sheet does not jump
        sheet.current.classList.add("is-dragging");
      }
    };
    const end = (ev) => {
      if (!t) return;
      const c = [...ev.changedTouches].find((x) => x.identifier === t.id);
      if (!c) return;
      const was = t;
      t = null;
      if (was.taking && drag.current?.id === "touch") {
        if (ev.type === "touchend") drag.current.samples.push({ t: ev.timeStamp, y: c.clientY });
        finishDrag(ev.type === "touchcancel");
      }
    };
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    return () => {
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
  }, [!!e]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!e) return null;
  const label = tile.name || entityName(e);
  const Icon = entityIcon(e.entity_id, e, tile.icon, label, tile.coverType);
  const place = hass.user?.is_admin && placeOf(tile.id);
  const changed = e.last_changed && momentText(e.last_changed, now);
  return (
    <div className="detail" ref={root}>
      <div
        className="detail-backdrop"
        onPointerDown={() => (pressedBackdrop.current = true)}
        onPointerCancel={() => (pressedBackdrop.current = false)}
        onClick={() => {
          const wasPressed = pressedBackdrop.current;
          pressedBackdrop.current = false;
          if (wasPressed) dismiss();
        }}
      />
      <div className="detail-bounds" ref={bounds} aria-hidden />
      <Glass
        strong ref={sheet} className={`detail-sheet is-${mode}`} role="dialog" aria-modal="true" aria-label={label}
        onPointerDown={onPointerDown}
        // The sheet opens under a finger that is still down (hold). Letting go then sends a click to whatever is under it: the grip,
        // the close button, a control. Only a click that began inside the sheet counts (keyboard clicks have detail 0).
        onPointerDownCapture={() => (pressedInSheet.current = true)}
        onPointerCancelCapture={() => (pressedInSheet.current = false)}
        onClickCapture={(ev) => {
          const real = ev.detail === 0 || pressedInSheet.current;
          pressedInSheet.current = false;
          if (!real) {
            ev.stopPropagation();
            ev.preventDefault();
          }
        }}
      >
        <div className="detail-grab" ref={grab}>
          <button
            type="button" className="detail-grabber" aria-expanded={mode === "full"}
            aria-label={mode === "full" ? "Blad kleiner maken" : "Blad groter maken voor meer info"}
            onClick={() => !justDragged.current && settleTo(mode === "full" ? "medium" : "full")}
          />
          <header>
            <div>
              <h2>{label}</h2>
              <p>{statusText(hass, e, now)}{changed && ` · gewijzigd ${changed}`}</p>
            </div>
            <GlassButton icon={X} label="Sluiten" onClick={dismiss} />
          </header>
        </div>
        <div className="detail-scroll" ref={scroller}>
          <div className="detail-primary" ref={primary}>
            {!isUnavailable(e) && <DetailControls e={e} label={label} icon={Icon} color={tile.color} coverType={tile.coverType} tile={tile} />}
          </div>
          <Info e={e} mode={mode} />
          <footer>
            {place && (
              <button type="button" className="detail-more" tabIndex={mode === "full" ? undefined : -1} onClick={() => (close(), navigate(`/settings/${place.map(encodeURIComponent).join("/")}`))}>
                Tegel aanpassen
              </button>
            )}
            <button
              type="button"
              className="detail-more"
              tabIndex={mode === "full" ? undefined : -1}
              onClick={() => {
                close();
                element.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: e.entity_id }, bubbles: true, composed: true }));
              }}
            >
              Meer in Home Assistant
            </button>
          </footer>
        </div>
      </Glass>
    </div>
  );
}

const withIcon = (Icon) => () => <span className="slider-content"><Icon size={34} weight="fill" /></span>;

function DetailControls({ e, label, icon, color, coverType, tile }) {
  const { hass } = useHass();
  const kind = kindOf(e.entity_id);
  if (kind === "toggle") {
    const light = domainOf(e.entity_id) === "light";
    if (light && canDim(e)) return <LampControls e={e} label={label} />;
    // Not known for sure whether it is on: a switch would have to be in one of both positions, and only offer the other one.
    if (e.state === "unknown" || isAssumed(e)) {
      return (
        <OnOffButtons
          on={e.state === "unknown" ? null : isOn(e)} label={label} pending={e._requested?.on != null} color={light ? "yellow" : color ?? "green"}
          onChoose={(on) => turn(hass, e, on)}
        />
      );
    }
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
    const coverKind = coverKindOf(e, coverType);
    const arrows = coverArrows(coverKind);
    // Shutters and garage doors close from the top downwards: the surface that hangs from the top is the closed part.
    const hangs = coverKind === "shutter" || coverKind === "garage";
    const button = (allowed, text, Icon, command) => allowed && (
      <button type="button" onClick={() => moveCover(hass, e, command)}><Icon size={20} weight="bold" /> {text}</button>
    );
    return (
      <>
        {can.position && e.attributes.current_position != null && (
          <div className="detail-control">
            <LevelSlider
              className={`tall ${coverKind === "awning" ? "awning" : ""} ${hangs ? "slats" : ""}`} orientation="vertical" inverted={hangs || coverKind === "awning"}
              label={hangs ? "Gesloten" : "Positie"}
              value={hangs ? 100 - e.attributes.current_position : e.attributes.current_position}
              requested={e._requested?.position == null ? undefined : hangs ? 100 - e._requested.position : e._requested.position}
              onChange={(p) => setPosition(hass, e, hangs ? 100 - p : p)}
              content={withIcon(ArrowsVertical)}
            />
          </div>
        )}
        <div className="detail-buttons">
          {button(can.open, "Open", arrows.open, "open")}
          {button(can.stop, "Stop", Stop, "stop")}
          {button(can.close, "Dicht", arrows.close, "close")}
        </div>
      </>
    );
  }
  if (kind === "media") return <MediaControls e={e} tile={tile} />;
  if (domainOf(e.entity_id) === "person") return <PersonMap e={e} label={label} />;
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
            <Select label="Effect" value={effects.includes(e.attributes.effect) ? e.attributes.effect : null} placeholder={effectText(e.attributes.effect)} options={effects.map((x) => ({ value: x, label: effectText(x) }))} onChange={(x) => setEffect(hass, e, x)} />
          </span>
        </label>
      )}
    </>
  );
}

// Media player: volume (a slider, or − and + when it does not say how loud it is); for a streaming box also apps, wake/sleep, remote and typing (only what Home Assistant offers).
function MediaControls({ e, tile }) {
  const { hass } = useHass();
  const power = mediaCan(e).power;
  const volume = mediaCan(e).volume && e.attributes.volume_level != null;
  const sources = sourcesOf(e);
  const remote = remoteOf(hass, e, tile);
  const steps = stepsVolume(e);
  if (!power && !volume && !steps && !sources.length && !remote) return null;
  const app = appOf(e);
  return (
    <>
      {power && isAssumed(e) && (
        <OnOffButtons
          on={e.state === "unknown" ? null : isPlayerOn(e)} label="Aan of uit" pending={e._requested?.power != null} onChoose={(on) => setPower(hass, e, on)}
        />
      )}
      {power && !isAssumed(e) && (
        <div className="round-buttons" style={{ "--light": "var(--blue)", "--on-light": "#fff" }}>
          <RoundButton
            icon={Power} role="switch" label={isPlayerOn(e) ? "Uit" : "Aan"} selected={isPlayerOn(e)} pending={e._requested?.power != null}
            onClick={() => setPower(hass, e, !isPlayerOn(e))}
          />
        </div>
      )}
      {volume && (
        <div className="detail-control">
          <LevelSlider
            className="tall" orientation="vertical" label="Volume" value={Math.round(e.attributes.volume_level * 100)} requested={e._requested?.volume}
            onChange={(p) => setVolume(hass, e, p)} content={withIcon(SpeakerHigh)}
          />
        </div>
      )}
      {sources.length > 0 && (
        <label className="detail-row">
          <span>App</span>
          <span className={e._requested?.source ? "is-pending" : ""}>
            <Select
              label="App" value={sources.includes(app) ? app : null} placeholder={app ?? "Kies een app"} disabled={e._requested?.source != null}
              options={sources.map((s) => ({ value: s, label: s }))} onChange={(v) => selectSource(hass, e, v)}
            />
          </span>
        </label>
      )}
      {steps && <VolumeButtons e={e} />}
      {remote && <RemotePad e={e} remote={remote} />}
    </>
  );
}
