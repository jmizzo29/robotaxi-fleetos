import MonumentSheet, { MonumentSheetCloseButton } from './MonumentSheet';
import { monument, monumentType } from './monumentTokens';
import { BATTERY_THRESHOLD_OPTIONS, TIRE_PSI_THRESHOLD_OPTIONS } from '../../services/ownerExceptionRulesStore';
import AlertDeliverySettings from './AlertDeliverySettings';

export default function AlertRulesSheet({
  open,
  rules,
  deliveryPrefs,
  signedInEmail = '',
  onClose,
  onChangeThreshold,
  onChangeTirePsi,
  onChangeDelivery,
}) {
  if (!rules) return null;

  return (
    <MonumentSheet
      open={open}
      onClose={onClose}
      footer={<MonumentSheetCloseButton onClick={onClose}>Done</MonumentSheetCloseButton>}
    >
      <div className="px-[18px] pb-4" data-testid="alert-rules-sheet">
        <p className={monumentType.label} style={{ color: monument.inkGhost }}>Alert rules</p>
        <h2 className={`mt-2.5 ${monumentType.sheetTitle}`} style={{ color: monument.ink }}>
          What Today watches
        </h2>
        <p className={`mt-2 ${monumentType.sheetBody}`} style={{ color: monument.inkMuted }}>
          These rules use the last Tesla sync and the cleaning log on this device. They never invent battery, location, or miles.
        </p>

        <div className="mt-5">
          <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Low battery while unplugged</p>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Low battery threshold">
            {BATTERY_THRESHOLD_OPTIONS.map((value) => {
              const selected = Number(rules.batteryLowPercent) === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => onChangeThreshold?.(value)}
                  className={`rounded-full border px-3 py-1.5 ${monumentType.actionLink}`}
                  style={{
                    borderColor: selected ? monument.action : monument.hairline,
                    color: selected ? monument.action : monument.inkMuted,
                  }}
                  aria-pressed={selected}
                >
                  Under {value}%
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Low tire pressure</p>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Low tire pressure threshold">
            {TIRE_PSI_THRESHOLD_OPTIONS.map((value) => {
              const selected = Number(rules.tirePsiMin) === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => onChangeTirePsi?.(value)}
                  className={`rounded-full border px-3 py-1.5 ${monumentType.actionLink}`}
                  style={{
                    borderColor: selected ? monument.action : monument.hairline,
                    color: selected ? monument.action : monument.inkMuted,
                  }}
                  aria-pressed={selected}
                >
                  Under {value} PSI
                </button>
              );
            })}
          </div>
        </div>

        <ul className="mt-5">
          <li className="border-t py-3" style={{ borderColor: monument.hairline }}>
            <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Cleaning / cabin check</p>
            <p className="mt-1 text-[15px] leading-snug" style={{ color: monument.ink }}>
              Every {rules.cleanEveryMiles} mi or {rules.cleanEveryDays} days since the last logged clean.
            </p>
          </li>
          <li className="border-t py-3" style={{ borderColor: monument.hairline }}>
            <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Offline / stale sync</p>
            <p className="mt-1 text-[15px] leading-snug" style={{ color: monument.ink }}>
              Last sync older than {rules.staleSyncHours} hours, or the car is asleep with battery under {rules.batteryLowPercent}%.
            </p>
          </li>
        </ul>

        {deliveryPrefs && (
          <AlertDeliverySettings
            prefs={{
              ...deliveryPrefs,
              deliveryEmail: deliveryPrefs.deliveryEmail || signedInEmail || '',
            }}
            onChange={onChangeDelivery}
          />
        )}
      </div>
    </MonumentSheet>
  );
}
