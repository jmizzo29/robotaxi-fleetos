import { useEffect, useMemo, useState } from 'react';
import useOwnerOps from '../../hooks/useOwnerOps';
import { appendOwnerActivity } from '../../services/ownerOpsStore';
import { evaluateAutomations } from '../../utils/agentAutomations';
import { buildExceptionQueue } from '../../utils/exceptionQueue';
import { buildFleetEconomics } from '../../utils/ownerEconomics';
import { hasTrustedFleetRevenue } from '../../utils/vehicleDisplayUtils';
import TeslaServiceHistoryList from '../TeslaServiceHistoryList';
import CrewHandoff from './CrewHandoff';
import ExceptionQueue from './ExceptionQueue';
import { monument, monumentType } from './monumentTokens';

function ModeSwitch({ rule, onChange }) {
  const live = rule.mode === 'live';
  return (
    <button
      type="button"
      onClick={() => onChange({ mode: live ? 'preview' : 'live' })}
      className={monumentType.actionLink}
      style={{ color: live ? monument.projected : monument.action }}
      aria-pressed={live}
    >
      {live ? 'Armed for Tesla' : 'Recommendation only'}
    </button>
  );
}

export default function OperationsDesk({
  realFleet = [],
  totalEarnings = 0,
  syncState = 'idle',
  onWake,
  onQueueCharge,
  onOpenVehicle,
  mock = false,
}) {
  const { ops, update } = useOwnerOps();
  const [crewFocus, setCrewFocus] = useState(false);
  const trusted = hasTrustedFleetRevenue(realFleet, totalEarnings, syncState);
  const economics = useMemo(
    () => buildFleetEconomics({ realFleet, totalEarnings, syncState, costs: ops.costs, trusted }),
    [realFleet, totalEarnings, syncState, ops.costs, trusted],
  );
  const queue = useMemo(
    () => buildExceptionQueue({
      realFleet,
      totalEarnings,
      syncState,
      trusted,
      costs: ops.costs,
      opsByVehicle: ops.vehicles,
      spots: ops.spots,
      mock,
    }),
    [realFleet, totalEarnings, syncState, trusted, ops.costs, ops.vehicles, ops.spots, mock],
  );
  const review = useMemo(
    () => evaluateAutomations({
      realFleet,
      automations: ops.automations,
      opsByVehicle: ops.vehicles,
      economics,
    }),
    [realFleet, ops.automations, ops.vehicles, economics],
  );

  useEffect(() => {
    if (!review.logs.length) return;
    appendOwnerActivity(review.logs);
  }, [review.signature, review.logs]);

  const setRule = (id, patch) => {
    update({
      automations: ops.automations.map((rule) => (rule.id === id ? { ...rule, ...patch } : rule)),
    });
  };

  const handleAction = (item) => {
    if (item.action === 'wake') onWake?.(item.vehicle);
    else if (item.action === 'charge') onQueueCharge?.(item.vehicle);
    else if (item.action === 'view') onOpenVehicle?.(item.vehicle);
    else if (item.action === 'crew' || item.action === 'rescue') setCrewFocus(true);
    else if (item.action === 'clear-downtime') {
      update({ vehicles: { [item.key]: { downtime: false, downtimeNote: '', downtimeSince: null } } });
    } else if (item.action === 'costs') setCrewFocus(false);
  };

  const sendRecommendedCharge = (rule) => {
    const match = review.recommendations.find((entry) => entry.ruleId === rule.id && entry.action === 'charge');
    const vehicle = match?.vehicles?.[0];
    if (!vehicle) return;
    appendOwnerActivity([{
      ruleId: rule.id,
      outcome: 'recommended',
      mode: rule.mode,
      text: `You asked to confirm a Tesla charge for ${vehicle.name || vehicle.display_name || 'Tesla'}. It is not sent until the confirm step succeeds.`,
    }]);
    onQueueCharge?.(vehicle);
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-6 pb-12 sm:px-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.8fr)] lg:px-10 lg:py-8 lg:pb-14" data-testid="operations-desk">
      <div className="flex flex-col gap-10">
        <section>
          <p className={monumentType.label} style={{ color: monument.ink }}>Playbooks</p>
          <p className={`mt-2 max-w-xl ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
            Plain-English rules. Recommendation only is the default. Armed for Tesla still waits for your confirm. Nothing here runs a Tesla command by itself.
          </p>
          <ul className="mt-4">
            {review.rules.map((rule) => (
              <li key={rule.id} className="border-t py-4" style={{ borderColor: monument.hairline }}>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[15px]" style={{ color: monument.ink }}>{rule.title}</p>
                    <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>{rule.plain}</p>
                  </div>
                  <button
                    type="button"
                    aria-pressed={rule.enabled}
                    onClick={() => setRule(rule.id, { enabled: !rule.enabled })}
                    className={monumentType.actionLink}
                    style={{ color: rule.enabled ? monument.action : monument.inkMuted }}
                  >
                    {rule.enabled ? 'On' : 'Off'}
                  </button>
                </div>
                {rule.enabled && (
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <ModeSwitch rule={rule} onChange={(patch) => setRule(rule.id, patch)} />
                    {rule.id === 'off-peak-charge' && (
                      <label className={monumentType.monoSm} style={{ color: monument.inkMuted }}>
                        Under{' '}
                        <input
                          type="number"
                          min="5"
                          max="100"
                          value={rule.batteryBelow}
                          onChange={(event) => setRule(rule.id, { batteryBelow: Number(event.target.value) })}
                          className="w-14 bg-transparent text-center"
                          style={{ color: monument.ink }}
                          aria-label="Battery percent"
                        />
                        %
                      </label>
                    )}
                    {rule.id === 'cleaner-after-trips' && (
                      <label className={monumentType.monoSm} style={{ color: monument.inkMuted }}>
                        After{' '}
                        <input
                          type="number"
                          min="1"
                          max="100"
                          value={rule.trips}
                          onChange={(event) => setRule(rule.id, { trips: Number(event.target.value) })}
                          className="w-14 bg-transparent text-center"
                          style={{ color: monument.ink }}
                          aria-label="Trips before a clean"
                        />
                        trips
                      </label>
                    )}
                    {rule.id === 'off-peak-charge' && rule.mode === 'live' && review.recommendations.some((entry) => entry.ruleId === rule.id) && (
                      <button type="button" onClick={() => sendRecommendedCharge(rule)} className={monumentType.actionLink} style={{ color: monument.projected }}>
                        Confirm Tesla charge
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="What OwnerFleet did">
          <p className={monumentType.label} style={{ color: monument.ink }}>Activity</p>
          <ul className="mt-3 max-h-72 overflow-y-auto" data-testid="agent-activity">
            {(ops.activity.length ? ops.activity : review.logs).map((entry) => (
              <li key={entry.id || entry.text} className="border-t py-3" style={{ borderColor: monument.hairline }}>
                <p className={monumentType.revealHint} style={{ color: entry.mode === 'live' ? monument.projected : monument.action }}>
                  {entry.mode === 'live' ? 'Armed for Tesla' : 'Recommendation only'}
                  {entry.outcome === 'recommended' ? ' · recommended' : ' · checked'}
                </p>
                <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.ink }}>{entry.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="flex flex-col gap-10 lg:sticky lg:top-6 lg:self-start">
        <ExceptionQueue queue={queue} onAction={handleAction} compact />
        <div id="crew-handoff">
          <CrewHandoff
            realFleet={realFleet}
            opsByVehicle={ops.vehicles}
            onChangeVehicle={(key, patch) => update({ vehicles: { [key]: patch } })}
            spots={ops.spots}
            mock={mock}
          />
          {crewFocus && (
            <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.action }}>
              Hand this card to the cleaner. Your Tesla login stays with you.
            </p>
          )}
        </div>
        {realFleet.find((vehicle) => vehicle.vin)?.vin && (
          <section>
            <TeslaServiceHistoryList vin={realFleet.find((vehicle) => vehicle.vin).vin} compact />
          </section>
        )}
        <section>
          <p className={monumentType.label} style={{ color: monument.ink }}>Electricity rate</p>
          <label className="mt-3 flex items-center justify-between gap-3 border-b py-2" style={{ borderColor: monument.hairline }}>
            <span className={monumentType.monoSm} style={{ color: monument.inkMuted }}>$ / kWh · your rate, not the utility’s live tariff</span>
            <input
              type="number"
              min="0"
              step="0.001"
              value={ops.costs.electricityRate}
              onChange={(event) => update({ costs: { electricityRate: Number(event.target.value) } })}
              className={`w-24 bg-transparent text-right ${monumentType.mono}`}
              style={{ color: monument.ink }}
              aria-label="Electricity dollars per kilowatt hour"
            />
          </label>
        </section>
      </div>
    </div>
  );
}
