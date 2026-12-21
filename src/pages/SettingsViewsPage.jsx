import { useEffect, useState } from "react";
import { Browsers, Eye, Plus, UserCircle } from "@phosphor-icons/react";
import Glass from "../components/Glass/Glass.jsx";
import Section from "../components/Section/Section.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import Select from "../components/controls/Select/Select.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useNavigate } from "../hass/navigation.js";
import { setPreview, useSettings } from "../settings/store.js";
import { addView, assignView, assignedTo, loadUsers } from "../settings/views.js";
import DefaultPanelSection from "./DefaultPanelSection.jsx";
import { RowIcon, SettingsScreen, settingsPath } from "./parts.jsx";

// Who sees which view: one row per Home Assistant account (a wall tablet usually has its own).
function Assignments() {
  const { hass } = useHass();
  const { all } = useSettings();
  const [users, setUsers] = useState(undefined); // undefined: loading, null: Home Assistant refused
  useEffect(() => {
    let current = true;
    loadUsers(hass).then((u) => current && setUsers(u));
    return () => {
      current = false;
    };
  }, [hass.connection]);
  const options = all.views.map((v) => ({ value: v.id, label: v.name }));
  return (
    <Section
      title="Weergave per account"
      note={
        users === null
          ? "De accounts van Home Assistant ophalen lukt niet. Dat mogen alleen beheerders."
          : "Welke indeling een account in dit dashboard ziet, ook een account van een muurtablet. Wie niets kreeg, ziet de eerste weergave. Waar Home Assistant mee opent, staat hieronder bij de startpagina."
      }
    >
      {users?.length > 0 && (
        <Glass className="list-group">
          {users.map((u) => (
            <div key={u.id} className="list-row">
              <RowIcon icon={UserCircle} tone="orange" />
              <span className="list-row-label">{u.name}</span>
              <Select label={u.name} value={assignedTo(all, u.id)} options={options} onChange={(id) => id && assignView(hass, u.id, id)} />
            </div>
          ))}
        </Glass>
      )}
    </Section>
  );
}

// Gear › views: separate layouts (tabs, tiles, appearance) for different screens, such as a phone and a tablet.
export default function SettingsViewsPage() {
  const { hass } = useHass();
  const navigate = useNavigate();
  const { all, viewId, preview, values } = useSettings();
  const own = all.views.find((v) => v.id === assignedTo(all, hass.user?.id));
  return (
    <SettingsScreen title="Weergaven" subtitle="Indelingen en startpagina" backTo="/settings">
      {preview && own && own.id !== viewId && (
        <Section note={`Je bekijkt nu ${values.name}, om hem aan te passen. Jouw eigen weergave is ${own.name}: die zie je weer na opnieuw openen, of met deze knop.`}>
          <ListGroup rows={[{ icon: Eye, tone: "orange", label: `Terug naar ${own.name}`, value: "Jouw weergave", onClick: () => { setPreview(null); navigate("/"); } }]} />
        </Section>
      )}
      <Section title="Weergaven" note="Elke weergave heeft eigen tabbladen, tegels en uiterlijk. Tik om te bekijken, te hernoemen of te kopiëren.">
        <ListGroup
          rows={[
            ...all.views.map((v) => ({
              icon: Browsers, tone: "indigo", label: v.name, value: v.id === viewId ? "Je ziet deze" : undefined,
              onClick: () => navigate(settingsPath("views", v.id)),
            })),
            { icon: Plus, tone: "green", label: "Weergave toevoegen", value: "Kopie van deze", onClick: () => navigate(settingsPath("views", addView(hass, viewId))) },
          ]}
        />
      </Section>
      <Assignments />
      <DefaultPanelSection />
    </SettingsScreen>
  );
}
