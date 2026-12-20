// On/off switch as in iOS. It only flips once the device has really switched; until then it
// pulses softly (pending).
export default function Switch({ checked, onChange, label, disabled, pending, tone = "green" }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`switch ${pending ? "is-pending" : ""}`}
      style={{ "--tone": `var(--${tone})` }}
      onClick={(ev) => {
        ev.stopPropagation();
        onChange?.(!checked);
      }}
    >
      <span className="switch-knob" />
    </button>
  );
}
