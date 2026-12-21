import { Copy, Eye, TextAa } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useGoBack, useNavigate } from "../hass/navigation.js";
import { setPreview, useSettings } from "../settings/store.js";
import { addView, assignedTo, removeView, renameView } from "../settings/views.js";
import { DangerButton, FieldRow, SettingsScreen, settingsPath } from "./parts.jsx";

// Gear › views › one view: name, look at it, copy, remove.
export default function SettingsViewPage({ viewId }) {
  const { hass } = useHass();
  const navigate = useNavigate();
  const back = useGoBack(settingsPath("views"));
  const { all } = useSettings();
  const own = assignedTo(all, hass.user?.id);
  // To the dashboard with this view; your own view is simply your own view again (no preview).
  const look = () => {
    setPreview(viewId === own ? null : viewId);
    navigate("/");
  };
  const view = all.views.find((v) => v.id === viewId);
  return (
    <SettingsScreen title={view?.name} subtitle="Weergave" backTo={settingsPath("views")} exists={Boolean(view)}>
      {view && (
        <>
          <Section title="Naam">
            <FieldRow icon={TextAa} label="Naam" value={view.name} placeholder="Naam" onChange={(t) => t && renameView(hass, viewId, t)} />
          </Section>
          <Section
            title="Bekijken"
            note="Je gaat naar het dashboard met deze weergave. Wat je daarna in de instellingen wijzigt, geldt voor de weergave die je bekijkt. Na opnieuw openen zie je weer je eigen weergave."
          >
            <ListGroup rows={[{ icon: Eye, tone: "blue", label: "Bekijk deze weergave", onClick: look }]} />
          </Section>
          <Section>
            <ListGroup rows={[{ icon: Copy, tone: "green", label: "Kopie maken", onClick: () => navigate(settingsPath("views", addView(hass, viewId))) }]} />
          </Section>
          {all.views.length > 1 && (
            <Section note="Wie deze weergave had, ziet daarna de eerste weergave. De apparaten zelf blijven gewoon in Home Assistant bestaan.">
              <DangerButton
                label="Weergave verwijderen"
                confirmLabel={`Tik nogmaals om ${view.name} te verwijderen`}
                onClick={() => {
                  back();
                  removeView(hass, viewId);
                }}
              />
            </Section>
          )}
        </>
      )}
    </SettingsScreen>
  );
}
