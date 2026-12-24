import { describe, expect, it } from 'vitest';
import { PRIMARY_COMMAND_DOCK_IDS } from './monumentDockUtils';
import {
  chainEntryFromIndex,
  chainIndexFromRoute,
  chainSwipeHint,
  isMapCanvasGestureTarget,
  MONUMENT_SWIPE_CHAIN,
} from './monumentSwipeChain';

describe('monumentSwipeChain', () => {
  it('matches the visible bottom-nav order, including Map between Today and Fleet', () => {
    expect(MONUMENT_SWIPE_CHAIN.map((entry) => entry.id)).toEqual(PRIMARY_COMMAND_DOCK_IDS);
    expect(MONUMENT_SWIPE_CHAIN.map((entry) => entry.id)).toEqual([
      'today',
      'map',
      'fleet',
      'network',
      'settings',
    ]);
  });

  it('lands Today on Map, Map on Fleet, and Fleet on Network', () => {
    expect(chainIndexFromRoute('overview', 'today')).toBe(0);
    expect(chainSwipeHint(0)).toBe('Map');
    expect(chainEntryFromIndex(1).id).toBe('map');

    expect(chainIndexFromRoute('map')).toBe(1);
    expect(chainSwipeHint(1)).toBe('Fleet');
    expect(chainEntryFromIndex(2).id).toBe('fleet');

    expect(chainIndexFromRoute('overview', 'fleet')).toBe(2);
    expect(chainSwipeHint(2)).toBe('Network');
    expect(chainSwipeHint(3)).toBe('Settings');
    expect(chainSwipeHint(4)).toBeNull();
  });

  it('ignores swipe gestures that start inside the Mapbox canvas', () => {
    const frame = document.createElement('div');
    frame.setAttribute('data-testid', 'command-map-frame');
    const canvas = document.createElement('canvas');
    canvas.className = 'mapboxgl-canvas';
    frame.appendChild(canvas);
    document.body.appendChild(frame);

    const header = document.createElement('p');
    header.textContent = 'MAP';
    document.body.appendChild(header);

    expect(isMapCanvasGestureTarget(canvas)).toBe(true);
    expect(isMapCanvasGestureTarget(frame)).toBe(true);
    expect(isMapCanvasGestureTarget(header)).toBe(false);

    frame.remove();
    header.remove();
  });
});
