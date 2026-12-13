// Every value comes from .env.local (see .env.example).
// NEXT_PUBLIC_ variables must be read as `process.env.NEXT_PUBLIC_NAME` so Next.js can inline them.
// Secret keys are NOT here: they live in server-env.ts so they can never reach the browser.

export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
  whatsappNumber: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, ""),
  phoneNumber: (process.env.NEXT_PUBLIC_PHONE_NUMBER ?? "").replace(/[^\d+]/g, ""),
  builderUrl: process.env.NEXT_PUBLIC_BUILDER_URL ?? "",
  googleMapsKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "",
  // "DEMO_MAP_ID" works for testing. Create your own Map ID in Google Cloud for production.
  googleMapId: process.env.NEXT_PUBLIC_GOOGLE_MAP_ID ?? "DEMO_MAP_ID",
};

/** False until the Supabase keys are filled in. Pages then show empty states instead of crashing. */
export const hasSupabase: boolean = env.supabaseUrl !== "" && env.supabaseAnonKey !== "";

export const hasMaps: boolean = env.googleMapsKey !== "";
