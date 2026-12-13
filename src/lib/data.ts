import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Project, ProjectPhoto, ProjectWithPhotos, Review, ReviewStats, ServiceRate, SiteImage, TeamMember } from "@/types/database";

/** Newest projects first. Pass a limit for the Home page (3), none for the Projects page. */
export async function getProjects(limit?: number): Promise<Project[]> {
  if (!hasSupabase) return [];
  const supabase = await createClient();
  const base = supabase.from("projects").select("*").order("created_at", { ascending: false });
  const { data } = limit ? await base.limit(limit) : await base;
  return (data ?? []) as Project[];
}

/** Newest projects with every photo (the cover first). Pass a limit for the Home page (3). */
export async function getProjectsWithPhotos(limit?: number): Promise<ProjectWithPhotos[]> {
  const projects = await getProjects(limit);
  if (projects.length === 0) return [];
  const supabase = await createClient();
  // Before 004_home.sql has been run this query fails, and projects simply show their cover.
  const { data } = await supabase
    .from("project_photos")
    .select("id, project_id, url, sort_order")
    .in(
      "project_id",
      projects.map((p) => p.id),
    )
    .order("sort_order", { ascending: true });
  const photos = (data ?? []) as ProjectPhoto[];
  return projects.map((project) => {
    const urls = photos.filter((p) => p.project_id === project.id).map((p) => p.url);
    const all = project.cover_url ? [project.cover_url, ...urls.filter((u) => u !== project.cover_url)] : urls;
    return { ...project, photos: all };
  });
}

/** Newest approved reviews first. Pass a limit for the Home page, none for the Testimonials page. */
export async function getReviews(limit?: number): Promise<Review[]> {
  if (!hasSupabase) return [];
  const supabase = await createClient();
  // A signed-in customer can also read their own waiting review, so ask for approved ones only.
  const base = supabase
    .from("reviews")
    .select("id, author_name, rating, comment, created_at, status")
    .eq("status", "approved")
    .order("created_at", { ascending: false });
  const { data, error } = limit ? await base.limit(limit) : await base;
  if (!error) return (data ?? []) as Review[];
  // 004_home.sql has not been run yet: every review is public then.
  const legacy = supabase.from("reviews").select("*").order("created_at", { ascending: false });
  const fallback = limit ? await legacy.limit(limit) : await legacy;
  return (fallback.data ?? []) as Review[];
}

/** Photos the admin placed on the site, keyed by slot name. */
export async function getSiteImages(): Promise<Record<string, SiteImage>> {
  if (!hasSupabase) return {};
  const supabase = await createClient();
  const { data } = await supabase.from("site_images").select("slot, url, alt");
  const map: Record<string, SiteImage> = {};
  for (const row of (data ?? []) as SiteImage[]) map[row.slot] = row;
  return map;
}

/** Active rates in the order the admin set. */
export async function getRates(): Promise<ServiceRate[]> {
  if (!hasSupabase) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("service_rates")
    .select("*")
    .eq("active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  return (data ?? []) as ServiceRate[];
}

export async function getReviewStats(): Promise<ReviewStats> {
  const empty: ReviewStats = { total: 0, average: 0 };
  if (!hasSupabase) return empty;
  const supabase = await createClient();
  const { data } = await supabase.from("review_stats").select("total, average").maybeSingle();
  if (!data) return empty;
  const row = data as { total: number | string; average: number | string };
  return { total: Number(row.total), average: Number(row.average) };
}

export async function getTeam(): Promise<TeamMember[]> {
  if (!hasSupabase) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("team_members").select("*").order("sort_order", { ascending: true });
  return (data ?? []) as TeamMember[];
}
