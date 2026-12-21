import { useEffect, useState } from "react";
import { House, Users } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import Switch from "../components/controls/Switch/Switch.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { isDefaultPanel, setDefaultPanel } from "../settings/defaultPanel.js";

// Which page Home Assistant opens with: this dashboard or Home. Not the same as the view (layout) an account sees
// inside this dashboard: that is chosen per account above it. Home Assistant only lets an account set this for
// itself ("Alleen voor mij") or an administrator for everyone, never for one other account.
export default function DefaultPanelSection() {
  const { hass, panel } = useHass();
  const path = panel?.url_path ?? "calm";
  // Requested but not confirmed by Home Assistant yet; the switch itself shows the real state.
  const [busy, setBusy] = useState({});
  const real = { me: isDefaultPanel(hass, path, false), everyone: isDefaultPanel(hass, path, true) };
  useEffect(() => {
    setBusy((b) => {
      const remaining = Object.fromEntries(Object.entries(b).filter(([k, v]) => v !== real[k]));
      return Object.keys(remaining).length === Object.keys(b).length ? b : remaining;
    });
  }, [real.me, real.everyone]);
  const row = (forEveryone, icon, tone, label) => {
    const key = forEveryone ? "everyone" : "me";
    return {
      icon, tone, label,
      value: (
        <Switch
          checked={real[key]}
          pending={busy[key] !== undefined}
          label={`Startpagina ${label.toLowerCase()}`}
          onChange={(on) => {
            setBusy((b) => ({ ...b, [key]: on }));
            setDefaultPanel(hass, path, forEveryone, on)
              .catch((err) => {
                console.error("Setting the default page failed", err);
                setBusy(({ [key]: _removed, ...b }) => b);
              });
          }}
        />
      ),
    };
  };
  const admin = hass.user?.is_admin === true;
  return (
    <Section
      title="Startpagina van Home Assistant"
      note={
        "Aan: Home Assistant opent met dit dashboard in plaats van Home, ook in de app op je telefoon. Uit: Home Assistant opent met Home. " +
        "Dit gaat dus alleen over waar Home Assistant mee opent. Welke weergave je daarna ziet, stel je hierboven in. " +
        "Wie in Profiel zelf een startpagina koos, houdt die." +
        (admin ? " Voor één ander account, zoals de tablet, kun je dit hier niet instellen: dat account kiest het zelf in Profiel." : "")
      }
    >
      <ListGroup
        rows={[
          row(false, House, "blue", "Alleen voor mij"),
          ...(admin ? [row(true, Users, "orange", "Voor alle accounts")] : []),
        ]}
      />
    </Section>
  );
}
