import { useEffect, useState } from "react";
import { ArrowCounterClockwise, Browsers, CaretRight, ClipboardText, Gear, House, Info, PaintBrush, Plus, UserCircle, Users } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import SortableList from "../components/SortableList/SortableList.jsx";
import Switch from "../components/controls/Switch/Switch.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { navigateTo, useNavigate } from "../hass/navigation.js";
import { iconById } from "../icons/index.js";
import { resetSettings, setPreview, useSettings } from "../settings/store.js";
import { addTab, tabsFrom, setTabOrder } from "../settings/layout.js";
import { assignedTo } from "../settings/views.js";
import { isDefaultPanel, setDefaultPanel } from "../settings/defaultPanel.js";
import { DangerButton, SettingsScreen, RowIcon, settingsPath } from "./parts.jsx";

// Which page Home Assistant opens with: this dashboard or Home. The setting for everyone is for administrators only.
function DefaultPanel() {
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
      title="Startpagina"
      note={
        admin
          ? "Home Assistant opent dan met dit dashboard in plaats van Home, ook in de app op je telefoon. Wie in Profiel zelf een startpagina koos, houdt die."
          : "Home Assistant opent dan met dit dashboard in plaats van Home, ook in de app op je telefoon."
      }
    >
      <ListGroup
        rows={[
          row(false, House, "blue", "Voor mij"),
          ...(admin ? [row(true, Users, "orange", "Voor iedereen")] : []),
        ]}
      />
    </Section>
  );
}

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

      <DefaultPanel />

      <Section title="Home Assistant">
        <ListGroup
          rows={[
            { icon: Gear, tone: "gray", label: "Instellingen van Home Assistant", onClick: () => navigateTo("/config") },
            { icon: UserCircle, tone: "orange", label: "Profiel", onClick: () => navigateTo("/profile") },
            { icon: Info, tone: "green", label: "Versie van dit dashboard", value: __VERSION__ },
          ]}
        />
      </Section>

      <Section note="Wijzigingen worden meteen in Home Assistant bewaard. Herstellen gooit de indeling van deze weergave weg; je begint dan met één leeg tabblad. Andere weergaves blijven.">
        <DangerButton icon={ArrowCounterClockwise} label="Startindeling herstellen" confirmLabel="Tik nogmaals om alles te herstellen" onClick={() => resetSettings(hass)} />
      </Section>
    </SettingsScreen>
  );
}
