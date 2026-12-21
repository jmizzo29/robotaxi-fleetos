import { formatOwnerDollars } from '../../utils/ownerEconomics';
import { buildUnitEconomics, CYBERCAB_COMMERCIAL_USE_NOTE } from '../../utils/unitEconomics';
import { monument, monumentType } from './monumentTokens';

const FIELDS = [
  { key: 'purchasePrice', label: 'Cybercab price', suffix: '$', step: '1' },
  { key: 'autonomyMonthly', label: 'Autonomy subscription', suffix: '$ / month', step: '1' },
  { key: 'ridesPerDay', label: 'Rides on a typical day', suffix: 'rides', step: '1' },
  { key: 'promoFare', label: 'Promo fare', suffix: '$ / ride', step: '0.5' },
  { key: 'normalFare', label: 'Normal fare', suffix: '$ / ride', step: '0.5' },
  { key: 'electricityDaily', label: 'Electricity', suffix: '$ / day', step: '0.1' },
  { key: 'insuranceMonthly', label: 'Insurance', suffix: '$ / month', step: '1' },
  { key: 'cleaningMonthly', label: 'Cleaning', suffix: '$ / month', step: '1' },
  { key: 'tiresMonthly', label: 'Tires and maintenance', suffix: '$ / month', step: '1' },
  { key: 'financingMonthly', label: 'Financing', suffix: '$ / month', step: '1' },
];

function formatCount(value, digits = 1) {
  if (!Number.isFinite(value)) return '—';
  return value.toFixed(digits);
}

export default function UnitEconomicsCalculator({
  value,
  onChange,
  allowFleetSize = true,
}) {
  const economics = buildUnitEconomics(value);
  const { model } = economics;

  const setField = (key, raw) => {
    onChange?.({ [key]: raw === '' ? 0 : Number(raw) });
  };

  return (
    <section data-testid="unit-economics" aria-label="Cybercab profit calculator">
      <p className={monumentType.label} style={{ color: monument.ink }}>Profit calculator</p>
      <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.projected }} data-testid="unit-economics-source">
        {economics.sourceLabel}
      </p>
      <p className={`mt-2 max-w-xl ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
        Starts with the published $29,990 Cybercab price and $299 monthly autonomy subscription. Every number stays editable.
      </p>
      <p className={`mt-2 max-w-xl ${monumentType.monoSm}`} style={{ color: monument.inkMuted }} data-testid="unit-economics-commercial-note">
        {CYBERCAB_COMMERCIAL_USE_NOTE}
      </p>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        <button
          type="button"
          onClick={() => onChange?.({ fareMode: 'promo' })}
          className={monumentType.actionLink}
          style={{ color: model.fareMode === 'promo' ? monument.action : monument.inkMuted }}
          aria-pressed={model.fareMode === 'promo'}
          data-testid="fare-mode-promo"
        >
          Promo fares
        </button>
        <button
          type="button"
          onClick={() => onChange?.({ fareMode: 'normal' })}
          className={monumentType.actionLink}
          style={{ color: model.fareMode === 'normal' ? monument.action : monument.inkMuted }}
          aria-pressed={model.fareMode === 'normal'}
          data-testid="fare-mode-normal"
        >
          Normal fares
        </button>
      </div>
      <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
        {model.fareMode === 'promo'
          ? 'Promo uses the Miami $5 launch fare unless you change it.'
          : 'Normal fare starts at a $12 assumption. Tesla has not published a lasting standard fare here.'}
      </p>

      {allowFleetSize && (
        <label className="mt-4 flex items-center justify-between gap-3 border-b py-2" style={{ borderColor: monument.hairline }}>
          <span className={monumentType.monoSm} style={{ color: monument.inkMuted }}>Cybercabs to model</span>
          <input
            type="number"
            min="1"
            max="5"
            value={model.vehicleCount}
            onChange={(event) => setField('vehicleCount', event.target.value)}
            className={`w-16 bg-transparent text-right ${monumentType.mono}`}
            style={{ color: monument.ink }}
            aria-label="Cybercabs to model"
          />
        </label>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Daily net per car</p>
          <p className={`mt-2 ${monumentType.monumentSm}`} style={{ color: monument.projected }} data-testid="unit-daily-net">
            {formatOwnerDollars(economics.dailyNet)}
          </p>
        </div>
        <div>
          <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Monthly net per car</p>
          <p className={`mt-2 ${monumentType.monumentSm}`} style={{ color: monument.projected }}>
            {formatOwnerDollars(economics.monthlyNet)}
          </p>
        </div>
        <div>
          <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Break-even rides per day</p>
          <p className={`mt-2 ${monumentType.monumentSm}`} style={{ color: monument.ink }} data-testid="unit-breakeven-rides">
            {formatCount(economics.breakEvenRides)}
          </p>
        </div>
        <div>
          <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Time to recover the car</p>
          <p className={`mt-2 ${monumentType.monumentSm}`} style={{ color: monument.ink }} data-testid="unit-breakeven-days">
            {economics.daysToBreakEven == null
              ? 'Does not break even'
              : `${Math.ceil(economics.daysToBreakEven)} days`}
          </p>
          {economics.monthsToBreakEven != null && (
            <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
              About {formatCount(economics.monthsToBreakEven)} months
            </p>
          )}
        </div>
      </div>

      {model.vehicleCount > 1 && (
        <p className={`mt-4 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
          {model.vehicleCount} cars: {formatOwnerDollars(economics.fleetDailyNet)} modeled daily net, {formatOwnerDollars(economics.fleetMonthlyNet)} monthly.
        </p>
      )}

      <p className={`mt-3 ${monumentType.monoSm}`} style={{ color: monument.inkGhost }}>{economics.formula}</p>

      <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(event) => event.preventDefault()}>
        {FIELDS.map((field) => (
          <label key={field.key} className="block">
            <span className={monumentType.revealHint} style={{ color: monument.inkMuted }}>{field.label}</span>
            <span className="mt-1 flex items-center gap-2 border-b py-1" style={{ borderColor: monument.hairline }}>
              <input
                type="number"
                min="0"
                step={field.step}
                value={model[field.key]}
                onChange={(event) => setField(field.key, event.target.value)}
                className={`w-full bg-transparent ${monumentType.mono}`}
                style={{ color: monument.ink }}
                aria-label={field.label}
              />
              <span className={monumentType.revealHint} style={{ color: monument.inkGhost }}>{field.suffix}</span>
            </span>
          </label>
        ))}
      </form>
    </section>
  );
}
