import { SidebarSimple } from "@phosphor-icons/react";
import GlassButton from "../GlassButton/GlassButton.jsx";
import { useHass, useOpenSidebar } from "../../hass/HassContext.jsx";

// Opens the Home Assistant sidebar. Only needed on a narrow screen
// (on a wide screen the sidebar is already there).
export default function SidebarButton() {
  const { narrow } = useHass();
  const openSidebar = useOpenSidebar();
  if (!narrow) return null;
  return <GlassButton icon={SidebarSimple} label="Menu van Home Assistant" onClick={openSidebar} />;
}
