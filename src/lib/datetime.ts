/** "3 Dec 2026, 14:05" in Lagos time, so the server and the browser always agree. */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-NG", {
    timeZone: "Africa/Lagos",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
