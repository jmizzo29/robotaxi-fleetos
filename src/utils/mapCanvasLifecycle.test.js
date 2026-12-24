import { describe, expect, it, vi } from 'vitest';
import {
  mapContainerHasSize,
  mapContainerIsVisible,
  refreshMapboxMap,
} from './mapCanvasLifecycle';

function fakeNode(rect) {
  return {
    getBoundingClientRect: () => rect,
  };
}

describe('map canvas lifecycle', () => {
  it('resizes and repaints a Mapbox instance', () => {
    const resize = vi.fn();
    const triggerRepaint = vi.fn();
    const mapRef = {
      current: {
        getMap: () => ({ resize, triggerRepaint }),
      },
    };

    expect(refreshMapboxMap(mapRef)).toBe(true);
    expect(resize).toHaveBeenCalledTimes(1);
    expect(triggerRepaint).toHaveBeenCalledTimes(1);
  });

  it('treats a zero-size or off-screen container as not ready', () => {
    expect(mapContainerHasSize(fakeNode({ width: 0, height: 240 }))).toBe(false);
    expect(mapContainerIsVisible(
      fakeNode({ width: 390, height: 240, left: 400, right: 790, top: 80, bottom: 320 }),
      { viewportWidth: 390, viewportHeight: 844 },
    )).toBe(false);
    expect(mapContainerIsVisible(
      fakeNode({ width: 390, height: 240, left: 0, right: 390, top: 80, bottom: 320 }),
      { viewportWidth: 390, viewportHeight: 844 },
    )).toBe(true);
  });
});
