import { CaretLeft, GearSix } from "@phosphor-icons/react";
import GlassButton from "../components/GlassButton/GlassButton.jsx";
import Page from "../components/Page/Page.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useNavigate } from "../hass/navigation.js";

// Instead of a page that could not be drawn. From the dashboard you can still reach the settings, and from there the dashboard.
export default function ProblemPage({ settings, retry }) {
  const { hass } = useHass();
  const navigate = useNavigate();
  return (
    <Page
      title={settings ? "Instellingen" : "Dashboard"} className="settings"
      leading={settings && <GlassButton icon={CaretLeft} label="Naar het dashboard" onClick={() => navigate("")} />}
      trailing={!settings && hass.user?.is_admin === true && <GlassButton icon={GearSix} label="Instellingen" onClick={() => navigate("/settings")} />}
    >
      <div className="guard-page" role="alert">
        <p>Deze pagina kan niet getoond worden.</p>
        <button type="button" onClick={retry}>Probeer opnieuw</button>
      </div>
    </Page>
  );
}
