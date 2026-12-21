// Custom lamp icons: filled, round shapes in the style of the iOS Home app.
// (Apple's own SF Symbols may not be used in a web page.)
const make = (content) =>
  function LampIcon({ size = 24 }) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        {content}
      </svg>
    );
  };
const rays = (d) => <path d={d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />;

export const Bulb = make(
  <>
    <path d="M12 1.8a7 7 0 0 0-4.3 12.5c.85.67 1.4 1.55 1.5 2.5h5.6c.1-.95.65-1.83 1.5-2.5A7 7 0 0 0 12 1.8Z" />
    <rect x="9.2" y="18" width="5.6" height="1.6" rx=".8" />
    <rect x="10.1" y="20.6" width="3.8" height="1.6" rx=".8" />
  </>
);
export const PendantLamp = make(
  <>
    <rect x="11.25" y="1.2" width="1.5" height="7" rx=".75" />
    <path d="M12 6.8c-4.9 0-8.7 3.5-9 8.1-.04.6.45 1.1 1.05 1.1h15.9c.6 0 1.09-.5 1.05-1.1-.3-4.6-4.1-8.1-9-8.1Z" />
    <path d="M8.9 17.6h6.2a3.1 3.1 0 0 1-6.2 0Z" />
  </>
);
export const RingLamp = make(
  <>
    <rect x="11.25" y="1" width="1.5" height="5" rx=".75" />
    <path fillRule="evenodd" d="M12 5a8.6 8.6 0 1 0 0 17.2A8.6 8.6 0 0 0 12 5Zm0 4.6a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z" />
  </>
);
export const FloorLamp = make(
  <>
    <path d="M8.5 1.8h7c.5 0 .93.33 1.06.8l1.7 6.2c.2.7-.33 1.4-1.06 1.4H6.8c-.73 0-1.26-.7-1.06-1.4l1.7-6.2c.13-.47.56-.8 1.06-.8Z" />
    <rect x="11.2" y="9.5" width="1.6" height="11.5" />
    <rect x="7.4" y="20.4" width="9.2" height="1.8" rx=".9" />
  </>
);
export const TableLamp = make(
  <>
    <path d="M8 2h8c.5 0 .95.34 1.07.83l1.95 7.4c.18.7-.34 1.37-1.06 1.37H6.04c-.72 0-1.24-.68-1.06-1.37l1.95-7.4C7.05 2.34 7.5 2 8 2Z" />
    <path d="M11.1 11.6h1.8v1.6c2.2.35 3.7 1.95 3.7 4.1 0 1.45-.65 2.75-1.65 3.6-.35.3-.8.45-1.25.45h-3.4c-.45 0-.9-.15-1.25-.45a4.7 4.7 0 0 1-1.65-3.6c0-2.15 1.5-3.75 3.7-4.1v-1.6Z" />
  </>
);
export const CeilingLamp = make(
  <>
    <rect x="8.5" y="2.4" width="7" height="2.4" rx="1" />
    <path d="M4.4 6h15.2c.66 0 1.2.55 1.14 1.2-.4 4.2-4.1 7.1-8.74 7.1S3.66 11.4 3.26 7.2C3.2 6.55 3.74 6 4.4 6Z" />
    {rays("M12 17.4v3.4M6.6 16.3l-1.7 2.9M17.4 16.3l1.7 2.9")}
  </>
);
export const Spot = make(
  <>
    <rect x="3" y="2" width="18" height="2.2" rx="1.1" />
    <path d="M11 4.2h2v2.3h1.4c.5 0 .94.3 1.1.8l1.6 5.1c.22.7-.3 1.4-1.04 1.4H7.94c-.74 0-1.26-.7-1.04-1.4l1.6-5.1c.16-.5.6-.8 1.1-.8H11V4.2Z" />
    {rays("M12 16.7v4M7.4 16.4l-1.7 3.4M16.6 16.4l1.7 3.4")}
  </>
);
export const LedStrip = make(
  <>
    <rect x="1.8" y="8.2" width="20.4" height="5" rx="2.5" />
    {rays("M5.5 16.4v2.4M12 16.4v3.6M18.5 16.4v2.4M8.7 5.2V3.6M15.3 5.2V3.6")}
  </>
);

// Skyline of Roermond: the Munsterkerk (two square front towers with a low lantern between them) and the tall spire of the cathedral.
export const Skyline = make(
  <path
    fillRule="evenodd"
    d="M1 21v-2.6h1.2V11.2L3.8 6.2l1.6 5v3.4H6v-2.6l1-1.7 1 1.7v2.6h.6v-3.4l1.6-5 1.6 5v7.2h1.4v1.1h1.2v-1.1h1.4V9h-.4l2.1-7.4 2.1 7.4h-.4v9.4H23V21H1Zm2.5-7.8v2.4h.6v-2.4h-.6Zm6.4 0v2.4h.6v-2.4h-.6Zm7.3-1.2v3.2h.6V12h-.6Z"
  />
);

// The icon that matches the name of a lamp (names are Dutch); without a hint, the bulb.
const BY_NAME = [
  [/donut|ring|cirkel/i, RingLamp],
  [/hang|eettafel|pendel/i, PendantLamp],
  [/hoek|staand|staan|vloer|lees|booglamp/i, FloorLamp],
  [/tafel|nacht|bureau|schemer/i, TableLamp],
  [/plafond/i, CeilingLamp],
  [/spot/i, Spot],
  [/strip|led|kast|meubel|plank/i, LedStrip],
];
export const lampIcon = (name) => BY_NAME.find(([re]) => re.test(name))?.[1] ?? Bulb;
