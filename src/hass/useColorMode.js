import { useSyncExternalStore } from "react";
import { useHass } from "./HassContext.jsx";

const deviceDark = () => window.matchMedia("(prefers-color-scheme: dark)");
const listen = (f) => {
  const m = deviceDark();
  m.addEventListener("change", f);
  return () => m.removeEventListener("change", f);
};

// "light" or "dark". Automatic = what Home Assistant uses, and otherwise what the device wants.
export function useColorMode(choice) {
  const { hass } = useHass();
  const device = useSyncExternalStore(listen, () => deviceDark().matches);
  if (choice === "light" || choice === "dark") return choice;
  return (hass.themes?.darkMode ?? device) ? "dark" : "light";
}
