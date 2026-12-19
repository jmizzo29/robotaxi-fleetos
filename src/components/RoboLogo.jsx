export default function RoboLogo({ className = 'h-12 w-12', title = 'OwnerFleet' }) {
  const decorative = !title;

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      {...(decorative ? { 'aria-hidden': 'true' } : { role: 'img', 'aria-label': title })}
    >
      <rect width="64" height="64" rx="14" fill="#0A0B0D" />
      <rect x="2.5" y="2.5" width="59" height="59" rx="12" fill="#111215" />
      <circle cx="32" cy="32" r="18.5" fill="none" stroke="#D4AF37" strokeWidth="4.5" />
      <circle cx="32" cy="32" r="9.5" fill="none" stroke="#E5B94B" strokeWidth="2.4" />
      <circle cx="32" cy="18.5" r="2.1" fill="#E5B94B" />
    </svg>
  );
}
