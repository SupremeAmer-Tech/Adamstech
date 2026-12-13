import type { ReactNode } from "react";

// One simple line icon per service. They match on the service title, and fall back to a wrench.
const ICONS: { match: RegExp; paths: ReactNode }[] = [
  {
    match: /leak/i,
    paths: <path d="M12 3s6 6.2 6 10.5A6 6 0 0 1 6 13.5C6 9.2 12 3 12 3Z" />,
  },
  {
    match: /drain|toilet/i,
    paths: (
      <>
        <path d="M4 5h16l-5 7v6l-6 2v-8Z" />
      </>
    ),
  },
  {
    match: /tank|pump|borehole/i,
    paths: (
      <>
        <ellipse cx="12" cy="6" rx="6" ry="2.5" />
        <path d="M6 6v11c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V6M6 11.5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5" />
      </>
    ),
  },
  {
    match: /heater/i,
    paths: (
      <>
        <rect x="6" y="3" width="12" height="18" rx="3" />
        <path d="M12 8c1.8 1.6 2.4 2.8 2.4 4a2.4 2.4 0 0 1-4.8 0c0-.8.4-1.4.9-2" />
      </>
    ),
  },
  {
    match: /bathroom|kitchen/i,
    paths: (
      <>
        <path d="M5 9a7 7 0 0 1 14 0H5ZM12 9v2M8 14v1.5M12 14v2M16 14v1.5M6.5 19v.5M12 20v.5M17.5 19v.5" />
      </>
    ),
  },
  {
    match: /building|renovation/i,
    paths: (
      <>
        <rect x="5" y="3" width="10" height="18" rx="1.5" />
        <path d="M15 9h4v12h-4M8.5 7.5h3M8.5 11.5h3M8.5 15.5h3" />
      </>
    ),
  },
  {
    match: /estate|office|upkeep/i,
    paths: (
      <>
        <path d="M3 21V10l5-3 5 3v11M13 21V8l5-3 3 2v14M7 21v-5h2v5M16 11h2M16 15h2" />
      </>
    ),
  },
  {
    match: /emergency/i,
    paths: (
      <>
        <path d="M12 3 2.5 20h19L12 3Z" />
        <path d="M12 10v4.5M12 17.2v.1" />
      </>
    ),
  },
];

const WRENCH = (
  <path d="M14.7 6.3a4 4 0 0 0 4.9 4.9l-9.5 9.5a2.1 2.1 0 0 1-3-3l9.5-9.5a4 4 0 0 0-1.9-1.9Z" />
);

export function ServiceIcon({ title }: { title: string }) {
  const found = ICONS.find((icon) => icon.match.test(title));
  return (
    <span className="service-icon" aria-hidden="true">
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {found ? found.paths : WRENCH}
      </svg>
    </span>
  );
}
