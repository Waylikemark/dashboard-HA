import { useEffect, useRef, useState } from "react";
import { SpeakerSimpleHigh, SpeakerSimpleLow } from "@phosphor-icons/react";
import { useHass } from "../../hass/HassContext.jsx";
import { stepVolume } from "../../hass/actions.js";
import "./VolumeButtons.css";

// Softer and louder, for a player that does not report how loud it is (stepsVolume). Only commands, so no level is shown.
// A command that Home Assistant refuses turns the button red for a moment.
export default function VolumeButtons({ e }) {
  const { hass } = useHass();
  const [failed, setFailed] = useState(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const button = (up, label, Icon) => (
    <button
      type="button" aria-label={label} title={label} className={failed === up ? "is-failed" : ""}
      onClick={async () => {
        if (await stepVolume(hass, e, up)) return;
        setFailed(up);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setFailed(null), 1400);
      }}
    >
      <Icon size={20} weight="fill" aria-hidden /> {up ? "+" : "−"}
    </button>
  );
  return (
    <div className="detail-row" role="group" aria-label="Volume">
      <span>Volume</span>
      <span className="volume-buttons">{button(false, "Zachter", SpeakerSimpleLow)}{button(true, "Harder", SpeakerSimpleHigh)}</span>
    </div>
  );
}
