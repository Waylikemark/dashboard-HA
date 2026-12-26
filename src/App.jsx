import { useLayoutEffect } from "react";
import { IconContext } from "@phosphor-icons/react";
import { navigateTo, useGoBack, useRoute } from "./hass/navigation.js";
import TabsPage from "./pages/TabsPage.jsx";
import SettingsPage from "./pages/SettingsPage.jsx";
import SettingsAppearancePage from "./pages/SettingsAppearancePage.jsx";
import SettingsBackupPage from "./pages/SettingsBackupPage.jsx";
import SettingsViewsPage from "./pages/SettingsViewsPage.jsx";
import SettingsViewPage from "./pages/SettingsViewPage.jsx";
import SettingsTabPage from "./pages/SettingsTabPage.jsx";
import SettingsHeaderPage from "./pages/SettingsHeaderPage.jsx";
import SettingsHeaderItemPage from "./pages/SettingsHeaderItemPage.jsx";
import SettingsGroupPage from "./pages/SettingsGroupPage.jsx";
import SettingsTilePage from "./pages/SettingsTilePage.jsx";
import AddPage, { PickLook } from "./pages/AddPage.jsx";
import { PickMembers, PickCondition, PickHeader } from "./pages/PickPage.jsx";
import ProblemPage from "./pages/ProblemPage.jsx";
import Guard from "./components/Guard/Guard.jsx";
import PageStack from "./components/PageStack/PageStack.jsx";
import { DetailProvider } from "./components/Detail/Detail.jsx";
import { useHass } from "./hass/HassContext.jsx";
import { useSettings, useSettingsSync } from "./settings/store.js";
import { useStartPage } from "./settings/defaultPanel.js";
import css from "./styles/index.js";
import { useColorMode } from "./hass/useColorMode.js";
import { resetEdges, setEdges } from "./hass/edges.js";

// Addresses:
//   /                                       first tab
//   /tab/<id>                               another tab
//   /settings                               the gear
//   /settings/appearance                    light/dark, background, tab bar
//   /settings/backup                        keep or restore the layout
//   /settings/views                         views (a layout per screen) and who sees which
//   /settings/views/<id>                    one view: name, look at it, copy, remove
//   /settings/<tab>                         tab: name, icon, groups
//   /settings/<tab>/header                  subtitle and badges of the tab
//   /settings/<tab>/header/subtitle         pick entities for the subtitle (or /badges)
//   /settings/<tab>/header/subtitle/<item>  one entity there: name, text, icon, remove
//   /settings/<tab>/<group>                 group: name, tiles
//   /settings/<tab>/<group>/new             add something: a device, a title, a block
//   /settings/<tab>/<group>/new/<entity>    how should this device look?
//   /settings/<tab>/<group>/<tile>          tile: name, icon, options
//   /settings/<tab>/<group>/<tile>/condition pick a condition
//   /settings/<tab>/<group>/<tile>/members  pick the cards of a bundle
function choosePage([first, tab, group, tile, sub]) {
  if (first !== "settings") return <TabsPage />;
  const ids = { tabId: tab, groupId: group, tileId: tile };
  if (tab === "appearance") return <SettingsAppearancePage />;
  if (tab === "backup") return <SettingsBackupPage />;
  if (tab === "views") return group ? <SettingsViewPage viewId={group} /> : <SettingsViewsPage />;
  if (group === "header" && sub) return <SettingsHeaderItemPage tabId={tab} kind={tile} itemId={sub} />;
  if (group === "header") return tile ? <PickHeader tabId={tab} kind={tile} /> : <SettingsHeaderPage tabId={tab} />;
  if (tile === "new") return sub ? <PickLook {...ids} entityId={sub} /> : <AddPage {...ids} />;
  if (sub === "members") return <PickMembers {...ids} />;
  if (sub) return <PickCondition {...ids} />;
  if (tile) return <SettingsTilePage {...ids} />;
  if (group) return <SettingsGroupPage {...ids} />;
  if (tab) return <SettingsTabPage {...ids} />;
  return <SettingsPage />;
}

export default function App() {
  const { hass, element, panel } = useHass();
  const { segments } = useRoute();
  const goBack = useGoBack();
  useSettingsSync(hass);
  const { known, values } = useSettings();
  const inSettings = segments[0] === "settings";
  const leaving = useStartPage(hass, panel?.url_path ?? "rura-dash", (path) => navigateTo(`/${path}`, { replace: true }));

  // Light or dark, also for the edges of Home Assistant around it (see hass/edges.js).
  const mode = useColorMode(values.appearance.mode);
  useLayoutEffect(() => {
    element.dataset.mode = mode;
    setEdges(mode);
  }, [element, mode]);
  useLayoutEffect(() => resetEdges, []);

  return (
    <IconContext.Provider value={{ size: 24, weight: "regular" }}>
      <style>{css}</style>
      <div className="app" lang="nl">
        <div className="wallpaper" aria-hidden />
        {/* Show nothing until the settings have arrived, otherwise the layout jumps. Also nothing on the way to another dashboard. */}
        {known && !leaving && (
          <DetailProvider>
            {/* All tabs together are one page; settings screens slide over it. */}
            <PageStack
              pageKey={inSettings ? segments.join("/") : "tabs"}
              depth={inSettings ? segments.length : 0}
              onBack={(previous) => goBack(previous === "tabs" ? "/" : `/${previous}`)}
            >
              <Guard name="the page" watch={[values]} fallback={({ retry }) => <ProblemPage settings={inSettings} retry={retry} />}>
                {choosePage(segments)}
              </Guard>
            </PageStack>
          </DetailProvider>
        )}
      </div>
    </IconContext.Provider>
  );
}
