// Pure helpers for the Home page content the admin manages: photo slots, project
// categories and rates. No framework code here, so it can be tested on its own.

import { formatMoney, toMinor } from "./money.ts";

export interface PhotoSlot {
  slot: string;
  label: string;
  hint: string;
}

/** Every place on the site where the admin can put a photo. */
export const PHOTO_SLOTS: readonly PhotoSlot[] = [
  { slot: "hero", label: "Home banner", hint: "A wide, bright photo of a finished bathroom. Shown at the top of the Home page." },
  { slot: "about", label: "About us", hint: "A photo of your team or one of your best installations." },
  { slot: "banner", label: "Wide photo band", hint: "A wide photo that separates sections, for example pipework or a plant room." },
  { slot: "why", label: "Why choose us", hint: "A photo of careful, tidy workmanship." },
  { slot: "service-leaks", label: "Service: leak detection and repair", hint: "A pipe, joint or valve being repaired." },
  { slot: "service-drains", label: "Service: blocked drains and toilets", hint: "A toilet, WC or drainage work." },
  { slot: "service-tanks", label: "Service: tanks, pumps and boreholes", hint: "A tank, booster pump or borehole pipework." },
  { slot: "service-heaters", label: "Service: water heaters", hint: "A fitted water heater." },
  { slot: "service-bathrooms", label: "Service: bathrooms and kitchens", hint: "A finished bathroom, shower, bath or basin." },
  { slot: "service-buildings", label: "Service: new buildings and renovations", hint: "First-fix pipework or a building site." },
  { slot: "service-estates", label: "Service: estate and office upkeep", hint: "A plant room, estate or commercial building." },
  { slot: "service-emergency", label: "Service: emergency call-outs", hint: "A plumber at work on an urgent repair." },
];

export function isPhotoSlot(value: string): boolean {
  return PHOTO_SLOTS.some((s) => s.slot === value);
}

export const PROJECT_CATEGORIES = [
  "Bathrooms",
  "Kitchens",
  "Water supply",
  "Drainage and sewage",
  "Water heating",
  "Estates and commercial",
  "Repairs",
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export function isProjectCategory(value: string): value is ProjectCategory {
  return (PROJECT_CATEGORIES as readonly string[]).includes(value);
}

export interface RateInput {
  title: string;
  description: string;
  from: string;
  to: string;
  unit: string;
  order: string;
}

export type RateResult =
  | { ok: true; value: { title: string; description: string | null; price_from: number; price_to: number | null; unit: string | null; sort_order: number } }
  | { ok: false; error: string };

/** Checks a rate typed by the admin. Prices are typed in naira and stored in kobo. */
export function validateRate(input: RateInput): RateResult {
  const title = input.title.trim();
  const description = input.description.trim();
  const unit = input.unit.trim();
  if (title.length < 2 || title.length > 80) return { ok: false, error: "Give the rate a name of 2 to 80 characters." };
  if (description.length > 300) return { ok: false, error: "Keep the description under 300 characters." };
  if (unit.length > 40) return { ok: false, error: "Keep the unit under 40 characters, for example per tap." };

  const from = toMinor(input.from.trim());
  if (from === null || from < 0) return { ok: false, error: "Enter the starting price as a number, for example 15000." };
  let to: number | null = null;
  if (input.to.trim() !== "") {
    to = toMinor(input.to.trim());
    if (to === null || to < 0) return { ok: false, error: "Enter the highest price as a number, or leave it empty." };
    if (to < from) return { ok: false, error: "The highest price cannot be lower than the starting price." };
  }

  const orderText = input.order.trim() === "" ? "0" : input.order.trim();
  if (!/^\d{1,3}$/.test(orderText)) return { ok: false, error: "Order must be a number from 0 to 999." };

  return {
    ok: true,
    value: {
      title,
      description: description === "" ? null : description,
      price_from: from,
      price_to: to === null || to === from ? null : to,
      unit: unit === "" ? null : unit,
      sort_order: Number(orderText),
    },
  };
}

/** "From ₦15,000", or "₦15,000 to ₦35,000" when there is a range. */
export function rateLabel(priceFrom: number, priceTo: number | null): string {
  const from = formatMoney(priceFrom, "NGN");
  if (priceTo === null || priceTo <= priceFrom) return `From ${from}`;
  return `${from} to ${formatMoney(priceTo, "NGN")}`;
}

/** The decision an admin can make about a review. */
export type ReviewDecision = "approved" | "rejected" | "pending";

export function isReviewDecision(value: string): value is ReviewDecision {
  return value === "approved" || value === "rejected" || value === "pending";
}

/** Splits an average rating into five fills (0 to 1) for drawing partial stars. */
export function starFills(value: number): number[] {
  const clamped = Math.min(5, Math.max(0, Number.isFinite(value) ? value : 0));
  return [0, 1, 2, 3, 4].map((i) => Math.min(1, Math.max(0, clamped - i)));
}

/** Groups items into pages of a given size, for the testimonial carousel. */
export function chunk<T>(items: readonly T[], size: number): T[][] {
  if (size < 1) return [];
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += size) pages.push(items.slice(i, i + size));
  return pages;
}
