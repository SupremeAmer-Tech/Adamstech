import type { VisitorStats } from "@/domain/visits";

const shortDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-NG", { day: "numeric", month: "short", timeZone: "UTC" });

/** One bar per day. The height is the number of page views. */
export function DailyChart({ daily }: { daily: VisitorStats["daily"] }) {
  if (daily.length === 0) return <p className="empty">No visits recorded yet.</p>;
  const max = Math.max(1, ...daily.map((d) => d.visits));
  const first = daily[0];
  const last = daily[daily.length - 1];

  return (
    <div>
      <div className="daily-chart" role="img" aria-label="Page views for each day">
        {daily.map((d) => (
          <div key={d.day} title={`${shortDay(d.day)}: ${d.visits} page views, ${d.visitors} visitors`}>
            <span className="bar" style={{ height: `${Math.max(2, Math.round((d.visits / max) * 100))}%` }} />
          </div>
        ))}
      </div>
      <div className="chart-axis">
        <span>{first ? shortDay(first.day) : ""}</span>
        <span>{last ? shortDay(last.day) : ""}</span>
      </div>
    </div>
  );
}

/** A ranked list with a bar behind each row, scaled to the biggest value. */
export function BarList({ items, empty }: { items: { label: string; value: number }[]; empty: string }) {
  if (items.length === 0) return <p className="empty">{empty}</p>;
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="bar-list">
      {items.map((item) => (
        <li key={item.label}>
          <span className="bar-label" title={item.label}>
            {item.label}
          </span>
          <span className="bar-value">{item.value}</span>
          <span className="bar-track">
            <i style={{ width: `${Math.max(3, Math.round((item.value / max) * 100))}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
