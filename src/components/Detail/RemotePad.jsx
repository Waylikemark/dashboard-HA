import { useEffect, useRef, useState } from "react";
import { CaretDown, CaretLeft, CaretRight, CaretUp, House, Moon, PlayPause, Sun, ArrowLeft } from "@phosphor-icons/react";
import { useHass } from "../../hass/HassContext.jsx";
import { isUnavailable } from "../../hass/selectors.js";
import { configEntryOf, keyboardOf } from "../../hass/appletv.js";
import { sendRemote, sleepNow, typeText, wakeUp } from "../../hass/actions.js";
import "./RemotePad.css";

// Remote of a streaming box (Apple TV): wake/sleep, touch pad, back/home/play and typing.
// Only commands: the remote entity reports no state, so nothing here shows a state that Home Assistant has not reported.
export default function RemotePad({ e, remote }) {
  const { hass } = useHass();
  const unavailable = isUnavailable(remote);
  const [failed, setFailed] = useState(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  // A command that Home Assistant refuses turns the button red for a moment.
  const run = (key, promise) =>
    promise.then((ok) => {
      if (ok) return;
      setFailed(key);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setFailed(null), 1400);
    });
  const key = (command, label, icon, extra = {}) => ({ command, label, icon, ...extra });
  const press = (b) => (
    <button
      key={b.command + (b.hold ?? "")} type="button" aria-label={b.label} title={b.label} disabled={unavailable}
      className={`remote-key ${b.className ?? ""} ${failed === b.command ? "is-failed" : ""}`}
      onClick={() => run(b.command, sendRemote(hass, remote.entity_id, b.command, b))}
    >
      {b.icon}
    </button>
  );
  const size = 24;
  return (
    <div className="remote">
      <div className="detail-buttons">
        <button type="button" disabled={unavailable} className={failed === "wakeup" ? "is-failed" : ""} onClick={() => run("wakeup", wakeUp(hass, remote.entity_id))}>
          <Sun size={20} weight="bold" /> Wakker maken
        </button>
        <button type="button" disabled={unavailable} className={failed === "suspend" ? "is-failed" : ""} onClick={() => run("suspend", sleepNow(hass, remote.entity_id))}>
          <Moon size={20} weight="bold" /> Slaapstand
        </button>
      </div>
      <div className="remote-pad" role="group" aria-label="Afstandsbediening">
        {press(key("up", "Omhoog", <CaretUp size={size} weight="bold" />, { className: "is-up" }))}
        {press(key("left", "Links", <CaretLeft size={size} weight="bold" />, { className: "is-left" }))}
        {press(key("select", "Selecteren", <span className="remote-ok">OK</span>, { className: "is-center" }))}
        {press(key("right", "Rechts", <CaretRight size={size} weight="bold" />, { className: "is-right" }))}
        {press(key("down", "Omlaag", <CaretDown size={size} weight="bold" />, { className: "is-down" }))}
      </div>
      <div className="remote-row">
        {press(key("menu", "Terug", <ArrowLeft size={size} weight="bold" />))}
        {press(key("home", "Beginscherm", <House size={size} weight="bold" />, { className: "" }))}
        {press(key("play_pause", "Afspelen of pauzeren", <PlayPause size={size} weight="fill" />))}
      </div>
      {unavailable && <p className="remote-note">Niet bereikbaar</p>}
      <KeyboardInput e={e} unavailable={unavailable} />
    </div>
  );
}

// Typing: only when the Apple TV says its keyboard is in view, and when we can find the config entry (administrators).
function KeyboardInput({ e, unavailable }) {
  const { hass } = useHass();
  const sensor = keyboardOf(hass, e);
  const active = sensor?.state === "on";
  const [entry, setEntry] = useState(null);
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    if (sensor) configEntryOf(hass, e.entity_id).then((id) => alive && setEntry(id));
    return () => void (alive = false);
  }, [sensor?.entity_id]);
  if (!sensor || !entry) return null;
  const send = async () => {
    if (!text) return;
    const ok = await typeText(hass, entry, text);
    setFailed(!ok);
    if (ok) setText("");
  };
  return (
    <form className="remote-type" onSubmit={(ev) => (ev.preventDefault(), send())}>
      <input
        type="text" value={text} onChange={(ev) => setText(ev.target.value)} disabled={!active || unavailable} autoComplete="off" autoCapitalize="off" enterKeyHint="send"
        aria-label="Tekst naar de Apple TV" placeholder={active ? "Typ hier" : "Geen toetsenbord in beeld"}
      />
      <button type="submit" disabled={!active || unavailable || !text} className={failed ? "is-failed" : ""}>Stuur</button>
    </form>
  );
}
