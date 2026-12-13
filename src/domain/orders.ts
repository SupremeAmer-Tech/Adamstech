// Order categories, the services under each, and validation of a new order.
// The service lists are a starting point based on common plumbing work. Edit them freely.

export const CATEGORIES = ["maintenance", "new_project", "emergency"] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  maintenance: "Maintenance",
  new_project: "New project",
  emergency: "Emergency",
};

export const CATEGORY_HINTS: Record<Category, string> = {
  maintenance: "Repairs and fixes in a home or building that already has plumbing.",
  new_project: "New installations and plumbing for a building or estate.",
  emergency: "Burst pipes, flooding and anything that cannot wait.",
};

export const SERVICES: Record<Category, readonly string[]> = {
  maintenance: [
    "Leak repair",
    "Blocked drain or toilet",
    "Tap or mixer repair or replacement",
    "Toilet or cistern repair",
    "Shower repair",
    "Water heater repair",
    "Low water pressure",
    "Water pump repair",
    "Water tank cleaning or repair",
    "Septic tank or soakaway problem",
    "Other maintenance",
  ],
  new_project: [
    "Plumbing for a new building",
    "Bathroom installation",
    "Kitchen plumbing",
    "Borehole and water supply",
    "Water tank and pump installation",
    "Water heater installation",
    "Drainage, septic tank or soakaway",
    "Estate or commercial plumbing",
    "Other new project",
  ],
  emergency: [
    "Burst pipe",
    "Flooding or major leak",
    "Sewage overflow",
    "No water supply",
    "Other emergency",
  ],
};

export interface OrderValues {
  category: Category;
  service: string;
  description: string;
  address: string;
  landmark: string | null;
  lat: number;
  lng: number;
  country: string | null;
}

export type OrderErrors = Partial<Record<"category" | "service" | "description" | "address" | "landmark" | "location", string>>;

export type OrderResult = { ok: true; value: OrderValues } | { ok: false; errors: OrderErrors };

export function isCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORIES as readonly string[]).includes(value);
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function validateOrder(input: unknown): OrderResult {
  const raw = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const errors: OrderErrors = {};

  const category = raw.category;
  if (!isCategory(category)) {
    errors.category = "Choose what kind of job this is.";
  }

  const service = text(raw.service);
  if (isCategory(category) && !SERVICES[category].includes(service)) {
    errors.service = "Choose the service you need.";
  }

  const description = text(raw.description);
  if (description.length < 10) {
    errors.description = "Describe the problem in at least 10 characters.";
  } else if (description.length > 2000) {
    errors.description = "Keep the description under 2000 characters.";
  }

  const address = text(raw.address);
  if (address.length < 3) {
    errors.address = "Add the address of the job.";
  } else if (address.length > 300) {
    errors.address = "Keep the address under 300 characters.";
  }

  const landmark = text(raw.landmark);
  if (landmark.length > 200) {
    errors.landmark = "Keep the landmark under 200 characters.";
  }

  const lat = raw.lat;
  const lng = raw.lng;
  const validCoords =
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0);
  if (!validCoords) {
    errors.location = "Choose the job location on the map.";
  }

  if (Object.keys(errors).length > 0 || !isCategory(category) || !validCoords) {
    return { ok: false, errors };
  }

  const country = text(raw.country);
  return {
    ok: true,
    value: {
      category,
      service,
      description,
      address,
      landmark: landmark === "" ? null : landmark,
      lat: lat as number,
      lng: lng as number,
      country: country === "" ? null : country.slice(0, 80),
    },
  };
}
