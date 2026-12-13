// The main menu. Used by the top bar, the mobile menu and the footer, so they always agree.

export interface NavLink {
  href: string;
  label: string;
}

export const MAIN_LINKS: readonly NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/#services", label: "Services" },
  { href: "/projects", label: "Projects" },
  { href: "/testimonials", label: "Testimonials" },
  { href: "/#contact", label: "Contact" },
];
