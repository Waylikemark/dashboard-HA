import { CaretUpDown } from "@phosphor-icons/react";

// Pick list that opens the system picker on iOS. Value null = the first option without a value.
// options: [{ value, label }]
export default function Select({ value, options, onChange, label }) {
  return (
    <span className="select">
      <select
        aria-label={label}
        value={value ?? ""}
        onChange={(ev) => onChange(ev.target.value === "" ? null : ev.target.value)}
      >
        {options.map((o) => (
          <option key={o.value ?? ""} value={o.value ?? ""}>
            {o.label}
          </option>
        ))}
      </select>
      <CaretUpDown size={14} weight="bold" aria-hidden />
    </span>
  );
}
