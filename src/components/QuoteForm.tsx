"use client";

import { useState } from "react";
import { CURRENCIES, formatMoney, toMinor, type LineItem } from "@/domain/money";
import type { FormState } from "@/lib/action";
import { ActionForm } from "./ActionForm";

interface Row {
  description: string;
  qty: string;
  price: string;
}

interface Props {
  jobId: string;
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  submitLabel: string;
  /** Show the note box (quotes have one, invoices do not). */
  withNote?: boolean;
}

const BLANK: Row = { description: "", qty: "1", price: "" };

/** Line items for a quote or an invoice. Amounts are typed in naira (or other currency) and sent as minor units. */
export function QuoteForm({ jobId, action, submitLabel, withNote = false }: Props) {
  const [rows, setRows] = useState<Row[]>([{ ...BLANK }]);
  const [currency, setCurrency] = useState<string>("NGN");

  function update(index: number, patch: Partial<Row>) {
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  const items: LineItem[] = [];
  let total = 0;
  for (const row of rows) {
    const qty = /^\d{1,4}$/.test(row.qty) ? Number(row.qty) : null;
    const price = toMinor(row.price);
    if (row.description.trim() !== "" && qty !== null && qty > 0 && price !== null) {
      items.push({ description: row.description.trim(), qty, unit_price_minor: price });
      total += qty * price;
    }
  }

  return (
    <ActionForm
      action={action}
      submitLabel={submitLabel}
      resetOnSuccess
      onSuccess={() => setRows([{ ...BLANK }])}
      className="form form-wide"
    >
      <input type="hidden" name="job_id" value={jobId} />
      <input type="hidden" name="items" value={JSON.stringify(items)} />

      <label className="field">
        <span>Currency</span>
        <select name="currency" value={currency} onChange={(event) => setCurrency(event.target.value)}>
          {CURRENCIES.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
      </label>

      <div className="stack">
        {rows.map((row, index) => (
          <div key={index} className="item-row">
            <label className="field item-desc">
              <span>Item {index + 1}</span>
              <input
                value={row.description}
                maxLength={200}
                onChange={(event) => update(index, { description: event.target.value })}
                placeholder="Labour, pipes, fittings..."
              />
            </label>
            <label className="field item-qty">
              <span>Qty</span>
              <input
                value={row.qty}
                inputMode="numeric"
                onChange={(event) => update(index, { qty: event.target.value })}
              />
            </label>
            <label className="field item-price">
              <span>Unit price</span>
              <input
                value={row.price}
                inputMode="decimal"
                onChange={(event) => update(index, { price: event.target.value })}
                placeholder="0.00"
              />
            </label>
            {rows.length > 1 ? (
              <button
                type="button"
                className="link-button"
                onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
              >
                Remove
              </button>
            ) : null}
          </div>
        ))}
        <div>
          <button
            type="button"
            className="btn btn-quiet btn-small"
            onClick={() => setRows((current) => [...current, { ...BLANK }])}
            disabled={rows.length >= 40}
          >
            Add another item
          </button>
        </div>
      </div>

      <p>
        <strong>Total: {formatMoney(total, currency)}</strong>
        {items.length < rows.filter((row) => row.description.trim() !== "" || row.price !== "").length ? (
          <span className="form-error"> Some rows are incomplete and will be left out.</span>
        ) : null}
      </p>

      {withNote ? (
        <label className="field">
          <span>Note to the customer (optional)</span>
          <textarea name="note" rows={3} maxLength={1000} />
        </label>
      ) : null}
    </ActionForm>
  );
}
