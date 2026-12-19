export default function RoboWordmark({
  className = '',
  colorClass = 'text-[#F7F7F5]',
  variant = 'default',
}) {
  if (variant === 'calm') {
    return (
      <span className={`font-semibold tracking-[0.08em] ${colorClass} ${className}`}>
        OwnerFleet
      </span>
    );
  }

  if (variant === 'header') {
    return (
      <span className={`whitespace-nowrap font-semibold tracking-[0.08em] ${colorClass} ${className}`}>
        OwnerFleet
      </span>
    );
  }

  return (
    <span className={`font-semibold tracking-[0.12em] ${colorClass} ${className}`}>
      OwnerFleet
    </span>
  );
}
