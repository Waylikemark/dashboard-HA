// The text below the name of a tile: the state by default, or what you choose (like "state content" in HA).
// Parts: "state", "changed", "updated", "area" or "attr:<attribute>".
import { formatNumber, brightnessPct, isUnavailable, statusText } from "./selectors.js";

const SKIP = /^(friendly_name|icon|entity_picture.*|supported_.*|device_class|state_class|unit_of_measurement|attribution|options|assumed_state|editable|id|restored|(min|max)_.*|(min|max|step|mode|color_mode)|target_temp_step|.*_(modes|list|xy|unit)|xy_color|hs_color|rgb.*_color|access_token|entity_id)$/;
const NAMES = {
  brightness: "Helderheid", color_temp_kelvin: "Kleurtemperatuur", current_position: "Positie", current_temperature: "Gemeten temperatuur",
  temperature: "Ingestelde temperatuur", humidity: "Vochtigheid", hvac_action: "Wat hij doet", battery_level: "Batterij", volume_level: "Volume",
  media_title: "Titel", media_artist: "Artiest", effect: "Effect", last_triggered: "Laatst uitgevoerd",
};

const attempt = (fn) => {
  try {
    return fn() || null;
  } catch {
    return null;
  }
};
const areaOf = (hass, id) => {
  const r = hass.entities?.[id];
  return hass.areas?.[r?.area_id ?? hass.devices?.[r?.device_id]?.area_id]?.name;
};

export function ago(iso, now = new Date()) {
  const min = Math.floor((now - new Date(iso)) / 60000);
  if (isNaN(min)) return null;
  if (min < 1) return "zojuist";
  if (min < 60) return `${min} min geleden`;
  if (min < 48 * 60) return `${Math.floor(min / 60)} u geleden`;
  return `${Math.floor(min / 1440)} dagen geleden`;
}

export function contentOptions(hass, e) {
  return [
    { id: "state", label: "Stand" },
    e.last_changed && { id: "changed", label: "Laatst veranderd" },
    e.last_updated && { id: "updated", label: "Laatst bijgewerkt" },
    areaOf(hass, e.entity_id) && { id: "area", label: "Ruimte" },
    ...Object.entries(e.attributes)
      .filter(([k, v]) => !SKIP.test(k) && (v == null || typeof v !== "object"))
      .map(([k]) => ({ id: `attr:${k}`, label: attempt(() => hass.formatEntityAttributeName?.(e, k)) ?? NAMES[k] ?? k.replaceAll("_", " ") })),
  ].filter(Boolean);
}

function partText(hass, e, id, now) {
  if (id === "state") return statusText(hass, e, now);
  if (id === "changed") return ago(e.last_changed, now);
  if (id === "updated") return ago(e.last_updated, now);
  if (id === "area") return areaOf(hass, e.entity_id);
  const k = id.replace("attr:", "");
  const v = e.attributes[k];
  if (v == null || v === "") return null; // if the device does not report this right now, we leave it out
  const translated = attempt(() => hass.formatEntityAttributeValue?.(e, k));
  if (translated) return translated;
  if (k === "brightness") return `${brightnessPct(e)}%`;
  if (k === "current_position") return `${v}%`;
  if (/temperature$/.test(k)) return `${formatNumber(v)}°`;
  return String(v);
}

// content: undefined = default, [] = no text. We always report that something is unavailable.
export function contentText(hass, e, content, fallback, now = new Date()) {
  if (!Array.isArray(content) || isUnavailable(e)) return fallback;
  return content.map((id) => partText(hass, e, id, now)).filter(Boolean).join(" · ") || null;
}
