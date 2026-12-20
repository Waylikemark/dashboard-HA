import { useEffect, useRef, useState } from "react";

// Text field for use in a list row (like the name of a room in Settings).
// onChange is only called when you are finished: on Done/Enter, when you tap elsewhere
// or when you leave the page. That way not every letter is saved separately.
export default function TextField({ value, onChange, placeholder, label, className = "" }) {
  const [text, setText] = useState(value ?? "");
  const last = useRef({ text, value, onChange });
  last.current = { text, value, onChange };

  // Someone else (or another device) changed the value: take it over.
  useEffect(() => setText(value ?? ""), [value]);

  const commit = () => {
    const { text: t, value: v, onChange: f } = last.current;
    if (t.trim() !== (v ?? "")) f(t.trim());
  };
  // Also save when you leave while still typing.
  useEffect(() => commit, []);

  return (
    <input
      className={`text-field ${className}`}
      type="text"
      aria-label={label}
      value={text}
      placeholder={placeholder}
      enterKeyHint="done"
      autoComplete="off"
      onChange={(ev) => setText(ev.target.value)}
      onBlur={commit}
      onKeyDown={(ev) => ev.key === "Enter" && ev.currentTarget.blur()}
    />
  );
}
