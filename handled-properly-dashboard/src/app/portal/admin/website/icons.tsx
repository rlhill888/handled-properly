// 20px line icons for the Website screens, drawn with the
// same 1.6 stroke so every icon tile matches.

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const PagesIcon = () => (
  <Icon>
    <rect x="3.5" y="3.5" width="17" height="17" rx="1.5" />
    <path d="M3.5 8.5h17M8.5 8.5v12" />
  </Icon>
);

export const PageIcon = () => (
  <Icon>
    <path d="M6.5 2.5h7l4 4v15h-11z" />
    <path d="M13.5 2.5v4h4M9.5 12h5M9.5 15.5h5" />
  </Icon>
);

export const TrashIcon = () => (
  <Icon>
    <path d="M4.5 6.5h15M9.5 6.5V4.5h5v2M6.5 6.5l1 13.5h9l1-13.5M10 10.5v6M14 10.5v6" />
  </Icon>
);

export const TrustedIcon = () => (
  <Icon>
    <circle cx="12" cy="9" r="5" />
    <path d="M9 13.5 7.5 21l4.5-2.5 4.5 2.5L15 13.5" />
  </Icon>
);

export const BlogIcon = () => (
  <Icon>
    <rect x="3.5" y="4.5" width="17" height="15" rx="1.5" />
    <path d="M7.5 9h9M7.5 12.5h9M7.5 16h5" />
  </Icon>
);

export const ConnectIcon = () => (
  <Icon>
    <rect x="6.5" y="2.5" width="11" height="19" rx="2" />
    <circle cx="12" cy="8" r="2" />
    <path d="M9.5 13h5M9.5 16h5" />
  </Icon>
);

export const ShopIcon = () => (
  <Icon>
    <path d="M4.5 8.5h15l-1 11.5h-13z" />
    <path d="M9 8.5V6.5a3 3 0 0 1 6 0v2" />
  </Icon>
);
