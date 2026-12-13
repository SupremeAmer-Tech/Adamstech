import { NextResponse } from "next/server";
import { cleanCity, cleanCountry, parseVisit, readUserAgent } from "@/domain/visits";
import { env, hasSupabase } from "@/lib/env";
import { hasServiceRole } from "@/lib/server-env";
import { createAdminClient } from "@/lib/supabase/admin";
import { getViewer } from "@/lib/viewer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// A visitor cannot fill the table: at most 60 page views in ten minutes per visitor id, per server instance.
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 60;
const seen = new Map<string, { count: number; resetAt: number }>();

function allowed(visitorId: string): boolean {
  const now = Date.now();
  if (seen.size > 5000) {
    for (const [key, value] of seen) if (value.resetAt < now) seen.delete(key);
  }
  const entry = seen.get(visitorId);
  if (!entry || entry.resetAt < now) {
    seen.set(visitorId, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  entry.count += 1;
  return entry.count <= LIMIT;
}

const done = () => new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });

/**
 * Records one page view. It keeps no IP address and sets no cookie.
 * Robots, admins and pages that should not be counted are quietly ignored.
 */
export async function POST(request: Request) {
  if (!hasSupabase || !hasServiceRole) return done();

  const agent = readUserAgent(request.headers.get("user-agent"));
  if (agent.bot) return done();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const ownHosts = [request.headers.get("host") ?? ""];
  try {
    ownHosts.push(new URL(env.siteUrl).host);
  } catch {
    // The site address is not set. The request's own host is enough.
  }
  const visit = parseVisit(body, ownHosts);
  if (!visit) return done();
  if (!allowed(visit.visitorId)) return done();

  // The owner browsing their own site should not look like traffic.
  const viewer = await getViewer();
  if (viewer.role === "admin") return done();

  const admin = createAdminClient();
  const { error } = await admin.from("site_visits").insert({
    visitor_id: visit.visitorId,
    user_id: viewer.userId,
    path: visit.path,
    referrer_host: visit.referrerHost,
    country: cleanCountry(request.headers.get("x-vercel-ip-country")),
    city: cleanCity(request.headers.get("x-vercel-ip-city")),
    device: agent.device,
    browser: agent.browser,
  });
  if (error) console.error("Could not record a visit", error.message);

  // Old rows are cleared out now and then, so there is no schedule to set up.
  if (Math.random() < 0.01) void admin.rpc("prune_site_visits");

  return done();
}
