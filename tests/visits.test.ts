import assert from "node:assert/strict";
import { test } from "node:test";
import {
  changeLabel,
  cleanCity,
  cleanCountry,
  cleanPath,
  parseVisit,
  readUserAgent,
  readVisitorStats,
  referrerHost,
} from "../src/domain/visits.ts";

const CHROME_WIN = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
const SAFARI_IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const CHROME_ANDROID = "Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const EDGE = `${CHROME_WIN} Edg/130.0.0.0`;

test("user agents become a device and a browser", () => {
  assert.deepEqual(readUserAgent(CHROME_WIN), { bot: false, device: "desktop", browser: "Chrome" });
  assert.deepEqual(readUserAgent(SAFARI_IPHONE), { bot: false, device: "mobile", browser: "Safari" });
  assert.deepEqual(readUserAgent(CHROME_ANDROID), { bot: false, device: "mobile", browser: "Chrome" });
  assert.equal(readUserAgent(EDGE).browser, "Edge");
  assert.equal(readUserAgent("Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1").device, "tablet");
});

test("robots and empty user agents are not counted", () => {
  for (const ua of ["Googlebot/2.1", "curl/8.4.0", "", null, undefined, "Mozilla/5.0 HeadlessChrome/120", "Mozilla/5.0 (compatible; bingbot/2.0)"]) {
    assert.equal(readUserAgent(ua as string | null | undefined).bot, true, String(ua));
  }
});

test("cleanPath keeps public pages and drops private details", () => {
  assert.equal(cleanPath("/"), "/");
  assert.equal(cleanPath("/projects"), "/projects");
  assert.equal(cleanPath("/projects/"), "/projects");
  assert.equal(cleanPath("/orders/new?category=emergency#top"), "/orders/new");
  assert.equal(cleanPath("/orders/3f2c9a4e-1b7d-4c55-9a0e-6d1f2b8c7e90"), "/orders/:id");
});

test("cleanPath refuses admin, api and odd paths", () => {
  for (const bad of ["/admin", "/admin/jobs/1", "/api/visit", "/auth/callback", "/payments/callback", "//evil.com", "x", "", null, 5, "/a\nb", "/a\\b", `/${"a".repeat(250)}`]) {
    assert.equal(cleanPath(bad), null, String(bad));
  }
  assert.equal(cleanPath("/administration"), "/administration");
});

test("referrerHost names the other site and ignores this one", () => {
  const own = ["adamstech-plumbing-ltd.vercel.app"];
  assert.equal(referrerHost("https://www.google.com/search?q=plumber", own), "google.com");
  assert.equal(referrerHost("https://l.instagram.com/?u=x", own), "l.instagram.com");
  assert.equal(referrerHost("https://adamstech-plumbing-ltd.vercel.app/about", own), null);
  assert.equal(referrerHost("", own), null);
  assert.equal(referrerHost("javascript:alert(1)", own), null);
  assert.equal(referrerHost("not a url", own), null);
});

test("parseVisit accepts a good message and rejects the rest", () => {
  const own = ["site.test"];
  assert.deepEqual(parseVisit({ vid: "abcd1234-efgh", path: "/about", ref: "https://google.com/" }, own), {
    visitorId: "abcd1234-efgh",
    path: "/about",
    referrerHost: "google.com",
  });
  assert.equal(parseVisit({ vid: "short", path: "/about" }, own), null);
  assert.equal(parseVisit({ vid: "abcd1234-efgh", path: "/admin" }, own), null);
  assert.equal(parseVisit({ vid: "bad id with spaces!!", path: "/" }, own), null);
  assert.equal(parseVisit(null, own), null);
  assert.equal(parseVisit("text", own), null);
});

test("country and city come from the network headers safely", () => {
  assert.equal(cleanCountry("ng"), "NG");
  assert.equal(cleanCountry("XX"), null);
  assert.equal(cleanCountry("NGA"), null);
  assert.equal(cleanCountry(null), null);
  assert.equal(cleanCity("Port%20Harcourt"), "Port Harcourt");
  assert.equal(cleanCity("%E0%A4%A"), "%E0%A4%A");
  assert.equal(cleanCity(""), null);
  assert.equal(cleanCity("a".repeat(200))?.length, 80);
});

test("readVisitorStats fills gaps with zeros", () => {
  const empty = readVisitorStats(null);
  assert.equal(empty.live, 0);
  assert.deepEqual(empty.daily, []);
  assert.equal(empty.period.signedIn, 0);

  const stats = readVisitorStats({
    days: 7,
    live: 3,
    today: { visits: 10, visitors: 4 },
    period: { visits: 40, visitors: 12, signed_in: 2 },
    top_pages: [{ path: "/", visits: 20, visitors: 9 }],
    recent: [{ at: "2026-12-06T10:00:00Z", path: "/", country: "NG", city: null, device: "mobile", browser: "Chrome", signed_in: true, visitor: "abcd12" }],
  });
  assert.equal(stats.live, 3);
  assert.equal(stats.period.signedIn, 2);
  assert.equal(stats.topPages[0]?.path, "/");
  assert.equal(stats.recent[0]?.signedIn, true);
  assert.equal(stats.recent[0]?.city, null);
});

test("changeLabel compares today with yesterday", () => {
  assert.equal(changeLabel(15, 10), "+50% from yesterday");
  assert.equal(changeLabel(5, 10), "-50% from yesterday");
  assert.equal(changeLabel(10, 10), "Same as yesterday");
  assert.equal(changeLabel(3, 0), "New today");
  assert.equal(changeLabel(0, 0), null);
});
