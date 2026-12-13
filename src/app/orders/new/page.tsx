import type { Metadata } from "next";
import { OrderForm } from "@/components/OrderForm";
import { isCategory } from "@/domain/orders";
import { requirePage } from "@/lib/session";
import { getContact } from "@/lib/settings";

export const metadata: Metadata = { title: "Place an order" };

export default async function NewOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const viewer = await requirePage(null, "/orders/new");
  const contact = await getContact();

  return (
    <section className="page">
      <div className="shell page-narrow stack-lg">
        <div>
          <h1 className="page-title">Place an order</h1>
          <p className="lede">Tell us what you need and where. An admin will assign a plumber and you will be notified.</p>
        </div>
        <OrderForm
          userId={viewer.userId}
          phone={contact.phone}
          initialCategory={category && isCategory(category) ? category : null}
        />
      </div>
    </section>
  );
}
