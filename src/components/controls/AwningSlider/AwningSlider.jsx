import LevelSlider from "../LevelSlider/LevelSlider.jsx";
import { useHass } from "../../../hass/HassContext.jsx";
import { setPosition } from "../../../hass/actions.js";
import "./AwningSlider.css";

const W = 300;
const H = 200;
const WALL = 42; // x where the cassette sits
const REACH = 222; // how far the fabric goes at full length
const DROP = 84;

// An awning from the side that rolls out of the wall as far as the cover reports. Drag along to choose.
// As in Home Assistant: 100% = open = rolled out, 0% = closed = rolled in.
function Scene({ t }) {
  const x = WALL + REACH * t;
  const y = 40 + DROP * t;
  return (
    <svg className="awning-scene" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect x="0" y="0" width="34" height={H} className="awning-wall" />
      <rect x="34" y={H - 24} width={W - 34} height="24" className="awning-wall" />
      <line x1={WALL} y1="54" x2={x - 6} y2={y + 14} className="awning-arm" />
      <polygon points={`${WALL},38 ${x},${y} ${x},${y + 9} ${WALL},47`} className="awning-fabric" />
      <rect x={x - 3} y={y + 7} width="6" height="16" rx="3" className="awning-fabric" />
      <rect x="28" y="30" width="16" height="24" rx="8" className="awning-fabric" />
    </svg>
  );
}

export default function AwningSlider({ e }) {
  const { hass } = useHass();
  const pos = e.attributes.current_position;
  return (
    <LevelSlider
      className="awning" mode="thumb" label="Uitgerold" value={pos} requested={e._requested?.position}
      onChange={(p) => setPosition(hass, e, p)}
    >
      {(shown) => <Scene t={Math.max(0, Math.min(100, shown)) / 100} />}
    </LevelSlider>
  );
}
