import type { Metadata } from "next";
import Link from "next/link";
import { AutoRefresh } from "@/components/AutoRefresh";
import { BarList, DailyChart } from "@/components/VisitorCharts";
import { changeLabel, readVisitorStats } from "@/domain/visits";
import { formatDateTime } from "@/lib/datetime";
import { requirePage } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Visitors" };
export const dynamic = "force-dynamic";

const RANGES = [7, 30, 90] as const;

function countryName(code: string | null): string {
  if (!code) return "Unknown";
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

const DEVICE_LABELS: Record<string, string> = { mobile: "Phone", tablet: "Tablet", desktop: "Computer" };

export default async function VisitorsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requirePage(["admin"], "/admin/visitors");
  const { days: rawDays } = await searchParams;
  const requested = Number(rawDays);
  const days = RANGES.find((r) => r === requested) ?? 30;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("visitor_stats", { p_days: days });

  if (error) {
    return (
      <div className="stack-lg">
        <h1 className="page-title">Visitors</h1>
        <div className="notice notice-warn">
          <p>
            <strong>Visitor statistics are not set up yet.</strong>
          </p>
          <p>
            In Supabase, open the SQL editor and run the file <code>supabase/003_visitors.sql</code> from the project.
            Then refresh this page.
          </p>
        </div>
      </div>
    );
  }

  const stats = readVisitorStats(data);
  const change = changeLabel(stats.today.visitors, stats.yesterday.visitors);
  const guests = Math.max(0, stats.period.visitors - stats.period.signedIn);

  return (
    <div className="stack-lg">
      <AutoRefresh seconds={30} />

      <div className="admin-head">
        <div>
          <h1 className="page-title">Visitors</h1>
          <p className="lede">Who is using the site. Your own visits as admin are not counted.</p>
        </div>
        <nav className="range-tabs" aria-label="Time range">
          {RANGES.map((range) => (
            <Link key={range} href={`/admin/visitors?days=${range}`} aria-current={range === days ? "page" : undefined}>
              {range} days
            </Link>
          ))}
        </nav>
      </div>

      <div className="stat-grid">
        <div className="card stat">
          <strong>
            <span className="live-dot" aria-hidden="true" />
            {stats.live}
          </strong>
          <span>On the site now (last 5 minutes)</span>
        </div>
        <div className="card stat">
          <strong>{stats.today.visitors}</strong>
          <span>Visitors today{change ? ` · ${change}` : ""}</span>
        </div>
        <div className="card stat">
          <strong>{stats.period.visitors}</strong>
          <span>Visitors in {days} days</span>
        </div>
        <div className="card stat">
          <strong>{stats.period.visits}</strong>
          <span>Page views in {days} days</span>
        </div>
      </div>

      <section className="panel">
        <h2>Page views each day</h2>
        <DailyChart daily={stats.daily} />
      </section>

      <div className="panel-grid panel-grid-2">
        <section className="panel">
          <h2>Most visited pages</h2>
          <BarList
            empty="No page views yet."
            items={stats.topPages.map((p) => ({ label: p.path, value: p.visits }))}
          />
        </section>
        <section className="panel">
          <h2>Where visitors come from</h2>
          <BarList
            empty="No outside links yet. Most early visits are direct."
            items={stats.referrers.map((r) => ({ label: r.host, value: r.visits }))}
          />
        </section>
      </div>

      <div className="panel-grid panel-grid-3">
        <section className="panel">
          <h2>Countries</h2>
          <BarList
            empty="No location data yet."
            items={stats.countries.map((c) => ({ label: countryName(c.country), value: c.visitors }))}
          />
        </section>
        <section className="panel">
          <h2>Cities</h2>
          <BarList
            empty="No location data yet."
            items={stats.cities.map((c) => ({ label: c.country ? `${c.city}, ${c.country}` : c.city, value: c.visitors }))}
          />
        </section>
        <section className="panel">
          <h2>Devices and browsers</h2>
          <BarList
            empty="No devices yet."
            items={[
              ...stats.devices.map((d) => ({ label: DEVICE_LABELS[d.device] ?? d.device, value: d.visitors })),
              ...stats.browsers.map((b) => ({ label: b.browser, value: b.visitors })),
            ]}
          />
        </section>
      </div>

      <section className="panel">
        <h2>Signed in or not</h2>
        <BarList
          empty="No visitors yet."
          items={[
            { label: "Signed-in customers", value: stats.period.signedIn },
            { label: "Guests", value: guests },
          ]}
        />
      </section>

      <section className="panel">
        <h2>Latest visits</h2>
        {stats.recent.length === 0 ? (
          <p className="empty">Nothing yet. Open the site in another browser and it will show up here.</p>
        ) : (
          <div className="table-wrap">
            <table className="visit-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Page</th>
                  <th>Place</th>
                  <th>Device</th>
                  <th>Who</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent.map((visit, index) => (
                  <tr key={`${visit.at}-${visit.visitor}-${index}`}>
                    <td>{formatDateTime(visit.at)}</td>
                    <td className="path" title={visit.path}>
                      {visit.path}
                    </td>
                    <td>{visit.city ? `${visit.city}, ${countryName(visit.country)}` : countryName(visit.country)}</td>
                    <td>
                      {DEVICE_LABELS[visit.device] ?? visit.device}
                      {visit.browser ? ` · ${visit.browser}` : ""}
                    </td>
                    <td>{visit.signedIn ? <span className="pill-user">Signed in</span> : `Guest ${visit.visitor}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
