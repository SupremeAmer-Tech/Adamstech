import Link from "next/link";
import { company } from "@/lib/company";
import { SERVICES } from "@/lib/content";
import { MAIN_LINKS } from "@/lib/nav";
import { getContact } from "@/lib/settings";
import { BuiltByBadge } from "./BuiltByBadge";
import { Logo } from "./Logo";

export async function Footer() {
  const contact = await getContact();

  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div className="footer-brand">
          <Link href="/" className="brand">
            <Logo size={38} />
            <span className="brand-name">{company.name}</span>
          </Link>
          <p className="footer-motto">{company.motto}</p>
          <p>{company.description}</p>
          {contact.socials.length > 0 ? (
            <ul className="social-links" aria-label="Social media">
              {contact.socials.map((social) => (
                <li key={social.label}>
                  <a href={social.href} target="_blank" rel="noopener noreferrer">
                    {social.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <nav className="footer-links" aria-label="Quick links">
          <h2>Quick links</h2>
          {MAIN_LINKS.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
          <Link href="/guide">Plumbing guide</Link>
          <Link href="/privacy">Privacy</Link>
        </nav>

        <nav className="footer-links" aria-label="Services">
          <h2>Services</h2>
          {SERVICES.slice(0, 6).map((service) => (
            <Link key={service.title} href={`/orders/new?category=${service.group}`}>
              {service.title}
            </Link>
          ))}
        </nav>

        <div className="footer-links">
          <h2>Contact</h2>
          <p>{contact.address || company.base}</p>
          {contact.phone ? <a href={`tel:${contact.phone}`}>{contact.phone}</a> : null}
          {contact.email ? <a href={`mailto:${contact.email}`}>{contact.email}</a> : null}
          {contact.whatsapp ? (
            <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer">
              WhatsApp us
            </a>
          ) : (
            <Link href="/quick-order">Quick order</Link>
          )}
        </div>
      </div>
      <div className="shell footer-row">
        <p>
          &copy; {new Date().getFullYear()} {company.name}. All rights reserved.
        </p>
        <BuiltByBadge />
      </div>
    </footer>
  );
}
