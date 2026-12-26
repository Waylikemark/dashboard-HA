import { useEffect, useState } from "react";
import { Browsers, Eye, House, Plus, UserCircle } from "@phosphor-icons/react";
import Glass from "../components/Glass/Glass.jsx";
import Section from "../components/Section/Section.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import Select from "../components/controls/Select/Select.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useNavigate } from "../hass/navigation.js";
import { setPreview, useSettings } from "../settings/store.js";
import { nativeDashboards, opensWithUs, openEveryoneWithUs } from "../settings/defaultPanel.js";
import { addView, assignNative, assignView, assignedTo, loadUsers } from "../settings/views.js";
import { RowIcon, SettingsScreen, settingsPath } from "./parts.jsx";

// What an account opens with: a view of this dashboard, or a dashboard of Home Assistant itself.
// One row per Home Assistant account (a wall tablet usually has its own).
const VIEW = "view:";
const NATIVE = "native:";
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
  const dashboards = nativeDashboards(hass);
  const optionsFor = (u) => {
    const chosen = all.start[u.id];
    const native = dashboards.filter((d) => u.admin || !d.adminOnly || d.path === chosen);
    return [
      ...all.views.map((v) => ({ value: VIEW + v.id, label: v.name, group: "Dit dashboard" })),
      ...native.map((d) => ({ value: NATIVE + d.path, label: d.title, group: "Home Assistant" })),
      ...(chosen && !native.some((d) => d.path === chosen) ? [{ value: NATIVE + chosen, label: `${chosen} (niet gevonden)`, group: "Home Assistant" }] : []),
    ];
  };
  const choose = (u, value) =>
    value.startsWith(NATIVE) ? assignNative(hass, u.id, value.slice(NATIVE.length)) : assignView(hass, u.id, value.slice(VIEW.length));
  return (
    <>
      <OpenWithUs />
      <Section
        title="Wie ziet wat"
        note={
          users === null
            ? "De accounts van Home Assistant ophalen lukt niet. Dat mogen alleen beheerders."
            : "Kies per account een weergave van dit dashboard of een dashboard van Home Assistant. Een scherm dat al open staat wisselt meestal meteen, anders de volgende keer dat Home Assistant opent. " +
              "Heeft een account in Profiel zelf een dashboard gekozen, dan gaat dat voor: zet het daar op Automatisch."
        }
      >
        {users?.length > 0 && (
          <Glass className="list-group">
            {users.map((u) => (
              <div key={u.id} className="list-row">
                <RowIcon icon={UserCircle} tone="orange" />
                <span className="list-row-label">{u.name}</span>
                <Select
                  label={u.name} options={optionsFor(u)} onChange={(value) => choose(u, value)}
                  value={all.start[u.id] ? NATIVE + all.start[u.id] : VIEW + assignedTo(all, u.id)}
                />
              </div>
            ))}
          </Glass>
        )}
      </Section>
    </>
  );
}

// The choices per account only work when Home Assistant opens with this dashboard. Is that not so, then offer it here.
function OpenWithUs() {
  const { hass, panel } = useHass();
  const [failed, setFailed] = useState(false);
  const path = panel?.url_path ?? "rura-dash";
  if (opensWithUs(hass, path)) return null;
  const turnOn = () => {
    setFailed(false);
    openEveryoneWithUs(hass, path).catch((err) => {
      console.error("Setting the default page failed", err);
      setFailed(true);
    });
  };
  return (
    <Section
      note={
        failed
          ? "Dat is niet gelukt. Probeer het nog eens."
          : "Home Assistant opent nu nog met iets anders. Zet dit één keer aan, anders werken de keuzes hieronder pas als iemand dit dashboard zelf opent."
      }
    >
      <ListGroup rows={[{ icon: House, tone: "blue", label: "Open Home Assistant met dit dashboard", onClick: turnOn }]} />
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
    <SettingsScreen title="Weergaven" subtitle="Indelingen, en wie wat ziet" backTo="/settings">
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
    </SettingsScreen>
  );
}
