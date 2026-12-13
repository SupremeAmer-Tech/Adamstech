"use server";

import { revalidatePath } from "next/cache";
import { isOwnImageUrl, isUuid } from "@/actions/util";
import { isPhotoSlot, isReviewDecision, validateRate } from "@/domain/home";
import { dbMessage, done, failed, field, type FormState } from "@/lib/action";
import { authForAction } from "@/lib/session";

function refreshHome(): void {
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/admin/photos");
  revalidatePath("/admin/rates");
}

/** Puts a photo in one of the named places on the site. */
export async function saveSiteImage(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);

  const slot = field(formData, "slot");
  const url = field(formData, "url");
  const alt = field(formData, "alt");
  if (!isPhotoSlot(slot)) return failed("That place on the site was not found.");
  if (url === "") return failed("Choose a picture first.");
  if (!isOwnImageUrl(url)) return failed("The picture could not be used. Please upload it again.");
  if (alt.length > 160) return failed("Keep the picture description under 160 characters.");

  const { error } = await auth.supabase
    .from("site_images")
    .upsert({ slot, url, alt: alt === "" ? null : alt, updated_at: new Date().toISOString() });
  if (error) return failed(dbMessage(error));

  refreshHome();
  return done("Photo saved. It is on the site now.");
}

export async function removeSiteImage(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);
  const slot = field(formData, "slot");
  if (!isPhotoSlot(slot)) return failed("That place on the site was not found.");

  const { error } = await auth.supabase.from("site_images").delete().eq("slot", slot);
  if (error) return failed(dbMessage(error));
  refreshHome();
  return done("Photo removed.");
}

export async function saveRate(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);

  const checked = validateRate({
    title: field(formData, "title"),
    description: field(formData, "description"),
    from: field(formData, "price_from"),
    to: field(formData, "price_to"),
    unit: field(formData, "unit"),
    order: field(formData, "sort_order"),
  });
  if (!checked.ok) return failed(checked.error);

  const { error } = await auth.supabase.from("service_rates").insert({ ...checked.value, active: true });
  if (error) return failed(dbMessage(error));
  refreshHome();
  return done("Rate added to Our Rates on the Home page.");
}

export async function setRateActive(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);
  const id = field(formData, "id");
  if (!isUuid(id)) return failed("Rate not found.");
  const active = field(formData, "active") === "true";

  const { error } = await auth.supabase.from("service_rates").update({ active }).eq("id", id);
  if (error) return failed(dbMessage(error));
  refreshHome();
  return done(active ? "Shown on the site." : "Hidden from the site.");
}

export async function deleteRate(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);
  const id = field(formData, "id");
  if (!isUuid(id)) return failed("Rate not found.");

  const { error } = await auth.supabase.from("service_rates").delete().eq("id", id);
  if (error) return failed(dbMessage(error));
  refreshHome();
  return done("Rate removed.");
}

/** Approve or reject a customer review. The words and the stars never change. */
export async function decideReview(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);
  const id = field(formData, "id");
  const decision = field(formData, "decision");
  if (!isUuid(id)) return failed("Review not found.");
  if (!isReviewDecision(decision)) return failed("Choose approve or reject.");

  const { data, error } = await auth.supabase.from("reviews").update({ status: decision }).eq("id", id).select("id");
  if (error) return failed(dbMessage(error));
  if (!data || data.length === 0) return failed("Review not found.");

  revalidatePath("/");
  revalidatePath("/testimonials");
  revalidatePath("/admin/reviews");
  return done(decision === "approved" ? "Approved. It is on the site." : decision === "rejected" ? "Rejected. It stays hidden." : "Moved back to waiting.");
}
