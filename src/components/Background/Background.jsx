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

export default function Background({ choice, tabColor = "blue" }) {
  const [one, two] = choice === "tab" ? [tabColor, tabColor] : BACKGROUNDS.find((a) => a.id === choice)?.colors ?? [];
  if (!one) return null; // plain: the base color underneath is enough
  return <div className="background" aria-hidden style={{ "--one": `var(--${one})`, "--two": `var(--${two})` }} />;
}
