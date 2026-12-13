"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { ViewerRole } from "@/types/database";
import { AboutIcon, AdminIcon, HomeIcon, ProfileIcon, ProjectsIcon, StaffIcon } from "./Icons";

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
}

const home: NavItem = { href: "/", label: "Home", icon: <HomeIcon /> };
const projects: NavItem = { href: "/projects", label: "Projects", icon: <ProjectsIcon /> };
const about: NavItem = { href: "/about", label: "About", icon: <AboutIcon /> };

// Guests see three buttons. Signed-in users get a fourth that matches their role.
const NAV_BY_ROLE: Record<ViewerRole, NavItem[]> = {
  guest: [home, projects, about],
  client: [home, projects, about, { href: "/profile", label: "Profile", icon: <ProfileIcon /> }],
  staff: [home, projects, about, { href: "/staff", label: "Staff", icon: <StaffIcon /> }],
  // The admin's bottom buttons are still to be confirmed. This is a placeholder.
  admin: [home, projects, about, { href: "/admin", label: "Admin", icon: <AdminIcon /> }],
};

export function BottomNav({ role }: { role: ViewerRole }) {
  const pathname = usePathname();
  const items = NAV_BY_ROLE[role];

  return (
    <nav className="bottom-nav" aria-label="Primary" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
      {items.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}>
            <span className="bottom-nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
