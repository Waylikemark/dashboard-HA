// Racing icons: own drawings, filled and round like the lamp icons (see lamps.jsx). No logo or brand artwork.
const make = (content) =>
  function RaceIcon({ size = 24 }) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        {content}
      </svg>
    );
  };

// A single-seater from the front: rear wing, nose, two wide tyres, front wing.
export const RaceCar = make(
  <>
    <rect x="6" y="3.6" width="12" height="2.5" rx=".8" />
    <path d="M7.2 5.6h1.4v3.6H7.2zM15.4 5.6h1.4v3.6h-1.4zM6.2 12.4h11.6v1.5H6.2z" />
    <path d="M12 6.9c1.5 0 2.5 1 2.7 2.4l1 5.7c.2 1.3-.6 2.2-1.9 2.2h-3.6c-1.3 0-2.1-.9-1.9-2.2l1-5.7C9.5 7.9 10.5 6.9 12 6.9Z" />
    <rect x="1.6" y="9.4" width="5" height="8.2" rx="1.7" />
    <rect x="17.4" y="9.4" width="5" height="8.2" rx="1.7" />
    <rect x="1.6" y="18.6" width="20.8" height="2.2" rx="1" />
  </>
);

// A racing helmet from the side, with the visor left open.
export const Helmet = make(
  <path fillRule="evenodd" d="M12.2 3.2c5.2 0 9.3 4 9.3 9.1 0 1.5-.2 3-.7 4.4l-.6 1.9c-.4 1.2-1.4 1.9-2.6 1.9h-5.2c-.9 0-1.7-.5-2.2-1.2l-1.3-2.1-4.8-.6c-1.1-.1-1.8-1-1.7-2.1C2.7 7.8 6.9 3.2 12.2 3.2Zm-1 5.3c-.9 0-1.6.7-1.6 1.6v1.3c0 .8.6 1.5 1.4 1.6l9.3 1.1c.1-.6.2-1.2.2-1.8 0-1.4-.3-2.7-.9-3.8h-8.4Z" />
);
