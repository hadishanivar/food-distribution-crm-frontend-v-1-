import type { SVGProps } from "react";

export type IconName =
  | "dashboard"
  | "users"
  | "map"
  | "cart"
  | "truck"
  | "box"
  | "wallet"
  | "chart"
  | "bell"
  | "search"
  | "logout"
  | "pin"
  | "plus"
  | "print"
  | "check"
  | "alert"
  | "phone"
  | "location"
  | "edit"
  | "trash"
  | "close"
  | "clock"
  | "calendar"
  | "sparkles"
  | "menu"
  | "filter"
  | "download"
  | "route"
  | "arrowLeft"
  | "arrowRight"
  | "chevronDown"
  | "shield"
  | "user"
  | "refresh"
  | "external"
  | "invoice"
  | "navigate"
  | "eye"
  | "star";

const paths: Record<IconName, React.ReactNode> = {
  dashboard: (
    <>
      <path d="M3 10.6 12 3l9 7.6" />
      <path d="M5.2 9.4V21h13.6V9.4" />
      <path d="M9.6 21v-6.2h4.8V21" />
    </>
  ),
  users: (
    <>
      <path d="M15.8 19.5v-1.4a3.6 3.6 0 0 0-3.6-3.6H7.4a3.6 3.6 0 0 0-3.6 3.6v1.4" />
      <circle cx="9.8" cy="8" r="3.2" />
      <path d="M20.2 19.5v-1.3a3.6 3.6 0 0 0-2.7-3.5" />
      <path d="M15.4 5.2a3.2 3.2 0 0 1 0 5.7" />
    </>
  ),
  map: (
    <>
      <path d="M9 4 3.4 6.2v13.4L9 17.4l6 2.2 5.6-2.2V4L15 6.2 9 4Z" />
      <path d="M9 4v13.4M15 6.2v13.4" />
    </>
  ),
  cart: (
    <>
      <circle cx="9.2" cy="19.6" r="1.5" />
      <circle cx="18" cy="19.6" r="1.5" />
      <path d="M2.6 3.6h2.3l2.3 11.2h11.6l2-8.2H6" />
    </>
  ),
  truck: (
    <>
      <path d="M2.6 6.6h10.6v9.5H2.6z" />
      <path d="M13.2 10h3.9l3.3 3.2v2.9h-7.2z" />
      <circle cx="6.7" cy="18.1" r="1.8" />
      <circle cx="17.4" cy="18.1" r="1.8" />
    </>
  ),
  box: (
    <>
      <path d="m12 2.8 8.2 3.7v11.1L12 21.3 3.8 17.6V6.5z" />
      <path d="m3.8 6.5 8.2 3.7 8.2-3.7M12 10.2v11.1" />
    </>
  ),
  wallet: (
    <>
      <path d="M3.6 8.4A2.6 2.6 0 0 1 6.2 6h12.2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6.2a2.6 2.6 0 0 1-2.6-2.6z" />
      <path d="M3.6 9.6h16.8" />
      <circle cx="16.6" cy="14.4" r="1.2" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20h16" />
      <path d="M7 20v-5.6M12 20V6.5M17 20v-9" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8.6a6 6 0 1 0-12 0c0 4.9-2 6.4-2 6.4h16s-2-1.5-2-6.4" />
      <path d="M10 19a2.2 2.2 0 0 0 4 0" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.6" />
      <path d="m16 16 4.6 4.6" />
    </>
  ),
  logout: (
    <>
      <path d="M15 4h3.4A1.6 1.6 0 0 1 20 5.6v12.8a1.6 1.6 0 0 1-1.6 1.6H15" />
      <path d="M9.5 8 5.5 12l4 4M5.5 12h9" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.6" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  print: (
    <>
      <path d="M7 8V3.6h10V8" />
      <rect x="4" y="8" width="16" height="8" rx="2" />
      <path d="M7 14h10v6.4H7z" />
    </>
  ),
  check: <path d="m5 13 4.6 4.6L19 7" />,
  alert: (
    <>
      <path d="M12 3.6 21 20H3z" />
      <path d="M12 9.2v4.6M12 17.2h.01" />
    </>
  ),
  phone: (
    <path d="M6.4 3.6h2.1l1.5 3.9-2 1.4a10.6 10.6 0 0 0 5 5l1.5-2 3.9 1.5v2.1a2.1 2.1 0 0 1-2.1 2.1A14.6 14.6 0 0 1 4.3 5.7a2.1 2.1 0 0 1 2.1-2.1Z" />
  ),
  location: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3.2M12 18.8V22M2 12h3.2M18.8 12H22" />
    </>
  ),
  edit: (
    <>
      <path d="M4 20h4.2L20 8.2 15.8 4 4 15.8z" />
      <path d="m13.8 6 4.2 4.2" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M9 7V4.4h6V7M6.4 7l.9 13h9.4l.9-13" />
      <path d="M10 11v5M14 11v5" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 7.6V12l3.2 2" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.6" y="5" width="16.8" height="15.4" rx="2.4" />
      <path d="M8 3v4M16 3v4M3.6 10h16.8" />
    </>
  ),
  sparkles: (
    <>
      <path d="M12 3.4l1.8 4.6 4.6 1.8-4.6 1.8L12 16.2l-1.8-4.6L5.6 9.8l4.6-1.8z" />
      <path d="M18 15.5l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9z" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  filter: <path d="M3.6 5.4h16.8l-6.6 7.6v6l-3.6-2v-4z" />,
  download: (
    <>
      <path d="M12 3.6v11.2M7.6 10.8 12 15.2l4.4-4.4" />
      <path d="M4 19.4h16" />
    </>
  ),
  route: (
    <>
      <circle cx="6" cy="18" r="2.4" />
      <circle cx="18" cy="6" r="2.4" />
      <path d="M8.4 18H14a3.6 3.6 0 0 0 0-7.2h-4a3.6 3.6 0 0 1 0-7.2h5.6" />
    </>
  ),
  arrowLeft: <path d="M21 12H3M9 6l-6 6 6 6" />,
  arrowRight: <path d="M3 12h18M15 6l6 6-6 6" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  shield: (
    <>
      <path d="M12 3 4.8 5.8v5.4c0 4.6 3 8 7.2 9.8 4.2-1.8 7.2-5.2 7.2-9.8V5.8z" />
      <path d="m9 12 2.2 2.2L15.4 10" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" />
    </>
  ),
  refresh: (
    <>
      <path d="M20.2 12a8.2 8.2 0 1 1-2.4-5.8" />
      <path d="M20.6 4.2v4.4h-4.4" />
    </>
  ),
  external: (
    <>
      <path d="M13.6 4H20v6.4" />
      <path d="M20 4 11 13" />
      <path d="M18 14.4V19a1.6 1.6 0 0 1-1.6 1.6H5A1.6 1.6 0 0 1 3.4 19V7.6A1.6 1.6 0 0 1 5 6h4.6" />
    </>
  ),
  invoice: (
    <>
      <path d="M6 3.4h8l4 4V20.6H6z" />
      <path d="M14 3.4v4h4M9.2 12h5.6M9.2 16h5.6" />
    </>
  ),
  navigate: <path d="m12 3.4 8 17.2-8-3.8-8 3.8z" />,
  eye: (
    <>
      <path d="M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  star: <path d="m12 3.6 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
};

interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName;
}

export function Icon({ name, className = "h-5 w-5", strokeWidth = 1.7, ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      {paths[name]}
    </svg>
  );
}
