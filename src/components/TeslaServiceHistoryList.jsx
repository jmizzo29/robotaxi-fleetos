import { useEffect, useState } from 'react';
import {
  formatServiceMoney,
  formatServiceVisitTime,
  getTeslaServiceHistory,
  visitTypeLabel,
} from '../services/teslaServiceHistory';

export default function TeslaServiceHistoryList({
  vin,
  compact = false,
  tone = 'dark',
}) {
  const [state, setState] = useState({
    visits: [],
    summary: null,
    loading: Boolean(vin),
    error: null,
    message: null,
    available: true,
  });
  const light = tone === 'light';

  useEffect(() => {
    if (!vin) return undefined;
    let cancelled = false;
    getTeslaServiceHistory(vin)
      .then((payload) => {
        if (cancelled) return;
        setState({
          visits: Array.isArray(payload?.visits) ? payload.visits : [],
          summary: payload?.summary || null,
          loading: false,
          error: null,
          message: payload?.message || null,
          available: payload?.available !== false,
        });
      })
      .catch((error) => {
        if (cancelled) return;
        setState({
          visits: [],
          summary: null,
          loading: false,
          error: error.message || 'Unable to load Tesla service history.',
          message: null,
          available: false,
        });
      });
    return () => {
      cancelled = true;
    };
  }, [vin]);

  if (!vin) return null;

  const paidTotal = state.summary?.paidTotal;
  const titleClass = light ? 'text-slate-950' : 'text-[#F7F7F5]';
  const mutedClass = light ? 'text-slate-600' : 'text-[#C6C8CE]';
  const cardClass = light
    ? 'rounded-[10px] border border-slate-200 bg-white px-4 py-3'
    : 'rounded-[10px] border border-white/10 bg-slate-950/45 px-4 py-3';

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className={`text-[11px] font-medium uppercase tracking-[0.18em] ${mutedClass}`}>Tesla service history</p>
          <p className={`mt-1 text-[15px] font-medium ${titleClass}`}>
            {Number.isFinite(Number(paidTotal))
              ? `${formatServiceMoney(paidTotal)} recorded service cost`
              : 'Service visits from Tesla'}
          </p>
        </div>
        {state.loading && <p className={`text-[12px] ${mutedClass}`}>Loading…</p>}
      </div>

      <p className={`text-[12px] leading-5 ${mutedClass}`}>
        Real Tesla service visits and invoice totals when Tesla returns them. Modeled maintenance in net-profit math stays separate.
      </p>

      {state.error && <p className="text-[13px] text-[#C45C4A]">{state.error}</p>}
      {state.message && !state.error && <p className={`text-[13px] ${mutedClass}`}>{state.message}</p>}

      {!state.loading && state.available && state.visits.length === 0 && !state.error && !state.message && (
        <p className={`text-[13px] ${mutedClass}`}>Tesla returned no finished service visits for this owner.</p>
      )}

      <div className="space-y-2">
        {state.visits.slice(0, compact ? 4 : 8).map((visit) => (
          <div key={visit.id || visit.completedAt} className={cardClass}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className={`truncate text-[14px] font-medium ${titleClass}`}>
                  {visit.locationName || visitTypeLabel(visit.visitType)}
                </p>
                <p className={`mt-1 text-[12px] ${mutedClass}`}>
                  {formatServiceVisitTime(visit.completedAt)} · {visit.status || 'completed'}
                </p>
                {visit.workItems?.[0]?.description && (
                  <p className={`mt-1 text-[12px] ${mutedClass}`}>{visit.workItems[0].description}</p>
                )}
              </div>
              <p className={`shrink-0 text-[13px] font-medium ${titleClass}`}>
                {formatServiceMoney(visit.customerPaid, visit.cost?.currency)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
