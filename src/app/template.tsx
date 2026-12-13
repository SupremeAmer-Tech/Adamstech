import type { ReactNode } from "react";

/** A template is created again on every navigation, so each page fades in as it opens. */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
