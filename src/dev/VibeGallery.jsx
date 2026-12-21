/** Local-only visual gallery. Never ships in production builds. */
import { useMemo, useState } from 'react';
import Sidebar from '../components/Sidebar';
import MonumentChainShell from '../components/monument/MonumentChainShell';
import MonumentOperations from '../components/monument/MonumentOperations';

const TABS = [
  { id: 'overview', label: 'Command' },
  { id: 'map', label: 'Map' },
  { id: 'network', label: 'Network' },
  { id: 'integrations', label: 'Integrations' },
  { id: 'dispatch', label: 'Operations' },
];

const SAMPLE_TESLA = {
  id: 'tesla-1',
  vin: '5YJ3E1EA7KF000001',
  isReal: true,
  name: 'OCE',
  display_name: 'OCE',
  status: 'ASLEEP',
  battery: 22,
  city: '',
  latitude: 28.5383,
  longitude: -81.3792,
  revenue: 0,
};

export default function VibeGallery() {
  const [route, setRoute] = useState('overview');
  const desk = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('vibe') === 'desk';
  const fleet = useMemo(() => [SAMPLE_TESLA], []);
  const chainRoute = route === 'dispatch' ? 'overview' : route;

  const stage = route === 'dispatch' ? (
    <MonumentOperations
      fleet={fleet}
      realFleet={fleet}
      realSyncStatus={{ state: 'success' }}
      isLoadingReal={false}
      onNavigate={setRoute}
      route="dispatch"
    />
  ) : (
    <MonumentChainShell
      route={chainRoute}
      fleet={fleet}
      realFleet={fleet}
      realSyncStatus={{ state: 'success' }}
      isLoadingReal={false}
      commandQueue={[]}
      onNavigate={setRoute}
      onQueueCommand={() => {}}
      onSync={() => {}}
    />
  );

  if (!desk) {
    return (
      <div className="flex min-h-screen flex-col bg-black text-white">
        <div className="flex shrink-0 gap-2 px-3 py-2 text-[11px] uppercase tracking-[0.16em]">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoute(tab.id)}
              className={`rounded-full px-3 py-1 ${route === tab.id ? 'bg-white text-black' : 'bg-white/10'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="relative mx-auto h-[812px] w-[390px] overflow-hidden border border-white/10">
          {stage}
        </div>
      </div>
    );
  }

  return (
    <div className="fleet-app-frame flex min-h-0 bg-[#08090B] text-[#F7F7F5]">
      <Sidebar route={route === 'dispatch' ? 'dispatch' : route} onNavigate={setRoute} />
      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <div className="min-h-0 flex-1">{stage}</div>
      </main>
    </div>
  );
}
