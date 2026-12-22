// On and off as two buttons, as in Home Assistant: for a device whose state is unknown, or only assumed because it never reports back.
// Both always work. What Home Assistant assumes is colored; unknown colors neither.
export default function OnOffButtons({ on, label, pending, color = "blue", onChoose }) {
  return (
    <div className={`detail-buttons on-off ${pending ? "is-pending" : ""}`} role="group" aria-label={label} style={{ "--color": `var(--${color})` }}>
      <button type="button" aria-pressed={on === true} onClick={() => onChoose(true)}>Aan</button>
      <button type="button" aria-pressed={on === false} onClick={() => onChoose(false)}>Uit</button>
    </div>
  );
}
