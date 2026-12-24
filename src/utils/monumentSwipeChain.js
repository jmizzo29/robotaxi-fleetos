import { PRIMARY_COMMAND_DOCK_IDS } from './monumentDockUtils';

const CHAIN_META = {
  today: { id: 'today', kind: 'command', route: 'overview', label: 'Today' },
  map: { id: 'map', kind: 'utility', route: 'map', label: 'Map' },
  fleet: { id: 'fleet', kind: 'command', route: 'overview', label: 'Fleet' },
  network: { id: 'network', kind: 'utility', route: 'network', label: 'Network' },
  settings: { id: 'settings', kind: 'utility', route: 'settings', label: 'Settings' },
};

/** Mobile swipe order matches the visible bottom-nav: Today, Map, Fleet, Network, Settings. */
export const MONUMENT_SWIPE_CHAIN = PRIMARY_COMMAND_DOCK_IDS.map((id) => {
  if (id === 'today') return CHAIN_META.today;
  if (id === 'map') return CHAIN_META.map;
  if (id === 'fleet') return CHAIN_META.fleet;
  if (id === 'network') return CHAIN_META.network;
  return CHAIN_META.settings;
});

export const MAP_CANVAS_GESTURE_SELECTOR = [
  '[data-testid="command-map-frame"]',
  '[data-map-canvas="true"]',
  '.mapboxgl-map',
  '.mapboxgl-canvas-container',
  '.mapboxgl-canvas',
].join(', ');

export function chainIndexFromRoute(route, commandTab = 'today') {
  if (route === 'overview') {
    if (commandTab === 'fleet' || commandTab === 'grow') {
      const fleetIndex = MONUMENT_SWIPE_CHAIN.findIndex((entry) => entry.id === 'fleet');
      return fleetIndex >= 0 ? fleetIndex : 0;
    }
    const todayIndex = MONUMENT_SWIPE_CHAIN.findIndex((entry) => entry.id === 'today');
    return todayIndex >= 0 ? todayIndex : 0;
  }

  if (route === 'integrations') {
    const settingsIndex = MONUMENT_SWIPE_CHAIN.findIndex((entry) => entry.id === 'settings');
    return settingsIndex >= 0 ? settingsIndex : 0;
  }

  const utilityIndex = MONUMENT_SWIPE_CHAIN.findIndex(
    (entry) => entry.kind === 'utility' && entry.route === route,
  );
  return utilityIndex >= 0 ? utilityIndex : 0;
}

export function chainEntryFromIndex(index) {
  return MONUMENT_SWIPE_CHAIN[Math.min(MONUMENT_SWIPE_CHAIN.length - 1, Math.max(0, index))];
}

export function chainSwipeHint(index) {
  const next = MONUMENT_SWIPE_CHAIN[index + 1];
  return next ? next.label : null;
}

export function isMapCanvasGestureTarget(target) {
  if (!target || typeof target.closest !== 'function') return false;
  return Boolean(target.closest(MAP_CANVAS_GESTURE_SELECTOR));
}
