import Link from "next/link";
import { AverageStars } from "@/components/home/AverageStars";
import { ProjectShowcase } from "@/components/home/ProjectShowcase";
import { TestimonialCarousel } from "@/components/home/TestimonialCarousel";
import { WhyIcon } from "@/components/home/WhyIcon";
import { HeroBackdrop, HeroVisual } from "@/components/HeroVisual";
import { ServiceIcon } from "@/components/ServiceIcon";
import { rateLabel } from "@/domain/home";
import { company } from "@/lib/company";
import { HIGHLIGHTS, SERVICES, STEPS, WHY_CHOOSE } from "@/lib/content";
import { getProjectsWithPhotos, getRates, getReviews, getReviewStats, getSiteImages } from "@/lib/data";
import { getContact, getSiteSettings } from "@/lib/settings";

export default async function HomePage() {
  const [reviews, stats, projects, contact, images, rates, site] = await Promise.all([
    getReviews(9),
    getReviewStats(),
    getProjectsWithPhotos(3),
    getContact(),
    getSiteImages(),
    getRates(),
    getSiteSettings(),
  ]);
  const hero = images.hero;
  const about = images.about;
  const banner = images.banner;
  const why = images.why;
  const years = site.years_experience ?? company.yearsOfExperience;

  return (
    <>
      <section className="hero">
        <HeroBackdrop />
        <div className="shell hero-grid">
          <div className="hero-copy" data-hero>
            <p className="hero-motto">{company.name} &mdash; {company.motto}</p>
            <h1>Quality plumbing, installed right and maintained well.</h1>
            <p className="hero-lede">
              Professional plumbing for homes, businesses and estates: careful installations, reliable maintenance and
              projects delivered the way we promised.
            </p>
            <div className="actions">
              <Link href="#services" className="btn btn-signal btn-large">
                Explore Our Services
              </Link>
              <Link href="#contact" className="btn btn-ghost btn-large">
                Contact Us
              </Link>
            </div>
            <ul className="assurances">
              <li>Based in {company.base}, working in any state and outside Nigeria</li>
              <li>You see the price and accept it before work starts</li>
            </ul>
            <p className="hero-alt">
              {contact.phone ? (
                <>
                  Burst pipe? <a href={`tel:${contact.phone}`}>Call {contact.phone}</a>.{" "}
                </>
              ) : (
                <>
                  Burst pipe? <Link href="/orders/new?category=emergency">Report it now</Link>.{" "}
                </>
              )}
              No account yet? <Link href="/quick-order">Send a quick order on WhatsApp</Link>.
            </p>
          </div>
          {hero ? (
            <figure className="hero-photo" data-hero>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={hero.url} alt={hero.alt ?? "A finished bathroom installation"} fetchPriority="high" decoding="async" />
              <figcaption>{company.motto}</figcaption>
            </figure>
          ) : (
            <HeroVisual />
          )}
        </div>
      </section>

      <section className="band" id="about" aria-labelledby="about-title">
        <div className="shell about-grid">
          <div className="about-copy">
            <h2 id="about-title">About {company.name}</h2>
            <p className="lede">
              {site.about ||
                `${company.description} We install, repair and maintain water systems, and we do it with care, honesty and clear communication.`}
            </p>
            {years ? (
              <p className="about-years">
                <strong>{years}+</strong> years of plumbing experience
              </p>
            ) : null}
            <ul className="highlights" data-reveal="group">
              {HIGHLIGHTS.map((item) => (
                <li key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </li>
              ))}
            </ul>
            <Link href="/about" className="btn btn-quiet">
              More about us
            </Link>
          </div>
          <figure className="photo-frame">
            {about ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={about.url} alt={about.alt ?? "Our team at work"} loading="lazy" decoding="async" />
            ) : (
              <span className="photo-fallback" aria-hidden="true">
                <ServiceIcon title="Bathrooms and kitchens" />
              </span>
            )}
          </figure>
        </div>
      </section>

      <section className="band band-tint" id="services" aria-labelledby="services-title">
        <div className="shell">
          <div className="section-head">
            <h2 id="services-title">Our services</h2>
            <p className="lede">From a dripping tap to a complete building installation.</p>
          </div>
          <ul className="service-cards" data-reveal="group">
            {SERVICES.map((service) => {
              const photo = images[service.slot];
              return (
                <li key={service.title} className="service-card">
                  <Link href={`/orders/new?category=${service.group}`} className="service-card-link">
                    <span className="service-card-media">
                      {photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photo.url} alt={photo.alt ?? service.title} loading="lazy" decoding="async" />
                      ) : (
                        <span className="photo-fallback" aria-hidden="true">
                          <ServiceIcon title={service.title} />
                        </span>
                      )}
                    </span>
                    <span className="service-card-body">
                      <h3>{service.title}</h3>
                      <p>{service.text}</p>
                      <span className="service-card-cta">Order this service</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="band" id="rates" aria-labelledby="rates-title">
        <div className="shell">
          <div className="section-head">
            <h2 id="rates-title">Our rates</h2>
            <p className="lede">
              Estimated prices to help you plan. The final price depends on the job, and you approve it before any work
              starts.
            </p>
          </div>
          {rates.length === 0 ? (
            <div className="rates-empty">
              <p>
                Every job is different, so we quote after we know what is needed. Tell us about it and we will send a
                clear price you can accept or decline.
              </p>
              <Link href="/orders/new" className="btn btn-primary">
                Ask for a quote
              </Link>
            </div>
          ) : (
            <ul className="rate-list" data-reveal="group">
              {rates.map((rate) => (
                <li key={rate.id} className="rate-row">
                  <div>
                    <h3>{rate.title}</h3>
                    {rate.description ? <p>{rate.description}</p> : null}
                  </div>
                  <p className="rate-price">
                    <strong>{rateLabel(rate.price_from, rate.price_to)}</strong>
                    {rate.unit ? <span>{rate.unit}</span> : null}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {rates.length > 0 ? <p className="rates-note">Prices are estimates and can change with the size and difficulty of the job.</p> : null}
        </div>
      </section>

      <section className="band band-tint" id="projects" aria-labelledby="projects-title">
        <div className="shell">
          <div className="section-head section-head-row">
            <h2 id="projects-title">Our projects</h2>
            <Link href="/projects" className="btn btn-quiet">
              See More Projects
            </Link>
          </div>
          {projects.length === 0 ? (
            <p className="empty">Our finished projects will be shown here.</p>
          ) : (
            <ProjectShowcase projects={projects} />
          )}
        </div>
      </section>

      <section className="band" id="testimonials" aria-labelledby="reviews-title">
        <div className="shell">
          <div className="section-head section-head-row">
            <div>
              <h2 id="reviews-title">What our customers say</h2>
              {stats.total > 0 ? (
                <p className="rating-line">
                  <span className="rating-big">{stats.average.toFixed(2).replace(/0$/, "")}</span>
                  <AverageStars value={stats.average} />
                  <span className="muted">
                    from {stats.total} {stats.total === 1 ? "review" : "reviews"}
                  </span>
                </p>
              ) : null}
            </div>
            <Link href="/testimonials" className="btn btn-quiet">
              Read all reviews
            </Link>
          </div>
          {reviews.length === 0 ? (
            <p className="empty">Reviews from our customers will appear here.</p>
          ) : (
            <TestimonialCarousel reviews={reviews} />
          )}
          <p className="review-invite">
            Had work done by us? <Link href="/profile">Open your job</Link> and rate it from 1 to 5. Reviews are checked
            by our team before they appear.
          </p>
        </div>
      </section>

      {banner ? (
        <section className="photo-band" aria-hidden={banner.alt ? undefined : true}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={banner.url} alt={banner.alt ?? ""} loading="lazy" decoding="async" />
          <div className="photo-band-text shell">
            <p>{company.motto}</p>
          </div>
        </section>
      ) : null}

      <section className="band band-tint" id="why" aria-labelledby="why-title">
        <div className="shell why-grid">
          <div>
            <h2 id="why-title">Why choose {company.shortName}</h2>
            <ul className="why-list" data-reveal="group">
              {WHY_CHOOSE.map((item) => (
                <li key={item.title}>
                  <WhyIcon name={item.icon} />
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <figure className="photo-frame photo-frame-tall">
            {why ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={why.url} alt={why.alt ?? "Careful plumbing workmanship"} loading="lazy" decoding="async" />
            ) : (
              <span className="photo-fallback" aria-hidden="true">
                <ServiceIcon title="Leak detection and repair" />
              </span>
            )}
          </figure>
        </div>
      </section>

      <section className="band" aria-labelledby="how-title">
        <div className="shell">
          <div className="section-head">
            <h2 id="how-title">How a job works</h2>
          </div>
          <ol className="steps" data-reveal="steps" data-sound="rush" data-sound-length="2.4">
            {STEPS.map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="closing" id="contact" aria-labelledby="contact-title">
        <div className="shell contact-grid">
          <div>
            <h2 id="contact-title">Contact us</h2>
            <p className="hero-lede">Tell us what is wrong or what you want built. We reply quickly and send a clear price.</p>
            <div className="actions">
              <Link href="/orders/new" className="btn btn-signal btn-large">
                Request a service
              </Link>
              <Link href="/support" className="btn btn-ghost btn-large">
                Chat with us
              </Link>
            </div>
          </div>
          <ul className="contact-cards">
            <li>
              <span>Location</span>
              <strong>{contact.address || company.base}</strong>
              <small>{company.coverage}</small>
            </li>
            {contact.phone ? (
              <li>
                <span>Phone</span>
                <a href={`tel:${contact.phone}`}>{contact.phone}</a>
              </li>
            ) : null}
            {contact.whatsapp ? (
              <li>
                <span>WhatsApp</span>
                <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer">
                  Message us on WhatsApp
                </a>
              </li>
            ) : (
              <li>
                <span>No account?</span>
                <Link href="/quick-order">Send a quick order</Link>
              </li>
            )}
            {contact.email ? (
              <li>
                <span>Email</span>
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
              </li>
            ) : null}
          </ul>
        </div>
      </section>
    </>
  );
}
