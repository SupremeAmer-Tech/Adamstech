import type { Metadata } from "next";
import { deleteRate, saveRate, setRateActive } from "@/actions/home";
import { ActionForm } from "@/components/ActionForm";
import { rateLabel } from "@/domain/home";
import { requirePage } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { ServiceRate } from "@/types/database";

export const metadata: Metadata = { title: "Rates | Admin" };

export default async function AdminRatesPage() {
  await requirePage(["admin"], "/admin/rates");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("service_rates")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  const rates = (data ?? []) as ServiceRate[];

  return (
    <div className="stack-lg">
      <div>
        <h1 className="page-title">Our rates</h1>
        <p className="lede">
          Estimated prices shown on the Home page. They are a guide only: the final price is agreed after we see the job.
        </p>
      </div>

      {error ? (
        <p className="form-error" role="alert">
          Rates are not set up yet. Run supabase/004_home.sql in the Supabase SQL editor.
        </p>
      ) : null}

      <div className="card stack">
        <h2>Add a rate</h2>
        <ActionForm action={saveRate} submitLabel="Add rate" resetOnSuccess>
          <label className="field">
            <span>Name</span>
            <input name="title" maxLength={80} required placeholder="Tap or mixer replacement" />
          </label>
          <label className="field">
            <span>What is included (optional)</span>
            <input name="description" maxLength={300} placeholder="Supply and fit, standard fittings" />
          </label>
          <div className="field-row">
            <label className="field">
              <span>Price from (naira)</span>
              <input name="price_from" inputMode="decimal" required placeholder="15000" />
            </label>
            <label className="field">
              <span>Up to (optional)</span>
              <input name="price_to" inputMode="decimal" placeholder="35000" />
            </label>
          </div>
          <div className="field-row">
            <label className="field">
              <span>Per (optional)</span>
              <input name="unit" maxLength={40} placeholder="per tap" />
            </label>
            <label className="field">
              <span>Order on the page (0 is first)</span>
              <input name="sort_order" inputMode="numeric" defaultValue="0" />
            </label>
          </div>
        </ActionForm>
      </div>

      <div className="stack">
        <h2>Your rates</h2>
        {rates.length === 0 ? (
          <p className="empty">No rates yet. The Our Rates section stays hidden on the Home page until you add one.</p>
        ) : (
          <ul className="card link-list">
            {rates.map((rate) => (
              <li key={rate.id}>
                <div className="row-link">
                  <span>
                    <strong>{rate.title}</strong>
                    {rate.active ? null : <span className="muted"> (hidden)</span>}
                    <br />
                    <span className="muted">
                      {rateLabel(rate.price_from, rate.price_to)}
                      {rate.unit ? ` ${rate.unit}` : ""}
                    </span>
                  </span>
                  <span className="row-actions">
                    <ActionForm
                      action={setRateActive}
                      submitLabel={rate.active ? "Hide" : "Show"}
                      submitClassName="btn btn-quiet btn-small"
                      className="inline-form"
                    >
                      <input type="hidden" name="id" value={rate.id} />
                      <input type="hidden" name="active" value={rate.active ? "false" : "true"} />
                    </ActionForm>
                    <ActionForm
                      action={deleteRate}
                      submitLabel="Remove"
                      submitClassName="btn btn-danger btn-small"
                      className="inline-form"
                      confirmText={`Remove "${rate.title}"?`}
                    >
                      <input type="hidden" name="id" value={rate.id} />
                    </ActionForm>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
