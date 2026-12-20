import { Minus, Plus } from "@phosphor-icons/react";

// Value with minus/plus buttons, for the thermostat for example.
// requested: what you have set but is not confirmed yet; it pulses softly until it is a fact.
export default function Stepper({ value, requested, onChange, min = 7, max = 30, step = 0.5, format = (v) => v, compact = false }) {
  const shown = requested ?? value;
  const change = (d) => {
    const v = Math.min(max, Math.max(min, Math.round((shown + d) / step) * step));
    onChange?.(v);
  };
  return (
    <div className={`stepper ${compact ? "is-compact" : ""}`}>
      <button type="button" aria-label="Lager" onClick={() => change(-step)} disabled={shown <= min}>
        <Minus size={compact ? 16 : 20} weight="bold" />
      </button>
      <span className={`stepper-value ${requested != null ? "is-pending" : ""}`}>{format(shown)}</span>
      <button type="button" aria-label="Hoger" onClick={() => change(step)} disabled={shown >= max}>
        <Plus size={compact ? 16 : 20} weight="bold" />
      </button>
    </div>
  );
}
