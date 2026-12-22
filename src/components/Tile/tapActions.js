// What happens when you touch a tile: tap, tap on the icon, hold, double tap.
// Values: "toggle" | "power" (media players that can switch on and off) | "detail" | "ha" | "none" | "tab:<id>". Nothing set = the default below.
import { isPlayerOn, isUnavailable, mediaCan } from "../../hass/selectors.js";
import { isStreamer } from "../../hass/appletv.js";
import { setPower } from "../../hass/actions.js";
import { useHass } from "../../hass/HassContext.jsx";
import { useNavigate } from "../../hass/navigation.js";
import { useTap } from "../../hass/useTap.js";
import { useDetail } from "../Detail/Detail.jsx";
import { kindOfTile } from "./size.js";

export const GESTURES = [["tap", "Tikken"], ["iconTap", "Op icoon tikken"], ["hold", "Lang indrukken"], ["doubleTap", "Dubbeltikken"]];

// What "toggle" does for this kind; if it is missing, there is nothing to toggle.
export const TOGGLE_TEXT = {
  toggle: "Aan of uit", action: "Uitvoeren", cover: "Open of dicht", media: "Afspelen of pauzeren", vacuum: "Starten of terugsturen",
};

// A streaming box that can be switched on and off: tapping the icon does that by default (like a lamp).
export const powerDefault = (hass, e) => Boolean(e) && mediaCan(e).power && isStreamer(hass, e);

// power: the default for the icon tap is "power" (see powerDefault).
export function actionsOf(tile, power = false) {
  const kind = kindOfTile(tile);
  const toggles = kind === "action" || (kind === "toggle");
  const fallback = {
    tap: toggles ? "toggle" : "detail",
    iconTap: kind === "toggle" ? "toggle" : power ? "power" : undefined, // otherwise the same as tap
    hold: kind === "toggle" && !toggles ? "toggle" : "detail",
    doubleTap: "none",
  };
  const own = tile.actions ?? {};
  const tap = own.tap ?? fallback.tap;
  return {
    tap,
    // If you set tap yourself, you expect it to apply to the whole tile.
    iconTap: own.iconTap ?? (own.tap ? tap : fallback.iconTap ?? tap),
    hold: own.hold ?? fallback.hold,
    doubleTap: own.doubleTap ?? fallback.doubleTap,
  };
}

export function openInHA(element, entityId) {
  element?.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
}

// Returns the event handlers for the button of a tile. onToggle: what "toggle" does here.
export function useTileActions(tile, e, onToggle) {
  const { element, hass } = useHass();
  const detail = useDetail();
  const navigate = useNavigate();
  const a = actionsOf(tile, powerDefault(hass, e));
  const run = (action) => () => {
    if (action === "none") return;
    if (action === "ha") return openInHA(element, e.entity_id);
    if (action.startsWith("tab:")) return navigate(`/tab/${encodeURIComponent(action.slice(4))}`);
    if (action === "power" && mediaCan(e).power && !isUnavailable(e)) return setPower(hass, e, !isPlayerOn(e));
    if (action === "toggle" && onToggle && !isUnavailable(e)) return onToggle();
    detail.open(tile);
  };
  return useTap(run(a.tap), run(a.hold), { icon: run(a.iconTap), doubleTap: a.doubleTap === "none" ? undefined : run(a.doubleTap) });
}
