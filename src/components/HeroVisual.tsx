import type { CSSProperties } from "react";

// The hero shows what a customer gets: a live tracker for their plumber. It is an example, and it says so.
// Two short copper pipes run in behind the card, and water fills them once when the page opens.

const BUBBLES = [
  { x: "6%", s: "14px", d: "15s", delay: "-2s", drift: "20px" },
  { x: "14%", s: "26px", d: "21s", delay: "-9s", drift: "-30px" },
  { x: "23%", s: "10px", d: "13s", delay: "-5s", drift: "16px" },
  { x: "33%", s: "18px", d: "18s", delay: "-12s", drift: "-14px" },
  { x: "44%", s: "30px", d: "24s", delay: "-4s", drift: "24px" },
  { x: "52%", s: "12px", d: "14s", delay: "-8s", drift: "-18px" },
  { x: "61%", s: "20px", d: "19s", delay: "-15s", drift: "26px" },
  { x: "70%", s: "9px", d: "12s", delay: "-1s", drift: "-12px" },
  { x: "78%", s: "24px", d: "22s", delay: "-11s", drift: "-26px" },
  { x: "86%", s: "13px", d: "16s", delay: "-6s", drift: "14px" },
  { x: "93%", s: "22px", d: "20s", delay: "-14s", drift: "-20px" },
];

export function HeroBackdrop() {
  return (
    <>
      <div className="hero-backdrop" aria-hidden="true" />
      <div className="bubbles" aria-hidden="true">
        {BUBBLES.map((bubble) => (
          <span
            key={bubble.x}
            style={
              {
                "--x": bubble.x,
                "--s": bubble.s,
                "--d": bubble.d,
                "--delay": bubble.delay,
                "--drift": bubble.drift,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </>
  );
}

function PipeEnd({ className }: { className: string }) {
  return (
    <svg className={`hv-pipe ${className}`} viewBox="0 0 136 40" aria-hidden="true">
      <path d="M0 20H136" fill="none" stroke="#c4622f" strokeWidth="22" strokeLinecap="butt" />
      <path d="M0 20H136" fill="none" stroke="#06283d" strokeWidth="12" />
      <path className="hv-water" pathLength="1" d="M0 20H136" fill="none" stroke="#38bdf8" strokeWidth="12" />
      <rect x="40" y="4" width="14" height="32" rx="4" fill="#d3a94d" stroke="#c4622f" strokeWidth="2" />
    </svg>
  );
}

export function HeroVisual() {
  return (
    <figure
      className="hero-visual"
      data-sound="rush"
      data-sound-length="2.6"
      data-sound-delay="0.3"
      aria-label="Example of the live job tracker customers see"
    >
      <PipeEnd className="hv-pipe-top" />
      <PipeEnd className="hv-pipe-bottom" />

      <div className="hv-card">
        <div className="hv-top">
          <span className="hv-pill">Example view</span>
          <span className="hv-live">Live</span>
        </div>

        <svg className="hv-map" viewBox="0 0 320 180" role="img" aria-hidden="true">
          <path className="hv-street" d="M0 150H320M0 84H320M40 0V180M168 0V180M268 0V180" />
          <path className="hv-route" d="M30 150C90 150 100 84 168 84S250 52 292 40" />
          <circle className="hv-home-ring" cx="292" cy="40" r="10" />
          <circle className="hv-home" cx="292" cy="40" r="7" />
          <circle className="hv-dot" cx="0" cy="0" r="7" />
        </svg>

        <div className="hv-row">
          <span className="hv-avatar" aria-hidden="true">
            P
          </span>
          <div>
            <strong>Your plumber is on the way</strong>
            <small>See them arrive, step by step</small>
          </div>
        </div>

        <ol className="hv-steps" aria-hidden="true">
          <li data-on="true" />
          <li data-on="true" />
          <li data-on="true" data-now="true" />
          <li />
          <li />
        </ol>
      </div>

      <span className="hv-chip hv-chip-a">Price approved first</span>
      <span className="hv-chip hv-chip-b">Pay by transfer or card</span>
      <figcaption>What you see after you order</figcaption>
    </figure>
  );
}
