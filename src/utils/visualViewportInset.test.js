import { describe, expect, it } from 'vitest';
import { readVisualViewportBottom } from './visualViewportInset';

describe('readVisualViewportBottom', () => {
  it('reports the strip hidden under an overlay toolbar', () => {
    expect(readVisualViewportBottom({
      innerHeight: 844,
      visualViewport: { height: 760, offsetTop: 0 },
    })).toBe(84);
  });

  it('ignores a top chrome offset that is already outside the hidden bottom', () => {
    expect(readVisualViewportBottom({
      innerHeight: 800,
      visualViewport: { height: 700, offsetTop: 50 },
    })).toBe(50);
  });

  it('returns 0 when the visual viewport already matches the layout viewport', () => {
    expect(readVisualViewportBottom({
      innerHeight: 844,
      visualViewport: { height: 844, offsetTop: 0 },
    })).toBe(0);
    expect(readVisualViewportBottom({})).toBe(0);
    expect(readVisualViewportBottom(undefined)).toBe(0);
  });
});
