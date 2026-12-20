import { Drop } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import Glass from "../components/Glass/Glass.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import Background, { BACKGROUNDS } from "../components/Background/Background.jsx";
import Segmented from "../components/controls/Segmented/Segmented.jsx";
import Switch from "../components/controls/Switch/Switch.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { save, useSettings } from "../settings/store.js";
import { SettingsScreen } from "./parts.jsx";

// Gear › appearance: light or dark, background and the tab bar.
export default function SettingsAppearancePage() {
  const { hass } = useHass();
  const { appearance } = useSettings().values;
  const patch = (part) => save(hass, (w) => ({ ...w, appearance: { ...w.appearance, ...part } }));
  return (
    <SettingsScreen title="Weergave" subtitle="Geldt voor iedereen in huis" backTo="/settings">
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
      <Section
        title="Tikken op een lamp of schakelaar"
        note={appearance.tap === "detail"
          ? "Tikken opent helderheid en kleur; tikken op het icoon of lang indrukken schakelt. Per tegel anders kan ook, bij Aanraken."
          : "Tikken schakelt; lang indrukken opent helderheid en kleur. Per tegel anders kan ook, bij Aanraken."}
      >
        <Segmented
          label="Tikken op een lamp of schakelaar" value={appearance.tap} onChange={(tap) => patch({ tap })}
          options={[{ value: "toggle", label: "Aan of uit" }, { value: "detail", label: "Bediening openen" }]}
        />
      </Section>
      <Section title="Tabbalk" note="Uit: een rustige, bijna dichte balk.">
        <ListGroup
          rows={[{ icon: Drop, tone: "blue", label: "Liquid glass", value: <Switch checked={appearance.glass} label="Liquid glass" onChange={(glass) => patch({ glass })} /> }]}
        />
      </Section>
    </SettingsScreen>
  );
}
