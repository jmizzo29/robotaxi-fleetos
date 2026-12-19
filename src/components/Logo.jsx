import RoboLogo from './RoboLogo';
import RoboWordmark from './RoboWordmark';

export default function Logo({ className = '', onClick }) {
  const mark = (
    <span className="inline-flex items-center gap-2">
      <RoboLogo className="h-8 w-8" title="" />
      <RoboWordmark className="text-[1.05rem] tracking-[0.08em]" colorClass="text-white" />
    </span>
  );

  if (!onClick) {
    return <span className={`inline-flex items-center ${className}`}>{mark}</span>;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center bg-transparent p-0 ${className}`}
      aria-label="OwnerFleet"
    >
      {mark}
    </button>
  );
}
