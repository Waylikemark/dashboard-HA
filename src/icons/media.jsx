// Custom media icons: filled, round shapes like the lamp icons (see lamps.jsx).
const make = (content) =>
  function MediaIcon({ size = 24 }) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        {content}
      </svg>
    );
  };

// A set-top streaming box (Apple TV and similar): a flat rounded box with a status light, and a play triangle above it. No brand artwork.
export const Streamer = make(
  <>
    <path d="M9.4 2.6a1.3 1.3 0 0 1 1.95-1.13l5.1 2.95a1.3 1.3 0 0 1 0 2.25l-5.1 2.95A1.3 1.3 0 0 1 9.4 8.5V2.6Z" transform="translate(-1.6 1.2)" />
    <path fillRule="evenodd" d="M5.5 12.8h13c1.93 0 3.5 1.57 3.5 3.5v1.4c0 1.93-1.57 3.5-3.5 3.5h-13A3.5 3.5 0 0 1 2 17.7v-1.4c0-1.93 1.57-3.5 3.5-3.5Zm11.4 3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z" />
  </>
);
