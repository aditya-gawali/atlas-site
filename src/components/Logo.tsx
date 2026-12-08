export default function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--accent-soft)" stroke="var(--accent-border)" />
      <path d="M8 24 L16 7 L24 24" fill="none" stroke="var(--accent)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11.5 18.5 H20.5" stroke="var(--secondary)" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="16" cy="7" r="2" fill="var(--secondary)" />
    </svg>
  );
}
