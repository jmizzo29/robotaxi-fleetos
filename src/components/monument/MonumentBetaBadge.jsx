export default function MonumentBetaBadge({ className = '' }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-[3px] text-[10px] font-medium uppercase tracking-[0.18em] ${className}`}
      style={{
        borderColor: 'rgba(212,175,55,0.42)',
        backgroundColor: 'rgba(212,175,55,0.10)',
        color: '#E5B94B',
      }}
    >
      Beta
    </span>
  );
}
