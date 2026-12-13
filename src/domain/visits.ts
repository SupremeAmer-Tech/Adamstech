/**
 * Rules for the visitor statistics, with no database or network in them so they can be tested.
 * Nothing here keeps an IP address or a full user-agent string: only a device type and a browser name.
 */

export type Device = "mobile" | "tablet" | "desktop";

export interface AgentInfo {
  bot: boolean;
  device: Device;
  browser: string;
}

const BOT =
  /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python-requests|axios|node-fetch|go-http|vercel|prerender|scan/i;

/** Works out the device type and browser name, and whether the visitor is a robot. */
export function readUserAgent(userAgent: string | null | undefined): AgentInfo {
  const ua = (userAgent ?? "").trim();
  if (ua === "" || BOT.test(ua)) return { bot: true, device: "desktop", browser: "Other" };

  let device: Device = "desktop";
  if (/ipad|tablet/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua))) device = "tablet";
  else if (/mobi|iphone|ipod|android/i.test(ua)) device = "mobile";

  let browser = "Other";
  if (/FBAN|FBAV/i.test(ua)) browser = "Facebook app";
  else if (/Instagram/i.test(ua)) browser = "Instagram app";
  else if (/Edg(e|A|iOS)?\//.test(ua)) browser = "Edge";
  else if (/OPR\/|Opera/i.test(ua)) browser = "Opera";
  else if (/SamsungBrowser/i.test(ua)) browser = "Samsung Internet";
  else if (/Firefox|FxiOS/i.test(ua)) browser = "Firefox";
  else if (/CriOS|Chrome\//.test(ua)) browser = "Chrome";
  else if (/Safari\//.test(ua)) browser = "Safari";

  return { bot: false, device, browser };
}

// Pages that are not counted: the admin's own screens, the site's plumbing, and sign-in hand-offs.
const UNCOUNTED = ["/admin", "/api", "/auth", "/_next", "/payments"];
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

/**
 * Cleans a page path for counting. Returns null when the page should not be counted.
 * Query strings and ids are dropped, so /orders/<id> is counted as /orders/:id and nothing private is kept.
 */
export function cleanPath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return null;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(raw)) return null;

  let path = raw.split("#")[0]?.split("?")[0] ?? "";
  path = path.replace(UUID, ":id");
  if (path.length > 1) path = path.replace(/\/+$/, "");
  if (path === "" || path.length > 200) return null;
  if (UNCOUNTED.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) return null;
  return path;
}

export function isVisitorId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(value);
}

/** The website name a visitor came from, or null for direct visits and links from this site. */
export function referrerHost(raw: unknown, ownHosts: readonly string[]): string | null {
  if (typeof raw !== "string" || raw === "") return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const host = url.host.toLowerCase().replace(/^www\./, "");
    if (host === "" || host.length > 120) return null;
    const own = ownHosts.map((h) => h.toLowerCase().replace(/^www\./, ""));
    return own.includes(host) ? null : host;
  } catch {
    return null;
  }
}

export interface VisitInput {
  visitorId: string;
  path: string;
  referrerHost: string | null;
}

/** Reads the small message the browser sends for each page view. */
export function parseVisit(body: unknown, ownHosts: readonly string[]): VisitInput | null {
  if (typeof body !== "object" || body === null) return null;
  const record = body as Record<string, unknown>;
  if (!isVisitorId(record.vid)) return null;
  const path = cleanPath(record.path);
  if (path === null) return null;
  return { visitorId: record.vid, path, referrerHost: referrerHost(record.ref, ownHosts) };
}

/** A two-letter country code from the hosting network, or null. */
export function cleanCountry(value: string | null | undefined): string | null {
  const code = (value ?? "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) && code !== "XX" ? code : null;
}

/** The city name from the hosting network, which sends it URL-encoded. */
export function cleanCity(value: string | null | undefined): string | null {
  if (!value) return null;
  let text = value;
  try {
    text = decodeURIComponent(value);
  } catch {
    // Keep the text as it came.
  }
  // eslint-disable-next-line no-control-regex
  text = text.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  return text === "" ? null : text.slice(0, 80);
}

// ---- What the admin's Visitors page shows ----

export interface Count {
  visits: number;
  visitors: number;
}

export interface VisitorStats {
  days: number;
  live: number;
  today: Count;
  yesterday: Count;
  period: Count & { signedIn: number };
  daily: { day: string; visits: number; visitors: number }[];
  topPages: { path: string; visits: number; visitors: number }[];
  referrers: { host: string; visits: number }[];
  countries: { country: string; visitors: number }[];
  cities: { city: string; country: string | null; visitors: number }[];
  devices: { device: string; visitors: number }[];
  browsers: { browser: string; visitors: number }[];
  recent: {
    at: string;
    path: string;
    country: string | null;
    city: string | null;
    device: string;
    browser: string | null;
    signedIn: boolean;
    visitor: string;
  }[];
}

const num = (value: unknown): number => (typeof value === "number" && Number.isFinite(value) ? value : 0);
const text = (value: unknown): string => (typeof value === "string" ? value : "");
const maybe = (value: unknown): string | null => (typeof value === "string" && value !== "" ? value : null);
const rec = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.map(rec) : []);

/** Turns the database's answer into a typed object, with zeros and empty lists where anything is missing. */
export function readVisitorStats(json: unknown): VisitorStats {
  const raw = rec(json);
  const count = (value: unknown): Count => ({ visits: num(rec(value).visits), visitors: num(rec(value).visitors) });
  return {
    days: num(raw.days) || 30,
    live: num(raw.live),
    today: count(raw.today),
    yesterday: count(raw.yesterday),
    period: { ...count(raw.period), signedIn: num(rec(raw.period).signed_in) },
    daily: list(raw.daily).map((d) => ({ day: text(d.day), visits: num(d.visits), visitors: num(d.visitors) })),
    topPages: list(raw.top_pages).map((d) => ({ path: text(d.path), visits: num(d.visits), visitors: num(d.visitors) })),
    referrers: list(raw.referrers).map((d) => ({ host: text(d.host), visits: num(d.visits) })),
    countries: list(raw.countries).map((d) => ({ country: text(d.country), visitors: num(d.visitors) })),
    cities: list(raw.cities).map((d) => ({ city: text(d.city), country: maybe(d.country), visitors: num(d.visitors) })),
    devices: list(raw.devices).map((d) => ({ device: text(d.device), visitors: num(d.visitors) })),
    browsers: list(raw.browsers).map((d) => ({ browser: text(d.browser), visitors: num(d.visitors) })),
    recent: list(raw.recent).map((d) => ({
      at: text(d.at),
      path: text(d.path),
      country: maybe(d.country),
      city: maybe(d.city),
      device: text(d.device),
      browser: maybe(d.browser),
      signedIn: d.signed_in === true,
      visitor: text(d.visitor),
    })),
  };
}

/** The change from yesterday as a short phrase, or null when there is nothing to compare. */
export function changeLabel(today: number, yesterday: number): string | null {
  if (yesterday === 0) return today === 0 ? null : "New today";
  const percent = Math.round(((today - yesterday) / yesterday) * 100);
  if (percent === 0) return "Same as yesterday";
  return `${percent > 0 ? "+" : ""}${percent}% from yesterday`;
}
