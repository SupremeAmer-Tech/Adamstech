import { company } from "@/lib/company";
import { env, hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { PaymentSettings, SiteSettings } from "@/types/database";

const EMPTY: SiteSettings = {
  about: null,
  years_experience: null,
  cac_number: null,
  address: null,
  email: null,
  phone: null,
  whatsapp: null,
  facebook_url: null,
  instagram_url: null,
  x_url: null,
  tiktok_url: null,
};

/** Company details the admin edits in Admin > Settings. */
export async function getSiteSettings(): Promise<SiteSettings> {
  if (!hasSupabase) return EMPTY;
  const supabase = await createClient();
  const { data } = await supabase.from("site_settings").select("*").maybeSingle();
  return { ...EMPTY, ...((data ?? {}) as Partial<SiteSettings>) };
}

export interface Contact {
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  socials: { label: string; href: string }[];
}

/** Contact details: the admin's settings first, then the .env values, then company.ts. */
export async function getContact(): Promise<Contact> {
  const s = await getSiteSettings();
  return {
    phone: (s.phone ?? "").replace(/[^\d+]/g, "") || env.phoneNumber,
    whatsapp: (s.whatsapp ?? "").replace(/\D/g, "") || env.whatsappNumber,
    email: s.email || company.email,
    address: s.address || company.address,
    socials: [
      { label: "Facebook", href: s.facebook_url ?? "" },
      { label: "Instagram", href: s.instagram_url ?? "" },
      { label: "X", href: s.x_url ?? "" },
      { label: "TikTok", href: s.tiktok_url ?? "" },
    ].filter((link) => /^https:\/\//.test(link.href)),
  };
}

/** Bank details for transfers. Only signed-in users can read them. */
export async function getPaymentSettings(): Promise<PaymentSettings | null> {
  if (!hasSupabase) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("payment_settings").select("*").maybeSingle();
  return (data as PaymentSettings | null) ?? null;
}
