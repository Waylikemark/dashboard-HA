import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { GearSix, WarningCircle } from "@phosphor-icons/react";
import TopBar from "../components/TopBar/TopBar.jsx";
import Background, { colorOfTab } from "../components/Background/Background.jsx";
import TabBar from "../components/TabBar/TabBar.jsx";
import { useGlassRefresh } from "../components/Glass/useGlassRefresh.js";
import Group from "../components/Group/Group.jsx";
import SidebarButton from "../components/SidebarButton/SidebarButton.jsx";
import GlassButton from "../components/GlassButton/GlassButton.jsx";
import { useHass } from "../hass/HassContext.jsx";
import { useNavigate, useRoute } from "../hass/navigation.js";
import { dateText, greetingFor, useNow } from "../hass/useNow.js";
import { WEATHER_TEXT, entitiesIn, formatNumber, isAlarm, entityName, statusText, firstName, weather } from "../hass/selectors.js";
import { iconById, weatherIcon } from "../icons/index.js";
import { tileEntities, tabsFrom } from "../settings/layout.js";
import { useSettings } from "../settings/store.js";

const tabPath = (tabs, id) => (id === tabs[0].id ? "" : `/tab/${encodeURIComponent(id)}`);

// The dashboard: all tabs next to each other, with the tab bar below. Switch by tapping or swiping.
// The first tab is the start screen and has the greeting.
export default function TabsPage() {
  const { hass } = useHass();
  const navigate = useNavigate();
  const { segments } = useRoute();
  const { values } = useSettings();
  const tabs = tabsFrom(values);
  const isAdmin = hass.user?.is_admin === true;

  // Below a settings screen the last selected tab stays in place.
  const inView = segments[0] !== "settings";
  const last = useRef(tabs[0].id);
  if (inView) last.current = segments[0] === "tab" ? segments[1] : tabs[0].id;
  const index = Math.max(0, tabs.findIndex((t) => t.id === last.current));
  const active = tabs[index];

  const root = useRef(null);
  const track = useRef(null);
  const swipedTo = useRef(null); // index we already swiped to: do not scroll again
  const selfScrolling = useRef(false); // are we scrolling ourselves (after a tap)?
  const width = useRef(0);
  const timer = useRef();
  const [scrolled, setScrolled] = useState({});

  // The glass (tab bar, buttons at the top) must follow the color behind it when you switch tabs or change the background.
  useGlassRefresh(root, `${colorOfTab(active, index)}|${values.appearance.background}`);

  const goTo = (id) => navigate(tabPath(tabs, id), { replace: true });

  useLayoutEffect(() => {
    const el = track.current;
    if (swipedTo.current === index) {
      swipedTo.current = null;
      return;
    }
    swipedTo.current = null;
    const target = index * el.clientWidth;
    const distance = Math.abs(el.scrollLeft - target);
    if (distance < 2) return;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    selfScrolling.current = true;
    // Neighbor: slide. Further away: jump, otherwise all tabs in between flash by.
    el.scrollTo({ left: target, behavior: width.current && !reducedMotion && distance <= el.clientWidth * 1.1 ? "smooth" : "instant" });
  }, [index, tabs.length]);

  // Different screen width (rotation, sidebar open): stay on the same tab.
  const currentIndex = useRef(index);
  currentIndex.current = index;
  useEffect(() => {
    const el = track.current;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width.current) return;
      width.current = el.clientWidth;
      selfScrolling.current = true;
      el.scrollTo({ left: currentIndex.current * el.clientWidth, behavior: "instant" });
      clearTimeout(timer.current);
      timer.current = setTimeout(() => (selfScrolling.current = false), 150);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimeout(timer.current);
    };
  }, []);

  const onScroll = (ev) => {
    const el = ev.currentTarget;
    if (ev.target !== el) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => (selfScrolling.current = false), 120);
    if (selfScrolling.current || !inView || el.clientWidth !== width.current) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i === index || !tabs[i]) return;
    swipedTo.current = i;
    goTo(tabs[i].id);
  };

  return (
    <div className="tabs" ref={root}>
      <Background choice={values.appearance.background} tabColor={colorOfTab(active, index)} />
      <TopBar
        title={active.name}
        compact={Boolean(scrolled[active.id])}
        leading={isAdmin && <SidebarButton />}
        trailing={isAdmin && <GlassButton icon={GearSix} label="Instellingen" onClick={() => navigate("/settings")} />}
      />
      <div className="tabs-track" ref={track} onScroll={onScroll}>
        {tabs.map((tab, i) => (
          <main
            key={tab.id}
            className="tabs-page"
            aria-label={tab.name}
            inert={i === index ? undefined : ""}
            onScroll={(ev) => {
              const isScrolled = ev.currentTarget.scrollTop > 48;
              if (Boolean(scrolled[tab.id]) !== isScrolled) setScrolled((g) => ({ ...g, [tab.id]: isScrolled }));
            }}
          >
            <div className="tabs-content">
              {i === 0 ? <Greeting tabs={tabs} /> : <header className="page-hero"><h1>{tab.name}</h1></header>}
              {tab.groups.length ? (
                <div className="tabs-groups">{tab.groups.map((g) => <Group key={g.id} group={g} />)}</div>
              ) : (
                <p className="tabs-empty">Dit tabblad is nog leeg. {isAdmin && "Voeg iets toe via het tandwiel rechtsboven."}</p>
              )}
            </div>
          </main>
        ))}
      </div>
      <TabBar glass={values.appearance.glass} tabs={tabs.map((t) => ({ id: t.id, label: t.name, icon: iconById(t.icon) ?? iconById("squares") }))} active={active.id} onSelect={goTo} />
    </div>
  );
}

// Heading of the start screen: greeting, date and weather, who is home and, only when there is one, an alarm.
function Greeting({ tabs }) {
  const { hass } = useHass();
  const { values } = useSettings();
  const now = useNow();
  const w = weather(hass, values.weather);
  const WeatherIcon = w && weatherIcon(w.state);
  const people = entitiesIn(hass, "person").filter((p) => !values.hiddenPeople.includes(p.entity_id));
  // Sensors that are on any of the tabs, with the name of that tab.
  const tabOf = new Map(tabs.flatMap((t) => t.groups.flatMap((g) => g.tiles.flatMap(tileEntities).map((id) => [id, t.name]))));
  const alarms = [...tabOf.keys()].map((id) => hass.states[id]).filter((e) => e && isAlarm(e));
  const who = firstName(hass);
  return (
    <header className="page-hero greeting">
      <h1>{greetingFor(now)}{who && `, ${who}`}</h1>
      <p className="greeting-date">
        <span>{dateText(now)}</span>
        {w && w.state !== "unavailable" && (
          <span><WeatherIcon size={18} weight="fill" /> {formatNumber(w.attributes.temperature, 0)}° {WEATHER_TEXT[w.state] ?? ""}</span>
        )}
      </p>
      {people.length > 0 && (
        <ul className="people">
          {people.map((p) => (
            <li key={p.entity_id} className={p.state === "home" ? "is-home" : ""}>
              {p.attributes.entity_picture ? <img src={p.attributes.entity_picture} alt="" /> : <b aria-hidden>{entityName(p)[0]}</b>}
              <span>{entityName(p)}</span>
              <small>{statusText(hass, p)}</small>
            </li>
          ))}
        </ul>
      )}
      {alarms.map((e) => (
        <div key={e.entity_id} className="alarm" role="alert">
          <WarningCircle size={26} weight="fill" /> <span><b>{statusText(hass, e)}</b> {entityName(e)} · {tabOf.get(e.entity_id)}</span>
        </div>
      ))}
    </header>
  );
}
