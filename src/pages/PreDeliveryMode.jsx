import { Suspense, lazy, useMemo, useState } from 'react';
import useOwnerOps from '../hooks/useOwnerOps';
import { startTeslaOAuth } from '../services/teslaHealthService';
import { MARKET_CITIES, cityById, hubsForCity } from '../data/robotaxiMarkets';
import { previewFleetForCity } from '../data/previewFleet';
import CityAlertStrip from '../components/monument/CityAlertStrip';
import OwnerBriefPanel from '../components/monument/OwnerBriefPanel';
import CommandDesk from '../components/monument/CommandDesk';

import CrewHandoff from '../components/monument/CrewHandoff';
import HubReachPanel from '../components/monument/HubReachPanel';
import UnitEconomicsCalculator from '../components/monument/UnitEconomicsCalculator';
import CostBreakEvenLedger from '../components/monument/CostBreakEvenLedger';
import DayOneReadyChecklist from '../components/monument/DayOneReadyChecklist';
import { requestOpenCostLedger } from '../utils/costLedgerOpen';
import { monument, monumentType } from '../components/monument/monumentTokens';
import { CYBERCAB_COMMERCIAL_USE_NOTE, DEFAULT_UNIT_ECONOMICS } from '../utils/unitEconomics';
import LandingHeader from '../components/landing/LandingHeader';

const CommandMapPreview = lazy(() => import('../components/home/CommandMapPreview'));

const TABS = [
  { id: 'brief', label: 'Brief' },
  { id: 'market', label: 'City' },
  { id: 'profit', label: 'Profit' },
  { id: 'command', label: 'Command' },
  { id: 'map', label: 'Map' },
  { id: 'crew', label: 'Crew' },
];

const SCROLL_STRIP = 'flex min-w-0 flex-nowrap overflow-x-auto overscroll-x-contain scrollbar-none';
const SCROLL_STRIP_STYLE = { WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none' };

export default function PreDeliveryMode({ onNavigate }) {
  const { ops, chooseHomeCity } = useOwnerOps();
  const cityId = ops.homeCity === 'all' ? 'austin' : ops.homeCity;
  const [tab, setTab] = useState('brief');
  const [contractOpen, setContractOpen] = useState(false);
  const openTab = (next) => {
    setTab(next);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  };
  const [model, setModel] = useState({
    ...DEFAULT_UNIT_ECONOMICS,
    fareMode: 'normal',
  });
  const [connectError, setConnectError] = useState('');
  const fleet = useMemo(() => previewFleetForCity(cityId), [cityId]);
  const city = cityById(cityId);
  const hubs = useMemo(() => hubsForCity(cityId), [cityId]);

  const connect = () => {
    setConnectError('');
    const result = startTeslaOAuth('overview');
    if (result?.ok === false) setConnectError(result.message);
  };

  const changeCity = (next) => {
    const id = next === 'all' ? 'austin' : next;
    chooseHomeCity(id);
    if (id === 'miami') setModel((current) => ({ ...current, fareMode: 'promo' }));
  };

  return (
    <div className="min-h-[100dvh] overflow-x-hidden" style={{ backgroundColor: monument.canvas, backgroundImage: monument.canvasWash }} data-testid="pre-delivery-mode">
      <LandingHeader onNavigate={onNavigate} variant="monument" />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 overflow-x-hidden px-5 pb-28 pt-[4.5rem] sm:gap-6 sm:px-8 sm:pb-32 sm:pt-20">
        <div>
          <p className={monumentType.label} style={{ color: monument.projected }}>Preview · sample data</p>
          <h1 className="mt-2 text-[clamp(1.65rem,5.5vw,3.4rem)] font-medium tracking-[-0.04em] sm:mt-3" style={{ color: monument.ink }}>
            Pre-delivery mode
          </h1>
          <p className="mt-2 max-w-2xl text-[12px] leading-snug sm:text-[15px]" style={{ color: monument.inkMuted }} data-testid="pre-delivery-intro">
            Sample data preview — connect your Tesla for live status.
          </p>
          <button
            type="button"
            className={`mt-2 ${monumentType.revealHint}`}
            style={{ color: monument.inkGhost }}
            aria-expanded={contractOpen}
            aria-controls="pre-delivery-commercial-note"
            data-testid="pre-delivery-contract-toggle"
            onClick={() => setContractOpen((open) => !open)}
          >
            Cybercab contract note
          </button>
          {contractOpen ? (
            <p
              id="pre-delivery-commercial-note"
              className="mt-2 max-w-2xl text-[13px] leading-relaxed"
              style={{ color: monument.inkMuted }}
              data-testid="pre-delivery-commercial-note"
            >
              {CYBERCAB_COMMERCIAL_USE_NOTE}
            </p>
          ) : null}
        </div>

        {tab !== 'brief' && (
          <div
            className={`${SCROLL_STRIP} gap-2`}
            style={SCROLL_STRIP_STYLE}
            data-testid="pre-delivery-city-strip"
          >
            {MARKET_CITIES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => changeCity(item.id)}
                className={`shrink-0 rounded-full border px-3 py-1.5 ${monumentType.actionLink}`}
                style={{
                  borderColor: cityId === item.id ? monument.action : monument.hairline,
                  color: cityId === item.id ? monument.action : monument.inkMuted,
                }}
              >
                {item.name}
              </button>
            ))}
          </div>
        )}

        <div
          className={`${SCROLL_STRIP} gap-x-3.5 border-b pb-2.5 sm:gap-x-5`}
          style={{ ...SCROLL_STRIP_STYLE, borderColor: monument.hairline }}
          data-testid="pre-delivery-tabs"
          aria-label="Pre-delivery sections"
        >
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={tab === item.id}
              onClick={() => openTab(item.id)}
              className="shrink-0 text-[12px] font-medium uppercase tracking-[0.12em] sm:text-[13px] sm:tracking-[0.16em]"
              style={{ color: tab === item.id ? monument.ink : monument.inkMuted }}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'brief' && (
          <div className="flex min-w-0 flex-col gap-6 overflow-x-hidden">
            <OwnerBriefPanel />
            <DayOneReadyChecklist
              planning
              onOpenCrew={() => openTab('crew')}
              onOpenCostLedger={() => {
                openTab('profit');
                window.setTimeout(() => requestOpenCostLedger(), 80);
              }}
            />
          </div>
        )}

        {tab === 'market' && (
          <CityAlertStrip homeCity={cityId} onChangeCity={changeCity} />
        )}

        {tab === 'profit' && (
          <div className="flex min-w-0 flex-col gap-6 overflow-x-hidden">
            <UnitEconomicsCalculator
              value={model}
              onChange={(patch) => setModel((current) => ({ ...current, ...patch }))}
            />
            <div className="border-t pt-5" style={{ borderColor: monument.hairline }}>
              <p className={monumentType.revealHint} style={{ color: monument.projected }} data-testid="pre-delivery-ledger-label">
                Sample / planning ledger — separate from hypothetical fare estimates
              </p>
              <div className="mt-3">
                <CostBreakEvenLedger planning preview startOpen vehicles={[]} />
              </div>
            </div>
            <DayOneReadyChecklist
              planning
              onOpenCrew={() => openTab('crew')}
            />
          </div>
        )}

        {tab === 'command' && (
          <div className="rounded-xl border" style={{ borderColor: monument.hairline }}>
            <p className={`px-5 pt-4 ${monumentType.revealHint}`} style={{ color: monument.projected }}>
              Preview of Command with sample cars in {city.name}. Not live Tesla data.
            </p>
            <CommandDesk
              realFleet={fleet.map((vehicle) => ({ ...vehicle, isReal: true }))}
              totalEarnings={0}
              syncState="success"
              preview
              onSeeAllOwnerBrief={() => openTab('brief')}
              seeAllOwnerBriefLabel="See all in Brief →"
              footer={{ line: 'This is a preview. Connect Tesla when your car arrives.' }}
            />
          </div>
        )}

        {tab === 'map' && (
          <div className="flex flex-col gap-4">
            <p className={monumentType.revealHint} style={{ color: monument.projected }}>
              Preview map · sample cars and published hub pins
            </p>
            <div className="h-[min(38dvh,320px)] overflow-hidden rounded-xl border" style={{ borderColor: monument.hairline }}>
              <Suspense fallback={<div className="flex h-full items-center justify-center text-sm text-white/50">Loading map…</div>}>
                <CommandMapPreview
                  fleet={fleet}
                  realFleet={[]}
                  preview
                  hubs={hubs}
                  fallbackView={{ latitude: city.latitude, longitude: city.longitude, zoom: 10 }}
                  mapHeightClass="h-full"
                  bare
                  flush
                  showChromeFooter={false}
                />
              </Suspense>
            </div>
            <HubReachPanel vehicles={fleet} homeCity={cityId} spots={[]} preview />
          </div>
        )}

        {tab === 'crew' && (
          <div>
            <p className={`mb-3 ${monumentType.revealHint}`} style={{ color: monument.projected }}>
              Preview of Crew handoff. Sample cars only. No Tesla login is included.
            </p>
            <CrewHandoff
              realFleet={fleet.map((vehicle) => ({ ...vehicle, isReal: true }))}
              preview
            />
          </div>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]" style={{ borderColor: monument.hairline, backgroundColor: 'rgba(8,9,11,0.96)' }}>
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className={`hidden sm:block ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
            Ready when your Tesla account is. Preview stays available without signing in.
          </p>
          <button
            type="button"
            onClick={connect}
            className="w-full rounded-full bg-white px-5 py-2.5 text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0E0F12] sm:w-auto"
          >
            Connect Tesla
          </button>
        </div>
        {connectError ? <p className="mx-auto mt-2 max-w-6xl text-sm text-[#C45C4A]" role="alert">{connectError}</p> : null}
      </div>
    </div>
  );
}
