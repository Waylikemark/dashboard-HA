// Segmented control as in iOS, with a sliding indicator.
// requested: choice that is not confirmed yet; it pulses softly, the indicator stays at the real state.
// options: [{ value, label, icon }]
export default function Segmented({ options, value, requested, onChange, label, tabIndex }) {
  const index = options.findIndex((o) => o.value === value); // -1 = nothing selected
  return (
    <div className="segmented" role="radiogroup" aria-label={label} style={{ "--count": options.length, "--index": index }}>
      {index >= 0 && <span className="segmented-indicator" aria-hidden />}
      {options.map(({ value: v, label: l, name, icon: Icon }) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={v === value}
          aria-label={name}
          tabIndex={tabIndex}
          className={`${v === value ? "is-active" : ""} ${requested != null && v === requested ? "is-pending" : ""}`}
          onClick={() => onChange?.(v)}
        >
          {Icon && <Icon size={16} weight={v === value ? "fill" : "regular"} />}
          {l}
        </button>
      ))}
    </div>
  );
}
