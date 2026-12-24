export function getMapboxMap(mapRef) {
  const current = mapRef?.current;
  if (!current) return null;
  if (typeof current.getMap === 'function') return current.getMap();
  return current;
}

export function refreshMapboxMap(mapRef) {
  const map = getMapboxMap(mapRef);
  if (!map) return false;
  try {
    map.resize?.();
    map.triggerRepaint?.();
    return true;
  } catch {
    return false;
  }
}

export function readMapContainerBox(node) {
  if (!node || typeof node.getBoundingClientRect !== 'function') {
    return { width: 0, height: 0, left: 0, right: 0, top: 0, bottom: 0 };
  }
  const rect = node.getBoundingClientRect();
  return {
    width: Number(rect.width) || 0,
    height: Number(rect.height) || 0,
    left: Number(rect.left) || 0,
    right: Number(rect.right) || 0,
    top: Number(rect.top) || 0,
    bottom: Number(rect.bottom) || 0,
  };
}

export function mapContainerHasSize(node, minSize = 2) {
  const box = readMapContainerBox(node);
  return box.width >= minSize && box.height >= minSize;
}

export function mapContainerIsVisible(node, {
  minSize = 2,
  viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 0,
  viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 0,
} = {}) {
  if (!mapContainerHasSize(node, minSize)) return false;
  const box = readMapContainerBox(node);
  if (!viewportWidth || !viewportHeight) return true;
  return box.right > 0
    && box.left < viewportWidth
    && box.bottom > 0
    && box.top < viewportHeight;
}

export const MAPBOX_REFRESH_EVENT = 'ownerfleet-mapbox-refresh';

export function requestMapboxRefresh() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(MAPBOX_REFRESH_EVENT));
}
