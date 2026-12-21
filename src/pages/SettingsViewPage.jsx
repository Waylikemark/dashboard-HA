import { Copy, Eye, TextAa } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useGoBack, useNavigate } from "../hass/navigation.js";
import { setPreview, useSettings } from "../settings/store.js";
import { addView, removeView, renameView } from "../settings/views.js";
import { DangerButton, FieldRow, SettingsScreen, settingsPath } from "./parts.jsx";

// Gear › views › one view: name, look at it, copy, remove.
export default function SettingsViewPage({ viewId }) {
  const { hass } = useHass();
  const navigate = useNavigate();
  const back = useGoBack(settingsPath("views"));
  const { all, viewId: shown } = useSettings();
  const view = all.views.find((v) => v.id === viewId);
  return (
    <SettingsScreen title={view?.name} subtitle="Weergave" backTo={settingsPath("views")} exists={Boolean(view)}>
      {view && (
        <>
          <Section title="Naam">
            <FieldRow icon={TextAa} label="Naam" value={view.name} placeholder="Naam" onChange={(t) => t && renameView(hass, viewId, t)} />
          </Section>
          <Section
            title="Aanpassen"
            note="Wat je in de instellingen wijzigt, geldt voor de weergave die je bekijkt. Na opnieuw openen zie je weer je eigen weergave."
          >
            <ListGroup
              rows={[
                shown === viewId
                  ? { icon: Eye, tone: "blue", label: "Je bekijkt deze weergave" }
                  : { icon: Eye, tone: "blue", label: "Deze weergave bekijken", onClick: () => setPreview(viewId) },
                { icon: Copy, tone: "green", label: "Kopie maken", onClick: () => navigate(settingsPath("views", addView(hass, viewId))) },
              ]}
            />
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
