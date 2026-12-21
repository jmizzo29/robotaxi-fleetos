export default function BootScreen({ label = 'Loading OwnerFleet…' }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#08090B] text-white">
      <p className="text-sm text-white/60">{label}</p>
    </div>
  );
}
