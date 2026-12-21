// Cover icons that Phosphor does not have: filled, in the style of the lamp icons.
const make = (content) =>
  function CoverIcon({ size = 24 }) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        {content}
      </svg>
    );
  };
const line = (d) => <path d={d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />;

// Awning from the side: cassette on the wall, sloping fabric, hanging edge.
export const Awning = make(
  <>
    <rect x="2" y="3" width="2.4" height="18" rx="1.2" />
    <rect x="3" y="4" width="4" height="4.2" rx="2" />
    <path d="M6 5.4 21 12.2v2.6L6 8Z" />
    <rect x="19.4" y="13.2" width="2.6" height="4.4" rx="1.3" />
    {line("M6 9.6 18.6 15.4")}
  </>
);
export const Curtain = make(
  <>
    <rect x="2.5" y="2.6" width="19" height="2" rx="1" />
    <path d="M4 6.4h6.2c.2 5-.2 9.4-2 13.4-.3.7-1.2.9-1.8.4C4.2 18.4 3.6 12 4 6.4Z" />
    <path d="M13.8 6.4H20c.4 5.6-.2 12-2.4 13.8-.6.5-1.5.3-1.8-.4-1.8-4-2.2-8.4-2-13.4Z" />
  </>
);
export const Gate = make(
  <>
    <rect x="2" y="4" width="2.4" height="17" rx="1.2" />
    <rect x="19.6" y="4" width="2.4" height="17" rx="1.2" />
    <rect x="5.4" y="6.5" width="13.2" height="2.2" rx="1.1" />
    <rect x="5.4" y="12.5" width="13.2" height="2.2" rx="1.1" />
    <rect x="5.4" y="18.2" width="13.2" height="2.2" rx="1.1" />
  </>
);
export const WindowPane = make(
  <path fillRule="evenodd" d="M6 2.5h12a2.5 2.5 0 0 1 2.5 2.5v14A2.5 2.5 0 0 1 18 21.5H6A2.5 2.5 0 0 1 3.5 19V5A2.5 2.5 0 0 1 6 2.5Zm5 2.2H6.2a.5.5 0 0 0-.5.5V11H11V4.7Zm2 0V11h5.3V5.2a.5.5 0 0 0-.5-.5H13Zm5.3 8.3H13v6.3h4.8a.5.5 0 0 0 .5-.5V13Zm-7.3 6.3V13H5.7v5.8a.5.5 0 0 0 .5.5H11Z" />
);
