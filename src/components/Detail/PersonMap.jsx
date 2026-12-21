import { useEffect, useRef, useState } from "react";
import { Crosshair, Minus, Plus } from "@phosphor-icons/react";
import { useHass } from "../../hass/HassContext.jsx";
import Select from "../controls/Select/Select.jsx";
import { MAX_ZOOM, MIN_ZOOM, drag, locationOf, metresPerPixel, project, startZoom, tilesAround, zoomAround } from "../../hass/location.js";

const HEIGHT = 220; // same as in PersonMap.css
const MAX_WIDTH = 480; // the sheet is never wider
const TAP_PX = 4; // moving less than this is not dragging
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// How the map looks. Home Assistant passes on one map (light); the others are made from it with a filter (see the CSS).
// The choice is about what reads well on this screen, so it is kept on the device.
const STYLES = [{ value: "auto", label: "Automatisch" }, { value: "light", label: "Licht" }, { value: "dark", label: "Donker" }, { value: "gray", label: "Rustig (grijs)" }];
const STYLE_KEY = "calm-dashboard-map";
function useMapStyle() {
  const [style, setStyle] = useState(() => {
    try {
      const kept = localStorage.getItem(STYLE_KEY);
      return STYLES.some((s) => s.value === kept) ? kept : "auto";
    } catch {
      return "auto";
    }
  });
  const choose = (value) => {
    setStyle(value);
    try {
      localStorage.setItem(STYLE_KEY, value);
    } catch {
      /* no storage: for now only */
    }
  };
  return [style, choose];
}

// Dragging with one finger or the mouse, pinching with two. While pinching the map is enlarged smoothly;
// on letting go it goes to the nearest real zoom level.
function useMapGestures(view, setView, place) {
  const pointers = useRef(new Map());
  const dragging = useRef(false);
  const latest = useRef(view);
  latest.current = view;
  const update = (next) => setView((latest.current = { ...latest.current, ...next })); // several moves can come before a render
  const middle = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const onPointerDown = (ev) => {
    if (ev.target.closest("button, a") || (ev.pointerType === "mouse" && ev.button !== 0) || pointers.current.size >= 2) return;
    if (!pointers.current.size) dragging.current = false;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    pointers.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  };
  const onPointerMove = (ev) => {
    const was = pointers.current.get(ev.pointerId);
    if (!was) return;
    const now = { x: ev.clientX, y: ev.clientY };
    const other = [...pointers.current].find(([id]) => id !== ev.pointerId)?.[1];
    if (!other && !dragging.current && Math.hypot(now.x - was.x, now.y - was.y) < TAP_PX) return;
    dragging.current = true;
    pointers.current.set(ev.pointerId, now);
    const { center, zoom, scale } = latest.current;
    const share = other ? 0.5 : 1; // with two fingers the point between them counts
    let next = drag(center ?? place, zoom, scale, (now.x - was.x) * share, (now.y - was.y) * share);
    let to = scale;
    if (other) {
      const m = middle(ev.currentTarget);
      const before = Math.hypot(was.x - other.x, was.y - other.y) || 1;
      to = clamp((scale * Math.hypot(now.x - other.x, now.y - other.y)) / before, 2 ** Math.max(-2, MIN_ZOOM - zoom), 2 ** Math.min(3, MAX_ZOOM - zoom));
      next = zoomAround(next, zoom, scale, to, (now.x + other.x) / 2 - m.x, (now.y + other.y) / 2 - m.y);
    }
    update({ center: next, scale: to });
  };
  const onPointerEnd = (ev) => {
    if (!pointers.current.delete(ev.pointerId)) return;
    const { zoom, scale } = latest.current;
    if (scale !== 1) update({ zoom: clamp(zoom + Math.round(Math.log2(scale)), MIN_ZOOM, MAX_ZOOM), scale: 1 });
  };
  return { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd };
}

// Home Assistant fetches the map of OpenStreetMap itself and passes it on (integration "map_tiles", part of the frontend), so the
// phone never asks a map service for this place. An image cannot log in, so Home Assistant gives out a temporary token for it.
// This is not a documented interface: without it (older version, or changed) there is just no map.
function useMapToken(hass) {
  const [state, setState] = useState({ token: null, attempt: 0, failed: false });
  useEffect(() => {
    let current = true;
    hass.callWS({ type: "map_tiles/access_token" }).then(
      // The same token again: then the token was not what was wrong.
      ({ token }) => current && setState((s) => ({ ...s, token, renewed: s.attempt > 0, failed: !token || token === s.token })),
      () => current && setState((s) => ({ ...s, failed: true })),
    );
    return () => { current = false; };
  }, [state.attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  // A tile was refused. Tokens expire after a while, so ask for a new one, once. Refused with the new one too: no map.
  const refused = () => setState((s) => (s.renewed ? { ...s, failed: true } : { ...s, attempt: 1 }));
  return { token: state.token, failed: state.failed, refused };
}

// Where this person is: the last place Home Assistant reported, with the uncertainty of the GPS as a circle.
export default function PersonMap({ e, label }) {
  const { hass } = useHass();
  const place = locationOf(hass, e);
  if (!place) return <p className="person-map-empty">Locatie niet bekend</p>;
  return <LocationMap key={e.entity_id} hass={hass} e={e} label={label} place={place} />;
}

function LocationMap({ hass, e, label, place }) {
  // center null = follow the person; as soon as you drag, the map stays where you put it.
  const [view, setView] = useState(() => ({ center: null, zoom: startZoom(place, HEIGHT), scale: 1 }));
  const { zoom, scale } = view;
  const center = view.center ?? place;
  const gestures = useMapGestures(view, setView, place);
  const [style, setStyle] = useMapStyle();
  const [loaded, setLoaded] = useState(() => new Set());
  const { token, failed, refused } = useMapToken(hass);
  const circle = (place.accuracy * 2) / metresPerPixel(place.latitude, zoom) * scale;
  const c = project(center, zoom), p = project(place, zoom);
  const at = { left: `calc(50% + ${(p.x - c.x) * scale}px)`, top: `calc(50% + ${(p.y - c.y) * scale}px)` };
  const url = ({ z, x, y }) => {
    const path = `/api/map_tiles/raster/${z}/${x}/${y}.png?token=${token}`;
    return hass.hassUrl?.(path) ?? path;
  };
  if (failed && !loaded.size) return <p className="person-map-empty">Kaart niet beschikbaar</p>;
  const step = (by) => setView((v) => ({ ...v, zoom: clamp(v.zoom + by, MIN_ZOOM, MAX_ZOOM) }));
  return (
    <div className="person-map" role="group" aria-label={`Kaart met de locatie van ${label}`} {...gestures}>
      <div className={`person-map-tiles is-${style}`} style={{ transform: `scale(${scale})` }} aria-hidden>
        {token && tilesAround(center, zoom, MAX_WIDTH / Math.min(1, scale), HEIGHT / Math.min(1, scale)).map((t) => {
          const src = url(t);
          return (
            <img
              key={src} src={src} alt="" draggable={false} className={loaded.has(src) ? "is-loaded" : ""}
              style={{ left: `calc(50% + ${t.left}px)`, top: `calc(50% + ${t.top}px)` }}
              onLoad={() => setLoaded((s) => new Set(s).add(src))}
              onError={refused}
            />
          );
        })}
      </div>
      {circle > 48 && <span className="person-map-circle" aria-hidden style={{ ...at, width: circle, height: circle }} />}
      <span className="person-map-pin" aria-hidden style={at}>
        {e.attributes.entity_picture ? <img src={e.attributes.entity_picture} alt="" draggable={false} /> : label[0]}
      </span>
      <div className="person-map-style"><Select label="Kaartstijl" value={style} options={STYLES} onChange={setStyle} /></div>
      {view.center && (
        <button type="button" className="person-map-back" aria-label={`Terug naar ${label}`} title={`Terug naar ${label}`} onClick={() => setView((v) => ({ ...v, center: null }))}>
          <Crosshair size={20} weight="bold" />
        </button>
      )}
      <div className="person-map-zoom">
        <button type="button" aria-label="Inzoomen" disabled={zoom >= MAX_ZOOM} onClick={() => step(1)}><Plus size={18} weight="bold" /></button>
        <button type="button" aria-label="Uitzoomen" disabled={zoom <= MIN_ZOOM} onClick={() => step(-1)}><Minus size={18} weight="bold" /></button>
      </div>
      <a className="person-map-source" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
    </div>
  );
}
