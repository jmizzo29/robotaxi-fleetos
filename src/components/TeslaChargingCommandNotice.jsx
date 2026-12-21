export const TESLA_VIRTUAL_KEY_REQUIRED_MESSAGE = 'Direct charging commands need Tesla virtual-key pairing, which is planned next. OwnerFleet did not send this command. Charge state, billed sessions, and fleet net profit still work without it.';

export default function TeslaChargingCommandNotice({ compact = false, tone = 'dark' }) {
  const light = tone === 'light';
  return (
    <div
      className={`rounded-[10px] border px-4 ${compact ? 'py-3' : 'py-4'}`}
      style={{
        borderColor: light ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.12)',
        backgroundColor: light ? '#F8FAFC' : 'rgba(15,23,42,0.55)',
      }}
      role="status"
    >
      <p className={`text-[13px] leading-5 ${light ? 'text-slate-700' : 'text-[#F7F7F5]'}`}>
        {TESLA_VIRTUAL_KEY_REQUIRED_MESSAGE}
      </p>
    </div>
  );
}
