// A block with a heading. action: optional button to the right of the heading.
// note: small explanation below the block (as in the iOS Settings app).
export default function Section({ title, action, note, children }) {
  return (
    <section className="section">
      {(title || action) && (
        <div className="section-head">
          <h2>{title}</h2>
          {action}
        </div>
      )}
      {children}
      {note && <p className="section-note">{note}</p>}
    </section>
  );
}
