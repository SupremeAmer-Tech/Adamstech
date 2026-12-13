import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
// Fonts are bundled from npm, so the build never needs to reach Google.
import "@fontsource-variable/plus-jakarta-sans";
import "@/styles/fonts.css";
import "./globals.css";
import "@/styles/shared.css";
import "@/styles/client.css";
import "@/styles/ops.css";
import "@/styles/marketing.css";
import "@/styles/modern.css";
import "@/styles/home.css";
import "@/styles/motion.css";
import { BottomNav } from "@/components/BottomNav";
import { Footer } from "@/components/Footer";
import { GuestPrompt } from "@/components/GuestPrompt";
import { Header } from "@/components/Header";
import { MotionObserver } from "@/components/MotionObserver";
import { SoundEffects } from "@/components/SoundEffects";
import { VisitTracker } from "@/components/VisitTracker";
import { company } from "@/lib/company";
import { env, hasSupabase } from "@/lib/env";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: company.name, template: `%s | ${company.name}` },
  description: company.description,
  applicationName: company.name,
  icons: { icon: "/favicon.png", apple: "/apple-touch-icon.png" },
  openGraph: {
    type: "website",
    siteName: company.name,
    title: company.name,
    description: company.description,
    locale: "en_NG",
  },
};

// Tells Google what this business is, so it can show it in local results.
const businessData = {
  "@context": "https://schema.org",
  "@type": "Plumber",
  name: company.name,
  description: company.description,
  url: env.siteUrl,
  areaServed: ["Abuja", "Nigeria"],
  address: { "@type": "PostalAddress", addressLocality: "Abuja", addressCountry: "NG" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f9fc" },
    { media: "(prefers-color-scheme: dark)", color: "#051219" },
  ],
};

// Runs before the page paints, so a dark-mode visitor never sees a white flash.
const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}document.documentElement.dataset.js="1";setTimeout(function(){if(!window.__motionReady)document.documentElement.dataset.motion="off"},4000)})()`;

export default async function RootLayout({ children }: { children: ReactNode }) {
  const viewer = await getViewer();

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <script
          type="application/ld+json"
          // The data is built from our own constants, so it is safe to inline.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(businessData).replace(/</g, "\\u003c") }}
        />
        <Header userId={viewer.userId} />
        <main>{children}</main>
        <Footer />
        <BottomNav role={viewer.role} />
        <MotionObserver />
        <SoundEffects />
        <VisitTracker />
        {viewer.role === "guest" && hasSupabase ? <GuestPrompt /> : null}
      </body>
    </html>
  );
}
