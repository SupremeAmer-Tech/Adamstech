import type { Metadata } from "next";
import Link from "next/link";
import { CARE_CALENDAR, EMERGENCY_STEPS, FAQ, SIGNS } from "@/lib/content";
import { getContact } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Plumbing guide",
  description: "Signs your plumbing needs attention, what to do when a pipe bursts, a simple care routine and answers to common questions.",
};

const faqData = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: { "@type": "Answer", text: item.a },
  })),
};

export default async function GuidePage() {
  const contact = await getContact();

  return (
    <section className="section">
      <script
        type="application/ld+json"
        // Built from our own constants, so it is safe to inline.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqData).replace(/</g, "\\u003c") }}
      />
      <div className="shell stack-lg">
        <div>
          <h1 className="page-title">Plumbing guide</h1>
          <p className="lede">Short, practical advice from our plumbers.</p>
        </div>

        <div className="split">
          <div>
            <h2>Signs your plumbing needs attention</h2>
            <p className="lede">Small signs are cheaper to fix than the damage they lead to.</p>
            <Link href="/orders/new?category=maintenance" className="btn btn-primary">
              Report a problem
            </Link>
          </div>
          <dl className="signs" data-reveal="group">
            {SIGNS.map((item) => (
              <div key={item.sign}>
                <dt>{item.sign}</dt>
                <dd>{item.meaning}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="emergency">
          <div>
            <h2>A pipe has burst. What now?</h2>
            <ol className="emergency-steps">
              {EMERGENCY_STEPS.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
          <div className="emergency-act">
            <p>Once the water is under control, we take it from there.</p>
            {contact.phone ? (
              <a href={`tel:${contact.phone}`} className="btn btn-signal btn-large">
                Call {contact.phone}
              </a>
            ) : null}
            <Link href="/orders/new?category=emergency" className="btn btn-quiet btn-large">
              Place an emergency order
            </Link>
          </div>
        </div>

        <div className="split">
          <div>
            <h2>A simple care routine for your water system</h2>
            <p className="lede">
              Most big plumbing bills start as small problems nobody checked. This routine takes minutes and suits homes
              with an overhead tank or a borehole.
            </p>
          </div>
          <dl className="calendar" data-reveal="group">
            {CARE_CALENDAR.map((item) => (
              <div key={item.when}>
                <dt>{item.when}</dt>
                <dd>{item.what}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="split">
          <div>
            <h2>Questions people ask us</h2>
            <p className="lede">
              Something else? <Link href="/support">Chat with us</Link> and our assistant or our admin will answer.
            </p>
          </div>
          <div className="faq" data-reveal="group">
            {FAQ.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
