import type { Metadata } from "next";
import Link from "next/link";
import { HeroBackdrop } from "@/components/HeroVisual";
import { ServiceIcon } from "@/components/ServiceIcon";
import { company } from "@/lib/company";
import { SERVICES } from "@/lib/content";
import { getTeam } from "@/lib/data";
import { getContact, getSiteSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "About",
  description:
    "Adam's Tech Plumbing is a plumbing agency in Abuja with a team of plumbers coordinated by an admin, working in any state in Nigeria and outside Nigeria.",
};

const PRINCIPLES = [
  {
    title: "One plumber, named",
    text: "You are not left wondering who is coming. When our admin assigns your job, you get the plumber's name and phone number.",
  },
  {
    title: "You see the price first",
    text: "We send a quote in the app and nothing starts until you accept it. The invoice you pay matches the quote you approved.",
  },
  {
    title: "You can follow them",
    text: "Once a plumber is assigned to you, you can see where they are until the job ends. Nobody else can see them, and nobody sees them after the job.",
  },
  {
    title: "Reviews we cannot touch",
    text: "Customers review the job when it is finished. Our team approves a review before it appears on the website, and nobody can edit or delete the words a customer wrote.",
  },
] as const;

export default async function AboutPage() {
  const [team, site, contact] = await Promise.all([getTeam(), getSiteSettings(), getContact()]);
  const years = site.years_experience ?? company.yearsOfExperience;
  const cac = site.cac_number || company.cacNumber;

  return (
    <>
      <section className="page-hero">
        <HeroBackdrop />
        <div className="shell">
          <h1>Plumbers you can follow to your door.</h1>
          <p className="hero-lede">
            {company.name} is a plumbing agency in {company.base}. We take on homes, offices, estates and commercial
            buildings in any state in Nigeria, and outside Nigeria too.
          </p>
        </div>
      </section>

      <section className="band">
        <div className="shell split">
          <div>
            <h2>Who we are</h2>
          </div>
          <div className="prose-block">
            {site.about ? (
              <p>{site.about}</p>
            ) : (
              <>
                <p>
                  Most people only look for a plumber when water is already on the floor. That is the worst time to be
                  calling around, hoping someone answers and not knowing who is coming or what it will cost.
                </p>
                <p>
                  We built Adam's Tech Plumbing around that moment. Instead of one person juggling jobs, we are a team of
                  more than five plumbers and staff, and an admin who matches each job to the right plumber and keeps
                  you informed from request to payment.
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="band band-tint">
        <div className="shell">
          <h2>The business at a glance</h2>
          <dl className="glance" data-reveal="group">
            <div>
              <dt>Base</dt>
              <dd>{company.base}</dd>
            </div>
            <div>
              <dt>Where we work</dt>
              <dd>Any state in Nigeria, and outside Nigeria</dd>
            </div>
            <div>
              <dt>Experience</dt>
              <dd>{years !== null ? `${years} years in plumbing` : "Ask us about our track record"}</dd>
            </div>
            <div>
              <dt>Registration</dt>
              <dd>{company.cacRegistered ? `CAC registered${cac ? `, number ${cac}` : ""}` : "In progress"}</dd>
            </div>
            <div>
              <dt>Team</dt>
              <dd>More than five plumbers and staff</dd>
            </div>
            <div>
              <dt>Customers</dt>
              <dd>Homes, businesses and estates</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="band">
        <div className="shell">
          <h2>How we work</h2>
          <ul className="principles" data-reveal="group">
            {PRINCIPLES.map((item) => (
              <li key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="band band-tint">
        <div className="shell">
          <div className="section-head">
            <h2>What we do</h2>
            <Link href="/orders/new">Place an order</Link>
          </div>
          <ul className="service-list" data-reveal="group">
            {SERVICES.map((service) => (
              <li key={service.title} className={service.group === "emergency" ? "service-emergency" : undefined}>
                <ServiceIcon title={service.title} />
                <div className="service-body">
                  <h3>{service.title}</h3>
                  <p>{service.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="band">
        <div className="shell">
          <h2>Our team</h2>
          {team.length === 0 ? (
            <p className="empty">Our team will be introduced here soon.</p>
          ) : (
            <ul className="team" data-reveal="group">
              {team.map((member) => (
                <li key={member.id} className="team-member">
                  {member.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="avatar" src={member.photo_url} alt={member.name} loading="lazy" />
                  ) : (
                    <span className="avatar avatar-empty" aria-hidden="true">
                      {member.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div>
                    <h3>{member.name}</h3>
                    <p className="muted">{member.job_title}</p>
                    {member.bio ? <p>{member.bio}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="closing" id="contact">
        <div className="shell closing-inner">
          <h2>Talk to us</h2>
          <ul className="contact-lines">
            {contact.address ? <li>{contact.address}</li> : <li>{company.base}</li>}
            {contact.email ? (
              <li>
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
              </li>
            ) : null}
            {contact.phone ? (
              <li>
                <a href={`tel:${contact.phone}`}>{contact.phone}</a>
              </li>
            ) : null}
          </ul>
          <div className="actions">
            <Link className="btn btn-signal btn-large" href="/support">
              Chat with us
            </Link>
            {contact.whatsapp ? (
              <a
                className="btn btn-ghost btn-large"
                href={`https://wa.me/${contact.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Message us on WhatsApp
              </a>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
