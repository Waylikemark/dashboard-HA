import { useEffect, useState } from "react";
import { Minus, Plus } from "@phosphor-icons/react";
import { useHass } from "../../hass/HassContext.jsx";
import { MAX_ZOOM, MIN_ZOOM, locationOf, metresPerPixel, startZoom, tilesAround } from "../../hass/location.js";

const HEIGHT = 220; // same as in PersonMap.css
const MAX_WIDTH = 480; // the sheet is never wider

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
  return <Map key={e.entity_id} hass={hass} e={e} label={label} place={place} />;
}

function Map({ hass, e, label, place }) {
  const [zoom, setZoom] = useState(() => startZoom(place, HEIGHT));
  const [loaded, setLoaded] = useState(() => new Set());
  const { token, failed, refused } = useMapToken(hass);
  const circle = (place.accuracy * 2) / metresPerPixel(place.latitude, zoom);
  const url = ({ z, x, y }) => {
    const path = `/api/map_tiles/raster/${z}/${x}/${y}.png?token=${token}`;
    return hass.hassUrl?.(path) ?? path;
  };
  if (failed && !loaded.size) return <p className="person-map-empty">Kaart niet beschikbaar</p>;
  const step = (by) => setZoom((z) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z + by)));
  return (
    <div className="person-map" role="group" aria-label={`Kaart met de locatie van ${label}`}>
      <div className="person-map-tiles" aria-hidden>
        {token && tilesAround(place, zoom, MAX_WIDTH, HEIGHT).map((t) => {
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
      {circle > 48 && <span className="person-map-circle" aria-hidden style={{ width: circle, height: circle }} />}
      <span className="person-map-pin" aria-hidden>
        {e.attributes.entity_picture ? <img src={e.attributes.entity_picture} alt="" draggable={false} /> : label[0]}
      </span>
      <div className="person-map-zoom">
        <button type="button" aria-label="Inzoomen" disabled={zoom >= MAX_ZOOM} onClick={() => step(1)}><Plus size={18} weight="bold" /></button>
        <button type="button" aria-label="Uitzoomen" disabled={zoom <= MIN_ZOOM} onClick={() => step(-1)}><Minus size={18} weight="bold" /></button>
      </div>
      <a className="person-map-source" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
    </div>
  );
}
