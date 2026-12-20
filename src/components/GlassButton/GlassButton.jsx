import Glass from "../Glass/Glass.jsx";

// Round glass button, like the ones in the iOS 26 navigation bar.
// Pass an icon (Phosphor component) or your own content (such as initials).
export default function GlassButton({ icon: Icon, label, onClick, children }) {
  return (
    <Glass as="button" className="glass-button" onClick={onClick} aria-label={label} title={label}>
      {Icon ? <Icon size={22} weight="bold" /> : children}
    </Glass>
  );
}
