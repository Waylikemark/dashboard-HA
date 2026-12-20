import { CaretRight } from "@phosphor-icons/react";
import Glass from "../Glass/Glass.jsx";

// List in the style of the iOS Settings app ("inset grouped").
// rows: [{ icon, tone, label, value, onClick }]
export default function ListGroup({ rows }) {
  return (
    <Glass className="list-group">
      {rows.map(({ icon: Icon, tone = "blue", label, value, onClick }) => {
        const Tag = onClick ? "button" : "div";
        return (
          <Tag key={label} className="list-row" onClick={onClick}>
            {Icon && (
              <span className="list-row-icon" style={{ background: `var(--${tone})` }}>
                <Icon size={18} weight="fill" />
              </span>
            )}
            <span className="list-row-label">{label}</span>
            {value && <span className="list-row-value">{value}</span>}
            {onClick && <CaretRight size={14} weight="bold" className="list-row-chevron" />}
          </Tag>
        );
      })}
    </Glass>
  );
}
