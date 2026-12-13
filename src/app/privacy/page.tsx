import type { Metadata } from "next";
import { company } from "@/lib/company";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <section className="section">
      <div className="shell prose">
        <h1 className="page-title">Privacy</h1>
        <p className="lede">How {company.name} handles your information.</p>

        <h2>What we collect</h2>
        <p>
          When you sign in with Google, we receive your name, email address and profile photo. When you place an
          order, we also collect the job details you give us: the type of work, a description, photos and the
          location you choose.
        </p>

        <h2>Visitor statistics</h2>
        <p>
          To see how many people use the site, we count page views. For each one we keep a random number stored in
          your browser, the page, the website you came from, your country and city (as the hosting network
          estimates them), and your device type and browser name. We do not keep your IP address and we do not set
          cookies for this. If your browser sends a Do Not Track signal, we do not count you. These records are deleted
          after 180 days.
        </p>

        <h2>Your location</h2>
        <p>
          We ask your permission before using your location, and only to find your job. A customer can see a staff
          member&apos;s live location only after that staff member is assigned to the customer&apos;s job, and only
          until the job ends. No other customer can see it.
        </p>

        <h2>Messages and reviews</h2>
        <p>
          Messages you send to our admin or the AI assistant are used to handle your request. Reviews you write are
          shown publicly with your name and cannot be edited by us.
        </p>

        <h2>How we use your information</h2>
        <p>We use your details to run our plumbing service: to assign, carry out, bill and follow up your job.</p>

        <h2>Questions</h2>
        <p>
          To ask about or remove your information, contact us
          {company.email ? (
            <>
              {" "}
              at <a href={`mailto:${company.email}`}>{company.email}</a>
            </>
          ) : null}
          {env.phoneNumber ? (
            <>
              {" "}
              or on <a href={`tel:${env.phoneNumber}`}>{env.phoneNumber}</a>
            </>
          ) : null}
          .
        </p>
      </div>
    </section>
  );
}
