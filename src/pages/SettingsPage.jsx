import { ArrowCounterClockwise, Browsers, CaretRight, ClipboardText, Gear, Info, PaintBrush, Plus, UserCircle } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import SortableList from "../components/SortableList/SortableList.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { navigateTo, useNavigate } from "../hass/navigation.js";
import { iconById } from "../icons/index.js";
import { resetSettings, setPreview, useSettings } from "../settings/store.js";
import { addTab, tabsFrom, setTabOrder } from "../settings/layout.js";
import { VERSION } from "../version.js";
import { assignedTo } from "../settings/views.js";
import { DangerButton, SettingsScreen, RowIcon, settingsPath } from "./parts.jsx";

// The gear in the top right. Administrators only; applies to everyone in the house.
export default function SettingsPage() {
  const { hass } = useHass();
  const navigate = useNavigate();
  const { values, all, preview } = useSettings();
  const tabs = tabsFrom(values);
  const several = all.views.length > 1;
  const own = all.views.find((v) => v.id === assignedTo(all, hass.user?.id));
  return (
    <SettingsScreen title="Instellingen" subtitle={several ? `Weergave: ${values.name}` : "Geldt voor iedereen in huis"} backTo="/">
      {preview && own && own.id !== values.id && (
        <Section note={`Je bekijkt nu ${values.name}, om hem aan te passen. Jouw eigen weergave is ${own.name}.`}>
          <ListGroup rows={[{ icon: Browsers, tone: "orange", label: `Terug naar ${own.name}`, value: "Jouw weergave", onClick: () => { setPreview(null); navigate("/"); } }]} />
        </Section>
      )}
      <Section title="Tabbladen" note="Tik om de inhoud aan te passen. Sleep aan het greepje voor de volgorde. Het bovenste tabblad is het startscherm.">
        <SortableList
          items={tabs.map((t) => ({ ...t, label: t.name }))}
          onReorder={(ids) => setTabOrder(hass, ids)}
          onSelect={(t) => navigate(settingsPath(t.id))}
          renderRow={(t) => (
            <>
              <RowIcon icon={iconById(t.icon) ?? iconById("squares")} tone="blue" />
              <span className="list-row-label">{t.name}</span>
              <CaretRight size={14} weight="bold" className="list-row-chevron" />
            </>
          )}
        />
        <ListGroup rows={[{ icon: Plus, tone: "green", label: "Tabblad toevoegen", onClick: () => navigate(settingsPath(addTab(hass))) }]} />
      </Section>

      <Section>
        <ListGroup rows={[
          { icon: Browsers, tone: "teal", label: "Weergaven", value: several ? `${all.views.length} weergaves` : "Eén per scherm", onClick: () => navigate(settingsPath("views")) },
          { icon: PaintBrush, tone: "indigo", label: "Weergave", value: "Achtergrond, tabbalk", onClick: () => navigate(settingsPath("appearance")) },
          { icon: ClipboardText, tone: "gray", label: "Back-up", value: "Bewaren, terugzetten", onClick: () => navigate(settingsPath("backup")) },
        ]} />
      </Section>

      <Section title="Home Assistant">
        <ListGroup
          rows={[
            { icon: Gear, tone: "gray", label: "Instellingen van Home Assistant", onClick: () => navigateTo("/config") },
            { icon: UserCircle, tone: "orange", label: "Profiel", onClick: () => navigateTo("/profile") },
            { icon: Info, tone: "green", label: "Versie van dit dashboard", value: VERSION },
          ]}
        />
      </Section>

      <Section note="Wijzigingen worden meteen in Home Assistant bewaard. Herstellen gooit de indeling van deze weergave weg; je begint dan met één leeg tabblad. Andere weergaves blijven.">
        <DangerButton icon={ArrowCounterClockwise} label="Startindeling herstellen" confirmLabel="Tik nogmaals om alles te herstellen" onClick={() => resetSettings(hass)} />
      </Section>
    </SettingsScreen>
  );
}
