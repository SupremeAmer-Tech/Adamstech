import Link from "next/link";
import { company } from "@/lib/company";
import { MAIN_LINKS } from "@/lib/nav";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { NotificationBell } from "./NotificationBell";
import { SignOutButton } from "./SignOutButton";
import { SoundToggle } from "./SoundToggle";
import { ThemeToggle } from "./ThemeToggle";

/** A floating bar: logo on the left, the six main links, then the request button and tools. */
export function Header({ userId }: { userId: string | null }) {
  return (
    <header className="site-header">
      <div className="shell header-row">
        <Link href="/" className="brand" aria-label={`${company.name}, home`}>
          <Logo size={38} />
          <span className="brand-name">{company.name}</span>
        </Link>
        <nav className="top-nav" aria-label="Site menu">
          {MAIN_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="nav-link">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="nav-tools">
          <Link href="/orders/new" className="btn btn-signal btn-small nav-cta">
            Request a service
          </Link>
          <ThemeToggle />
          <SoundToggle />
          {userId ? (
            <>
              <NotificationBell userId={userId} />
              <SignOutButton />
            </>
          ) : (
            <Link href="/login" className="btn btn-quiet btn-small nav-signin">
              Sign in
            </Link>
          )}
          <MobileMenu links={MAIN_LINKS} />
        </div>
      </div>
    </header>
  );
}
