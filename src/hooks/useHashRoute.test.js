import { describe, it, expect, afterEach } from 'vitest';
import useHashRoute, { isExplicitLandingHash } from './useHashRoute';
import { renderHook } from '@testing-library/react';

describe('landing hash helpers', () => {
  const originalHash = window.location.hash;

  afterEach(() => {
    window.location.hash = originalHash;
  });

  it('treats #/landing as explicit landing', () => {
    window.location.hash = '#/landing';
    expect(isExplicitLandingHash()).toBe(true);
  });

  it('treats bare site entry as implicit before normalization', () => {
    window.location.hash = '';
    expect(isExplicitLandingHash()).toBe(false);
  });

  it('keeps preview and rescue public, including rescue query strings', () => {
    window.location.hash = '#/preview';
    const preview = renderHook(() => useHashRoute());
    expect(preview.result.current[0]).toBe('preview');

    window.location.hash = '#/rescue?n=Cab&lat=30.2&lng=-97.7';
    const rescue = renderHook(() => useHashRoute());
    expect(rescue.result.current[0]).toBe('rescue');
  });
});
