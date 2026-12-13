import { env } from "@/lib/env";

/** The small credit button shown on every page. */
export function BuiltByBadge() {
  const label = "Built by SupremeAmer Tech";

  if (env.builderUrl) {
    return (
      <a className="built-by" href={env.builderUrl} target="_blank" rel="noopener noreferrer">
        {label}
      </a>
    );
  }
  return <span className="built-by">{label}</span>;
}
