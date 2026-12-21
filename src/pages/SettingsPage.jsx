import { useEffect, useState } from "react";
import { ArrowCounterClockwise, CaretRight, ClipboardText, CloudSun, Gear, House, Info, PaintBrush, Plus, User, UserCircle, Users } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import SortableList from "../components/SortableList/SortableList.jsx";
import Switch from "../components/controls/Switch/Switch.jsx";
import Select from "../components/controls/Select/Select.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { navigateTo, useNavigate } from "../hass/navigation.js";
import { entitiesIn, entityName } from "../hass/selectors.js";
import { iconById } from "../icons/index.js";
import { save, resetSettings, useSettings } from "../settings/store.js";
import { addTab, tabsFrom, setTabOrder } from "../settings/layout.js";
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
  const { values } = useSettings();
  const tabs = tabsFrom(values);
  const people = entitiesIn(hass, "person");
  return (
    <SettingsScreen title="Instellingen" subtitle="Geldt voor iedereen in huis" backTo="/">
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
          { icon: PaintBrush, tone: "indigo", label: "Weergave", value: "Achtergrond, tabbalk", onClick: () => navigate(settingsPath("appearance")) },
          { icon: ClipboardText, tone: "gray", label: "Back-up", value: "Bewaren, terugzetten", onClick: () => navigate(settingsPath("backup")) },
        ]} />
      </Section>

      <Section title="Begroeting" note="Wat er bovenaan het startscherm staat.">
        <ListGroup
          rows={[
            {
              icon: CloudSun, tone: "blue", label: "Weer",
              value: (
                <Select label="Weer" value={values.weather} onChange={(v) => save(hass, (w) => ({ ...w, weather: v }))}
                  options={[{ value: null, label: "Automatisch" }, ...entitiesIn(hass, "weather").map((e) => ({ value: e.entity_id, label: entityName(e) }))]} />
              ),
            },
            ...people.map((p) => ({
              icon: User, tone: "orange", label: entityName(p),
              value: (
                <Switch
                  checked={!values.hiddenPeople.includes(p.entity_id)}
                  label={`${entityName(p)} tonen`}
                  onChange={(on) =>
                    save(hass, (w) => ({
                      ...w,
                      hiddenPeople: on ? w.hiddenPeople.filter((x) => x !== p.entity_id) : [...w.hiddenPeople, p.entity_id],
                    }))
                  }
                />
              ),
            })),
          ]}
        />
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

      <Section note="Wijzigingen worden meteen in Home Assistant bewaard. Herstellen gooit je eigen indeling weg; je begint dan met één leeg tabblad.">
        <DangerButton icon={ArrowCounterClockwise} label="Startindeling herstellen" confirmLabel="Tik nogmaals om alles te herstellen" onClick={() => resetSettings(hass)} />
      </Section>
    </SettingsScreen>
  );
}
