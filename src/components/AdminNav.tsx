"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export interface AdminCounts {
  jobs: number;
  inbox: number;
  payments: number;
  reviews: number;
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const LINKS = [
  { href: "/admin", label: "Overview", count: null, icon: <path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z" /> },
  {
    href: "/admin/visitors",
    label: "Visitors",
    count: null,
    icon: (
      <>
        <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
  },
  {
    href: "/admin/jobs",
    label: "Jobs",
    count: "jobs",
    icon: <path d="M14.7 6.3a4 4 0 0 0 4.9 4.9l-9.5 9.5a2.1 2.1 0 0 1-3-3l9.5-9.5a4 4 0 0 0-1.9-1.9Z" />,
  },
  {
    href: "/admin/inbox",
    label: "Inbox",
    count: "inbox",
    icon: <path d="M4 5h16v11H9l-5 4Z" />,
  },
  {
    href: "/admin/payments",
    label: "Payments",
    count: "payments",
    icon: (
      <>
        <rect x="3" y="6" width="18" height="12" rx="2" />
        <path d="M3 10h18" />
      </>
    ),
  },
  {
    href: "/admin/people",
    label: "People",
    count: null,
    icon: (
      <>
        <circle cx="9" cy="8" r="3.2" />
        <path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 5.2a3.2 3.2 0 0 1 0 5.6M18 14.8c1.8.7 3 2.4 3 5.2" />
      </>
    ),
  },
  {
    href: "/admin/reviews",
    label: "Reviews",
    count: "reviews",
    icon: <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.7l5.9-.9Z" />,
  },
  {
    href: "/admin/rates",
    label: "Rates",
    count: null,
    icon: (
      <>
        <path d="M4 4h8l8 8-8 8-8-8Z" />
        <circle cx="8.5" cy="8.5" r="1.2" />
      </>
    ),
  },
  {
    href: "/admin/photos",
    label: "Site photos",
    count: null,
    icon: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="9" cy="10" r="1.6" />
        <path d="m4 17 5-4 4 3 3-2 4 3" />
      </>
    ),
  },
  {
    href: "/admin/projects",
    label: "Projects",
    count: null,
    icon: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="m3 16 5-5 4 4 3-3 6 6M9 9h.01" />
      </>
    ),
  },
  {
    href: "/admin/team",
    label: "Team",
    count: null,
    icon: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="2.5" />
        <circle cx="12" cy="10" r="2.5" />
        <path d="M7.5 17c.8-2 2.4-3 4.5-3s3.7 1 4.5 3" />
      </>
    ),
  },
  {
    href: "/admin/knowledge",
    label: "AI knowledge",
    count: null,
    icon: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8Z" />,
  },
  {
    href: "/admin/settings",
    label: "Settings",
    count: null,
    icon: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
      </>
    ),
  },
] as const;

/** Sections of the admin area. The pills show what is waiting for the admin. */
export function AdminNav({ counts }: { counts: AdminCounts }) {
  const pathname = usePathname();
  return (
    <nav className="admin-nav" aria-label="Admin sections">
      {LINKS.map((link) => {
        const active = link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
        const count = link.count ? counts[link.count] : 0;
        return (
          <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined}>
            <span className="admin-nav-icon">
              <Icon>{link.icon}</Icon>
            </span>
            {link.label}
            {count > 0 ? <span className="count-pill">{count}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
