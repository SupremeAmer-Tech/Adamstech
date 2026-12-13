export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Only allow redirects to paths inside this site. */
export function safeNext(value: string | null | undefined): string {
  if (!value || !value.startsWith("/")) return "/";
  // "//host" and "/\\host" both mean another site to a browser. Control characters can hide a host too.
  if (value.startsWith("//") || value.startsWith("/\\") || /[\u0000-\u001f\u007f\\]/.test(value)) return "/";
  try {
    return new URL(value, "http://site.invalid").origin === "http://site.invalid" ? value : "/";
  } catch {
    return "/";
  }
}
