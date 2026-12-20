import LevelSlider from "../LevelSlider/LevelSlider.jsx";
import { useHass } from "../../../hass/HassContext.jsx";
import { kelvin, kelvinRange } from "../../../hass/selectors.js";
import { setColorTemp } from "../../../hass/actions.js";

// Slider for warm ↔ cool white of a lamp, with a track in the color of the light.
// Only useful for lamps that support color temperature (canColorTemp).
export default function KelvinSlider({ entity, upright = false }) {
  const { hass } = useHass();
  const [min, max] = kelvinRange(entity);
  return (
    <LevelSlider
      className={`kelvin-slider ${upright ? "tall" : ""}`}
      orientation={upright ? "vertical" : "horizontal"}
      mode="thumb"
      min={min}
      max={max}
      step={50}
      value={kelvin(entity)}
      requested={entity._requested?.kelvin}
      label="Kleurtemperatuur"
      format={(k) => `${k} K`}
      onChange={(k) => setColorTemp(hass, entity, k)}
      live
    />
  );
}
