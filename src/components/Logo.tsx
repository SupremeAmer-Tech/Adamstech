/** Placeholder mark: a pipe elbow ending in a drop. Replace with the real logo when it is ready. */
export function Logo({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Adams Tech Plumbing logo">
      <defs>
        <linearGradient id="logo-sea" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0889b3" />
          <stop offset="0.6" stopColor="#0a69a3" />
          <stop offset="1" stopColor="#0b4a8a" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill="url(#logo-sea)" />
      <path
        d="M15 12v14a7 7 0 0 0 7 7h11"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="35" cy="33" r="3.6" fill="#ff7a2e" />
    </svg>
  );
}
