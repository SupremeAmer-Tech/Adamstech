"use client";

import { useState, type FormEvent } from "react";
import { company } from "@/lib/company";

const CATEGORIES = ["Maintenance", "New project", "Emergency"] as const;
type Category = (typeof CATEGORIES)[number];

/** Builds a WhatsApp message from the form. No sign-in needed. */
export function QuickOrderForm({ whatsapp }: { whatsapp: string }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>("Maintenance");
  const [details, setDetails] = useState("");

  if (whatsapp === "") {
    return <p className="empty">Quick order is being set up. Please check back soon.</p>;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = [
      `Hello ${company.name}, I would like to place an order.`,
      `Name: ${name.trim()}`,
      `Type: ${category}`,
      `Details: ${details.trim()}`,
    ].join("\n");
    const url = `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <fieldset>
        <legend>What do you need?</legend>
        <div className="choice-row">
          {CATEGORIES.map((option) => (
            <label key={option} className="choice">
              <input
                type="radio"
                name="category"
                value={option}
                checked={category === option}
                onChange={() => setCategory(option)}
              />
              <span>{option}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="field">
        <span>Your name</span>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
      </label>

      <label className="field">
        <span>What is the problem?</span>
        <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={5} required />
      </label>

      <button type="submit" className="btn btn-primary">
        Send on WhatsApp
      </button>
      <p className="muted">Share your location in the WhatsApp chat so we can find you quickly.</p>
    </form>
  );
}
