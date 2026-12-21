// Line icons for the Services section, one per service, drawn like
// ArrowIcon: plain strokes in the surrounding text colour on a 24x24 grid.
const PATHS = {
  // Events: a party popper.
  events: (
    <>
      <path d="M4 20l4.4-11.6 7.2 7.2z" />
      <path d="M6.6 13.2l4.2 4.2" />
      <path d="M12.5 8.5c.3-1.6 1.6-2.2 1.4-3.9" />
      <path d="M15.5 11.5c1.6-.3 2.2-1.6 3.9-1.4" />
      <path d="M17 3.5v1.5" />
      <path d="M20.5 7h-1.5" />
      <path d="M19.8 3.8l-1 1" />
    </>
  ),
  // Concierge: a service bell.
  concierge: (
    <>
      <path d="M4.5 17a7.5 7.5 0 0 1 15 0" />
      <path d="M3 17h18" />
      <path d="M4 20.5h16" />
      <path d="M12 9.5V7" />
      <path d="M10 7h4" />
    </>
  ),
  // Sourcing: people.
  sourcing: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20v-1a4.5 4.5 0 0 1 4.5-4.5h4a4.5 4.5 0 0 1 4.5 4.5v1" />
      <path d="M15.5 4.6a3.5 3.5 0 0 1 0 6.8" />
      <path d="M21.5 20v-1a4.5 4.5 0 0 0-3.2-4.3" />
    </>
  ),
  // Media/Press: a megaphone.
  media: (
    <>
      <path d="M3 10.5v3a1 1 0 0 0 1 1h3l8.5 4.5v-14L7 9.5H4a1 1 0 0 0-1 1z" />
      <path d="M7 14.5l1.2 5h2.6l-1-4.4" />
      <path d="M19 9a4.5 4.5 0 0 1 0 6" />
    </>
  ),
  // Full-Service Production: a clapperboard.
  production: (
    <>
      <rect x="3" y="9" width="18" height="11" rx="1.5" />
      <path d="M3 9V6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5V9" />
      <path d="M8 5L6 9" />
      <path d="M13 5l-2 4" />
      <path d="M18 5l-2 4" />
    </>
  ),
  // Campaigns & Press: a newspaper.
  press: (
    <>
      <path d="M4 5h13v14H6a2 2 0 0 1-2-2z" />
      <path d="M17 9h3v8a2 2 0 0 1-2 2h-1" />
      <path d="M7.5 9h6" />
      <path d="M7.5 12h6" />
      <path d="M7.5 15h3.5" />
    </>
  ),
  // Luxury Add-Ons & Enhancements: a diamond.
  luxury: (
    <>
      <path d="M6.5 4.5h11l3.5 5-9 10.5L3 9.5z" />
      <path d="M3 9.5h18" />
      <path d="M10 4.5L8.5 9.5 12 20l3.5-10.5L14 4.5" />
    </>
  ),
  // Photography & Videography: a camera.
  photo: (
    <>
      <path d="M4 7.5h3l1.5-2.5h7L17 7.5h3a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  // VIP Experiences: a crown.
  vip: (
    <>
      <path d="M3.5 8l4.5 4 4-6.5 4 6.5 4.5-4-1.8 9.5H5.3z" />
      <path d="M5.5 20.5h13" />
    </>
  ),
  // Celebrity Placements: a star.
  celebrity: <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />,
  // Pop-Up Activations: a storefront.
  popup: (
    <>
      <path d="M4.5 11v9h15v-9" />
      <path d="M3.5 4h17l1.5 4a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0z" />
      <path d="M10 20v-5h4v5" />
    </>
  ),
  // And more: a plus.
  more: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
};

export type ServiceIconName = keyof typeof PATHS;

export default function ServiceIcon({ name, size = 18 }: { name: ServiceIconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}
