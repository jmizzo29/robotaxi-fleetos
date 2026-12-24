import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CommandMapPreview from './CommandMapPreview';
import { requestMapboxRefresh } from '../../utils/mapCanvasLifecycle';

const resize = vi.fn();
const triggerRepaint = vi.fn();

vi.mock('mapbox-gl/dist/mapbox-gl.css', () => ({}));

vi.mock('react-map-gl/mapbox', async () => {
  const React = await import('react');
  const Map = React.forwardRef(({ onLoad, children }, ref) => {
    React.useImperativeHandle(ref, () => ({
      getMap: () => ({ resize, triggerRepaint }),
      flyTo: vi.fn(),
    }));
    React.useEffect(() => {
      onLoad?.();
    }, [onLoad]);
    return <div data-testid="mapbox-map">{children}</div>;
  });
  return {
    default: Map,
    Marker: ({ children }) => <div>{children}</div>,
    Source: ({ children }) => <div>{children}</div>,
    Layer: () => null,
  };
});

vi.mock('../HeatmapLayer', () => ({
  default: () => null,
}));

function mockFrameBox({ left = 0 } = {}) {
  window.HTMLElement.prototype.getBoundingClientRect = () => ({
    width: 366,
    height: 280,
    left,
    right: left + 366,
    top: 120,
    bottom: 400,
    x: left,
    y: 120,
    toJSON() { return {}; },
  });
}

describe('CommandMapPreview visibility lifecycle', () => {
  beforeEach(() => {
    resize.mockClear();
    triggerRepaint.mockClear();
    vi.stubEnv('VITE_MAPBOX_TOKEN', 'pk.test-token');
    mockFrameBox();
    class ImmediateObserver {
      constructor(callback) { this.callback = callback; }
      observe() { this.callback([{ isIntersecting: true }]); }
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', ImmediateObserver);
    vi.stubGlobal('IntersectionObserver', ImmediateObserver);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('does not mount Mapbox while the Map tab is inactive or off-screen', async () => {
    mockFrameBox({ left: 390 });
    render(
      <CommandMapPreview
        realFleet={[{ id: 'tesla-1', isReal: true, latitude: 28.0947, longitude: -81.7234, display_name: 'OCE' }]}
        mapActive={false}
        mock={false}
        bare
        flush
      />,
    );

    expect(screen.getByTestId('command-map-frame')).toHaveAttribute('data-map-mounted', 'false');
    expect(screen.queryByTestId('mapbox-map')).toBeNull();
  });

  it('mounts Mapbox and resizes when the Map tab becomes active', async () => {
    const fleet = [{ id: 'tesla-1', isReal: true, latitude: 28.0947, longitude: -81.7234, display_name: 'OCE', battery: 62 }];
    const { rerender } = render(
      <CommandMapPreview realFleet={fleet} mapActive={false} mock={false} bare flush />,
    );

    mockFrameBox({ left: 0 });
    rerender(
      <CommandMapPreview realFleet={fleet} mapActive mock={false} bare flush />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('mapbox-map')).toBeInTheDocument();
    });
    expect(screen.getByTestId('command-map-frame')).toHaveAttribute('data-map-mounted', 'true');
    await waitFor(() => {
      expect(resize).toHaveBeenCalled();
      expect(triggerRepaint).toHaveBeenCalled();
    });

    resize.mockClear();
    triggerRepaint.mockClear();
    requestMapboxRefresh();
    await waitFor(() => {
      expect(resize).toHaveBeenCalled();
      expect(triggerRepaint).toHaveBeenCalled();
    });
  });
});
