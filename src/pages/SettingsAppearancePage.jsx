import { ChartLine, Drop } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import Glass from "../components/Glass/Glass.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import Background, { BACKGROUNDS } from "../components/Background/Background.jsx";
import Segmented from "../components/controls/Segmented/Segmented.jsx";
import Switch from "../components/controls/Switch/Switch.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { save, useSettings } from "../settings/store.js";
import { SettingsScreen } from "./parts.jsx";

// Gear › appearance: light or dark, background, the tab bar and the graphs.
export default function SettingsAppearancePage() {
  const { hass } = useHass();
  const { values, all } = useSettings();
  const { appearance } = values;
  const patch = (part) => save(hass, (w) => ({ ...w, appearance: { ...w.appearance, ...part } }));
  return (
    <SettingsScreen title="Weergave" subtitle={all.views.length > 1 ? `Weergave: ${values.name}` : "Geldt voor iedereen in huis"} backTo="/settings">
      <Section title="Licht of donker" note="Automatisch volgt Home Assistant, en die volgt normaal je toestel.">
        <Segmented
          label="Licht of donker" value={appearance.mode} onChange={(mode) => patch({ mode })}
          options={[{ value: "auto", label: "Automatisch" }, { value: "light", label: "Licht" }, { value: "dark", label: "Donker" }]}
        />
      </Section>
      <Section title="Achtergrond" note={appearance.background === "tab" ? "Elk tabblad heeft zijn eigen kleur. Die kies je bij het tabblad zelf." : undefined}>
        <div className="background-choices" role="radiogroup" aria-label="Achtergrond">
          {BACKGROUNDS.map((a) => (
            <button key={a.id} type="button" role="radio" aria-checked={appearance.background === a.id} onClick={() => patch({ background: a.id })}>
              <span className="background-swatch">
                {a.id === "tab"
                  ? ["orange", "blue", "green"].map((k) => <span key={k}><Background choice="tab" tabColor={k} /></span>)
                  : <Background choice={a.id} />}
              </span>
              {a.label}
            </button>
          ))}
        </div>
      </Section>
      <Section title="Tabbalk" note="Uit: een rustige, bijna dichte balk.">
        <ListGroup
          rows={[{ icon: Drop, tone: "blue", label: "Liquid glass", value: <Switch checked={appearance.glass} label="Liquid glass" onChange={(glass) => patch({ glass })} /> }]}
        />
      </Section>
      <Section title="Grafieken" note="De waarden links en de tijden onder een grafiek in het detailblad.">
        <ListGroup
          rows={[{ icon: ChartLine, tone: "indigo", label: "Labels tonen", value: <Switch checked={appearance.graphLabels} label="Labels bij grafieken tonen" onChange={(graphLabels) => patch({ graphLabels })} /> }]}
        />
      </Section>
    </SettingsScreen>
  );
}
