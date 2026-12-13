import type { Metadata } from "next";
import { QuickOrderForm } from "@/components/QuickOrderForm";
import { getContact } from "@/lib/settings";

export const metadata: Metadata = { title: "Quick order" };

export default async function QuickOrderPage() {
  const contact = await getContact();
  return (
    <section className="section">
      <div className="shell prose">
        <h1 className="page-title">Quick order</h1>
        <p className="lede">No sign-in needed. Fill this in and we open WhatsApp with your order ready to send.</p>
        <QuickOrderForm whatsapp={contact.whatsapp} />
      </div>
    </section>
  );
}
