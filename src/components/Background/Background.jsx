import { useEffect, useRef, useState } from "react";
import { addLayer, keyOf, settleLayers } from "./layers.js";

// Backgrounds: a plain surface, or two soft colors that blend gently.
// "tab": the color of the selected tab, which flows along when you switch.
export const BACKGROUNDS = [
  { id: "tab", label: "Per tabblad" },
  { id: "plain", label: "Effen" },
  { id: "ocean", label: "Oceaan", colors: ["blue", "teal"] },
  { id: "sunset", label: "Avondrood", colors: ["orange", "pink"] },
  { id: "aurora", label: "Noorderlicht", colors: ["green", "indigo"] },
  { id: "lavender", label: "Lavendel", colors: ["purple", "blue"] },
  { id: "sand", label: "Zand", colors: ["yellow", "orange"] },
];

// Colors for tabs. Without a choice of its own, each tab gets the one for its place in the row.
export const TAB_COLORS = ["blue", "orange", "teal", "indigo", "green", "purple", "pink", "yellow", "red"];
export const COLOR_NAMES = {
  blue: "Blauw", orange: "Oranje", teal: "Turquoise", indigo: "Indigo", green: "Groen", purple: "Paars", pink: "Roze", yellow: "Geel", red: "Rood",
};
export const colorOfTab = (tab, index) => (TAB_COLORS.includes(tab?.color) ? tab.color : TAB_COLORS[index % TAB_COLORS.length]);

const colorsOf = (choice, tabColor) => (choice === "tab" ? [tabColor, tabColor] : BACKGROUNDS.find((a) => a.id === choice)?.colors ?? null);

// Switching: a new layer fades in (opacity) over the old one. Why not animate the color itself? Glass (backdrop-filter) in Safari then
// sometimes keeps showing the old color until you scroll or tap. A fading layer is the same kind of change as scrolling,
// which Safari does follow. The old layer is removed once the new one has fully faded in.
export default function Background({ choice, tabColor = "blue" }) {
  const colors = colorsOf(choice, tabColor);
  const key = keyOf(colors);
  const nextId = useRef(1);
  const [state, setState] = useState(() => ({ key, layers: addLayer([], colors, 0) }));
  if (state.key !== key) setState({ key, layers: addLayer(state.layers, colors, nextId.current++) });

  const many = state.layers.length > 1;
  useEffect(() => {
    if (!many) return;
    const timer = setTimeout(() => setState((s) => ({ ...s, layers: settleLayers(s.layers) })), 1000);
    return () => clearTimeout(timer); // switched again: wait for the newest layer
  }, [many, state.layers]);

  return state.layers.map((l) => (
    <div key={l.id} className={`background ${l.fade ? "is-fading-in" : ""}`} aria-hidden style={{ "--one": `var(--${l.one})`, "--two": `var(--${l.two})` }} />
  ));
}
