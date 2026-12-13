"use server";

import { revalidatePath } from "next/cache";
import { isOwnImageUrl, isUuid, wholeNumber } from "@/actions/util";
import { isProjectCategory } from "@/domain/home";
import { dbMessage, done, failed, field, type FormState } from "@/lib/action";
import { authForAction } from "@/lib/session";

function refreshPublicPages(): void {
  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath("/about");
  revalidatePath("/admin/projects");
  revalidatePath("/admin/team");
}

export async function saveProject(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);

  const title = field(formData, "title");
  const description = field(formData, "description");
  const location = field(formData, "location");
  const category = field(formData, "category");
  const completed = field(formData, "completed_on");
  const cover = field(formData, "cover_url");
  const extra = formData
    .getAll("photo_url")
    .filter((value): value is string => typeof value === "string" && value.trim() !== "")
    .map((value) => value.trim());

  if (title.length < 2 || title.length > 120) return failed("Give the project a title of 2 to 120 characters.");
  if (description.length > 2000) return failed("Keep the description under 2000 characters.");
  if (location.length > 120) return failed("Keep the location under 120 characters.");
  if (category !== "" && !isProjectCategory(category)) return failed("Pick a category from the list.");
  if (completed !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(completed)) return failed("Enter the completion date again.");
  if (cover !== "" && !isOwnImageUrl(cover)) return failed("The cover photo could not be used. Please upload it again.");
  if (extra.length > 12) return failed("Add up to 12 more photos to a project.");
  if (extra.some((url) => !isOwnImageUrl(url))) return failed("One of the photos could not be used. Please upload it again.");

  const { data, error } = await auth.supabase
    .from("projects")
    .insert({
      title,
      description: description === "" ? null : description,
      location: location === "" ? null : location,
      cover_url: cover === "" ? null : cover,
      category: category === "" ? null : category,
      completed_on: completed === "" ? null : completed,
    })
    .select("id")
    .single();
  if (error || !data) return failed(dbMessage(error));

  if (extra.length > 0) {
    const rows = extra.map((url, index) => ({ project_id: (data as { id: string }).id, url, sort_order: index + 1 }));
    const photos = await auth.supabase.from("project_photos").insert(rows);
    if (photos.error) {
      // Do not leave a half-saved project behind.
      await auth.supabase.from("projects").delete().eq("id", (data as { id: string }).id);
      return failed(dbMessage(photos.error));
    }
  }

  refreshPublicPages();
  return done("Project posted. It is now on the Home and Projects pages.");
}

export async function deleteProject(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);
  const id = field(formData, "id");
  if (!isUuid(id)) return failed("Project not found.");

  const { error } = await auth.supabase.from("projects").delete().eq("id", id);
  if (error) return failed(dbMessage(error));
  refreshPublicPages();
  return done("Project removed.");
}

export async function saveTeamMember(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);

  const name = field(formData, "name");
  const jobTitle = field(formData, "job_title");
  const bio = field(formData, "bio");
  const photo = field(formData, "photo_url");
  const order = wholeNumber(field(formData, "sort_order") || "0");
  if (name.length < 2 || name.length > 100) return failed("Enter the person's name.");
  if (jobTitle.length < 2 || jobTitle.length > 100) return failed("Enter their role, for example Managing Director.");
  if (bio.length > 1500) return failed("Keep the history under 1500 characters.");
  if (photo !== "" && !isOwnImageUrl(photo)) return failed("The photo could not be used. Please upload it again.");
  if (order === null || order < 0 || order > 999) return failed("Order must be a number from 0 to 999.");

  const { error } = await auth.supabase.from("team_members").insert({
    name,
    job_title: jobTitle,
    bio: bio === "" ? null : bio,
    photo_url: photo === "" ? null : photo,
    sort_order: order,
  });
  if (error) return failed(dbMessage(error));

  refreshPublicPages();
  return done("Added to the About page.");
}

export async function deleteTeamMember(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);
  const id = field(formData, "id");
  if (!isUuid(id)) return failed("Person not found.");

  const { error } = await auth.supabase.from("team_members").delete().eq("id", id);
  if (error) return failed(dbMessage(error));
  refreshPublicPages();
  return done("Removed.");
}

export async function addKnowledge(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);

  const title = field(formData, "title");
  const content = field(formData, "content");
  if (title.length < 1 || title.length > 120) return failed("Give this a short title.");
  if (content.length < 1 || content.length > 4000) return failed("Write the information in up to 4000 characters.");

  const { error } = await auth.supabase.from("ai_knowledge").insert({ title, content });
  if (error) return failed(dbMessage(error));
  revalidatePath("/admin/knowledge");
  return done("Added. The assistant can use this straight away.");
}

export async function deleteKnowledge(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);
  const id = field(formData, "id");
  if (!isUuid(id)) return failed("Entry not found.");

  const { error } = await auth.supabase.from("ai_knowledge").delete().eq("id", id);
  if (error) return failed(dbMessage(error));
  revalidatePath("/admin/knowledge");
  return done("Removed.");
}

export async function saveSiteSettings(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);

  const about = field(formData, "about");
  const yearsText = field(formData, "years_experience");
  const years = yearsText === "" ? null : wholeNumber(yearsText);
  const cac = field(formData, "cac_number");
  const address = field(formData, "address");
  const email = field(formData, "email");
  const phone = field(formData, "phone");
  const whatsapp = field(formData, "whatsapp");
  const socials = {
    facebook_url: field(formData, "facebook_url"),
    instagram_url: field(formData, "instagram_url"),
    x_url: field(formData, "x_url"),
    tiktok_url: field(formData, "tiktok_url"),
  };
  for (const value of Object.values(socials)) {
    if (value !== "" && (!/^https:\/\/[^\s]+$/.test(value) || value.length > 200)) {
      return failed("Social links must start with https:// and be under 200 characters.");
    }
  }

  if (about.length > 3000) return failed("Keep the about text under 3000 characters.");
  if (years === null && yearsText !== "") return failed("Years of experience must be a whole number.");
  if (years !== null && (years < 0 || years > 100)) return failed("Years of experience must be between 0 and 100.");
  if (cac.length > 40) return failed("The CAC number is too long.");
  if (address.length > 300) return failed("Keep the address under 300 characters.");
  if (email !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return failed("Enter a valid email address.");
  if (email.length > 120) return failed("The email address is too long.");
  if (phone !== "" && !/^\+?[0-9 ()-]{7,30}$/.test(phone)) return failed("Enter a valid phone number.");
  if (whatsapp !== "" && !/^\+?[0-9 ]{7,20}$/.test(whatsapp)) return failed("Enter the WhatsApp number with country code, digits only.");

  const empty = (value: string): string | null => (value === "" ? null : value);
  const { error } = await auth.supabase
    .from("site_settings")
    .update({
      about: empty(about),
      years_experience: years,
      cac_number: empty(cac),
      address: empty(address),
      email: empty(email),
      phone: empty(phone),
      whatsapp: empty(whatsapp),
      facebook_url: empty(socials.facebook_url),
      instagram_url: empty(socials.instagram_url),
      x_url: empty(socials.x_url),
      tiktok_url: empty(socials.tiktok_url),
      updated_at: new Date().toISOString(),
    })
    .eq("id", true);
  if (error) return failed(dbMessage(error));

  revalidatePath("/", "layout");
  return done("Company details saved.");
}

export async function savePaymentSettings(_previous: FormState, formData: FormData): Promise<FormState> {
  const auth = await authForAction(["admin"]);
  if (!auth.ok) return failed(auth.error);

  const bank = field(formData, "bank_name");
  const accountName = field(formData, "account_name");
  const accountNumber = field(formData, "account_number");
  const instructions = field(formData, "instructions");
  if (bank.length > 80) return failed("The bank name is too long.");
  if (accountName.length > 120) return failed("The account name is too long.");
  if (accountNumber.length > 30) return failed("The account number is too long.");
  if (instructions.length > 500) return failed("Keep the instructions under 500 characters.");

  const empty = (value: string): string | null => (value === "" ? null : value);
  const { error } = await auth.supabase
    .from("payment_settings")
    .update({
      bank_name: empty(bank),
      account_name: empty(accountName),
      account_number: empty(accountNumber),
      instructions: empty(instructions),
      updated_at: new Date().toISOString(),
    })
    .eq("id", true);
  if (error) return failed(dbMessage(error));

  revalidatePath("/orders/[id]", "page");
  return done("Bank details saved.");
}
