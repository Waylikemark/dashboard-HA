import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { settle, getVersion, withRequested, subscribe } from "./requested.js";

// Makes hass, narrow, route and the element available everywhere,
// without passing them through every component.
// States are always real; what is still pending is kept separately in entity._requested (see requested.js).
const HassContext = createContext(null);

export function HassProvider({ value, children }) {
  const real = value.hass;
  const version = useSyncExternalStore(subscribe, getVersion, getVersion);
  useEffect(() => settle(real?.states), [real?.states]);
  const hass = useMemo(() => withRequested(real), [real, version]);
  return <HassContext.Provider value={{ ...value, hass }}>{children}</HassContext.Provider>;
}

export function useHass() {
  return useContext(HassContext);
}

// Opens the Home Assistant sidebar (on a narrow screen).
export function useOpenSidebar() {
  const { element } = useHass();
  return () =>
    element.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true }));
}
