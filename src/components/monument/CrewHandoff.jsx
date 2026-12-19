import { useEffect, useMemo, useState } from 'react';
import { monument, monumentType } from './monumentTokens';
import { cleaningOverdue } from '../../utils/exceptionQueue';
import { ownerVehicleKey } from '../../utils/ownerEconomics';
import { stuckCarSummary } from '../../utils/stuckCar';
import { buildRescueCard, encodeRescueHash, rescueCardToText, rescueShareUrl } from '../../utils/rescueShare';
import RescueCard from './RescueCard';

function taskFor(vehicle, ops) {
  const cleaning = cleaningOverdue(ops);
  const tasks = [];
  if (cleaning.overdue || ops.needsCrew) tasks.push('Clean the cabin');
  if (ops.downtime) tasks.push(ops.downtimeNote ? `Out of service: ${ops.downtimeNote}` : 'Out of service');
  if (!tasks.length) return null;
  const city = vehicle?.city ? String(vehicle.city).split(',')[0].trim() : 'Location pending';
  return {
    key: ownerVehicleKey(vehicle),
    name: vehicle?.name || vehicle?.display_name || 'Tesla',
    city,
    tasks,
    note: ops.crewNote || '',
  };
}

function crewTasksFor(realFleet = [], opsByVehicle = {}) {
  return realFleet
    .map((vehicle) => taskFor(vehicle, opsByVehicle[ownerVehicleKey(vehicle)] || {}))
    .filter(Boolean);
}

function crewHandoffText(tasks) {
  if (!tasks.length) return 'No crew tasks right now.';
  const lines = [
    'OwnerFleet crew handoff',
    'No Tesla login is included.',
    '',
  ];
  for (const task of tasks) {
    lines.push(task.name);
    lines.push(task.city);
    lines.push(...task.tasks);
    if (task.note) lines.push(task.note);
    lines.push('');
  }
  return lines.join('\n').trim();
}

export default function CrewHandoff({
  realFleet = [],
  opsByVehicle = {},
  onChangeVehicle,
  spots = [],
  mock = false,
  preview = false,
  rescueFocusKey = null,
}) {
  const tasks = crewTasksFor(realFleet, opsByVehicle);
  const [copied, setCopied] = useState(false);
  const [rescueCopied, setRescueCopied] = useState(false);
  const stuckCars = useMemo(
    () => realFleet
      .map((vehicle) => ({ vehicle, summary: stuckCarSummary(vehicle, { spots, mock, preview }) }))
      .filter((entry) => entry.summary.stuck),
    [realFleet, spots, mock, preview],
  );
  const [pickedKey, setPickedKey] = useState(rescueFocusKey);
  useEffect(() => {
    if (rescueFocusKey) setPickedKey(rescueFocusKey);
  }, [rescueFocusKey]);
  const focused = stuckCars.find((entry) => ownerVehicleKey(entry.vehicle) === (pickedKey || rescueFocusKey)) || stuckCars[0] || null;
  const rescueCard = focused ? buildRescueCard({ vehicle: focused.vehicle, mock, preview }) : null;

  const copyRescue = async () => {
    if (!rescueCard) return;
    const url = rescueShareUrl(rescueCard);
    const text = `${rescueCardToText(rescueCard)}\n\n${url}`;
    try {
      await navigator.clipboard.writeText(text);
      setRescueCopied(true);
      window.setTimeout(() => setRescueCopied(false), 2000);
    } catch {
      setRescueCopied(false);
    }
  };

  const copy = async () => {
    const text = crewHandoffText(tasks);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section data-testid="crew-handoff" aria-label="Crew handoff">
      <div className="flex items-baseline justify-between gap-3">
        <p className={monumentType.label} style={{ color: monument.ink }}>Crew handoff</p>
        <button type="button" onClick={copy} className={monumentType.actionLink} style={{ color: monument.action }}>
          {copied ? 'Copied' : 'Copy brief'}
        </button>
      </div>
      <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
        Share this with a cleaner or a charger. It has no Tesla login.
      </p>

      {stuckCars.length > 0 && (
        <div className="mt-4 border-t pt-4" style={{ borderColor: monument.hairline }} data-testid="stuck-car-rescue">
          <p className={monumentType.revealHint} style={{ color: monument.projected }}>Idle away from a charger</p>
          <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
            One tap makes a crew card with GPS, battery, and a recovery checklist. No Tesla login is shared.
          </p>
          {stuckCars.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
              {stuckCars.map((entry) => {
                const key = ownerVehicleKey(entry.vehicle);
                const name = entry.vehicle.name || entry.vehicle.display_name || 'Car';
                const active = focused && ownerVehicleKey(focused.vehicle) === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPickedKey(key)}
                    className={monumentType.actionLink}
                    style={{ color: active ? monument.action : monument.inkMuted }}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          )}
          {rescueCard && (
            <div className="mt-3">
              <RescueCard card={rescueCard} onCopy={copyRescue} copied={rescueCopied} />
              <a
                href={encodeRescueHash(rescueCard)}
                className={`mt-3 inline-block ${monumentType.actionLink}`}
                style={{ color: monument.inkMuted }}
              >
                Open shareable card
              </a>
            </div>
          )}
        </div>
      )}

      {tasks.length === 0 ? (
        <p className="mt-4 text-[15px]" style={{ color: monument.inkMuted }}>
          No crew tasks. Nothing is waiting on a cleaner or a service handoff.
        </p>
      ) : (
        <ul className="mt-3">
          {tasks.map((task) => (
            <li key={task.key} className="border-t py-3" style={{ borderColor: monument.hairline }}>
              <p className={monumentType.label} style={{ color: monument.ink }}>{task.name}</p>
              <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>{task.city}</p>
              {task.tasks.map((line) => (
                <p key={line} className="mt-1 text-[15px]" style={{ color: monument.ink }}>{line}</p>
              ))}
            </li>
          ))}
        </ul>
      )}

      {realFleet.length > 0 && (
        <div className="mt-4 grid gap-3">
          {realFleet.map((vehicle) => {
            const key = ownerVehicleKey(vehicle);
            const ops = opsByVehicle[key] || {};
            const name = vehicle.name || vehicle.display_name || 'Tesla';
            return (
              <div key={key} className="grid gap-2 border-t pt-3" style={{ borderColor: monument.hairline }}>
                <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>{name}</p>
                <label className={`flex items-center justify-between gap-3 ${monumentType.monoSm}`} style={{ color: monument.ink }}>
                  <span>Last cleaned</span>
                  <input
                    type="date"
                    value={ops.lastCleanedOn || ''}
                    onChange={(event) => onChangeVehicle?.(key, { lastCleanedOn: event.target.value })}
                    className="bg-transparent text-right"
                    style={{ color: monument.ink }}
                  />
                </label>
                <label className={`flex items-center justify-between gap-3 ${monumentType.monoSm}`} style={{ color: monument.ink }}>
                  <span>Trips since clean</span>
                  <input
                    type="number"
                    min="0"
                    inputMode="numeric"
                    value={ops.tripsSinceClean ?? ''}
                    placeholder="Unknown"
                    onChange={(event) => onChangeVehicle?.(key, {
                      tripsSinceClean: event.target.value === '' ? null : Number(event.target.value),
                    })}
                    className="w-24 bg-transparent text-right"
                    style={{ color: monument.ink }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => onChangeVehicle?.(key, {
                    downtime: !ops.downtime,
                    downtimeSince: !ops.downtime ? new Date().toISOString().slice(0, 10) : null,
                  })}
                  className={`text-left ${monumentType.actionLink}`}
                  style={{ color: ops.downtime ? monument.projected : monument.action }}
                >
                  {ops.downtime ? 'In downtime · mark available' : 'Mark downtime'}
                </button>
                {ops.downtime && (
                  <input
                    type="text"
                    value={ops.downtimeNote || ''}
                    placeholder="What is wrong?"
                    onChange={(event) => onChangeVehicle?.(key, { downtimeNote: event.target.value })}
                    className={`bg-transparent ${monumentType.monoSm}`}
                    style={{ color: monument.ink }}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
