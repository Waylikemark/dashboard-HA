import { SquaresFour, TextAa } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import Segmented from "../components/controls/Segmented/Segmented.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useGoBack, useNavigate } from "../hass/navigation.js";
import { removeTile, splitAtHeading, updateTile, withOption } from "../settings/layout.js";
import { DangerButton, FieldRow, SettingsScreen, settingsPath } from "./parts.jsx";

// Gear › tab › group › a title between the tiles: text, title or subtitle, remove.
export default function SettingsHeadingPage({ heading, ids: { tabId, groupId, tileId } }) {
  const { hass } = useHass();
  const back = useGoBack(settingsPath(tabId, groupId));
  const navigate = useNavigate();
  const kind = heading.sub ? "Ondertitel" : "Titel";
  return (
    <SettingsScreen title={heading.heading || kind} subtitle={kind} backTo={settingsPath(tabId, groupId)}>
      <Section title="Tekst">
        <FieldRow icon={TextAa} label="Tekst" value={heading.heading} placeholder={kind} onChange={(t) => updateTile(hass, tabId, groupId, tileId, (x) => ({ ...x, heading: t }))} />
      </Section>
      <Section title="Soort" note="Een titel is even groot als de naam van een groep, een ondertitel is kleiner. Zijn alle tegels eronder verborgen, dan verdwijnt hij ook.">
        <Segmented
          label="Soort" value={heading.sub ? "sub" : "title"} options={[{ value: "title", label: "Titel" }, { value: "sub", label: "Ondertitel" }]}
          onChange={(v) => updateTile(hass, tabId, groupId, tileId, (x) => withOption(x, "sub", v === "sub"))}
        />
      </Section>
      <Section title="Splitsen" note="Deze titel en de tegels eronder worden een losse groep. Op een breed scherm komt die ernaast te staan.">
        <ListGroup
          rows={[{
            icon: SquaresFour, tone: "indigo", label: "Eigen groep maken",
            // Straight to the new group, so you see where the tiles went.
            onClick: () => navigate(settingsPath(tabId, splitAtHeading(hass, tabId, groupId, tileId)), { replace: true }),
          }]}
        />
      </Section>
      <Section note="De tegels eronder blijven staan.">
        <DangerButton
          label={`${kind} weghalen`}
          onClick={() => {
            back();
            removeTile(hass, tabId, groupId, tileId);
          }}
        />
      </Section>
    </SettingsScreen>
  );
}
