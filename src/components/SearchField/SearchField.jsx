import { MagnifyingGlass, XCircle } from "@phosphor-icons/react";

// Search field as in iOS, with a clear button.
export default function SearchField({ value, onChange, placeholder = "Zoeken" }) {
  return (
    <label className="search-field">
      <MagnifyingGlass size={18} weight="bold" />
      <input type="search" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
      {value && (
        <button type="button" aria-label="Wissen" onClick={() => onChange("")}><XCircle size={18} weight="fill" /></button>
      )}
    </label>
  );
}
