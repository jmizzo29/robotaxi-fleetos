/** Pixels of the layout viewport hidden below the visual viewport (iOS toolbar overlay). */
export function readVisualViewportBottom(windowLike = typeof window !== 'undefined' ? window : undefined) {
  if (!windowLike) return 0;
  const viewport = windowLike.visualViewport;
  const inner = Number(windowLike.innerHeight);
  if (!viewport || !Number.isFinite(inner) || inner <= 0) return 0;
  const obscured = inner - Number(viewport.offsetTop || 0) - Number(viewport.height || 0);
  if (!Number.isFinite(obscured)) return 0;
  return Math.max(0, Math.round(obscured));
}

export function bindVisualViewportBottom(
  windowLike = typeof window !== 'undefined' ? window : undefined,
  root = typeof document !== 'undefined' ? document.documentElement : undefined,
) {
  if (!windowLike || !root?.style) return () => {};

  const apply = () => {
    root.style.setProperty('--vv-bottom', `${readVisualViewportBottom(windowLike)}px`);
  };

  apply();
  const viewport = windowLike.visualViewport;
  viewport?.addEventListener?.('resize', apply);
  viewport?.addEventListener?.('scroll', apply);
  windowLike.addEventListener?.('orientationchange', apply);

  return () => {
    viewport?.removeEventListener?.('resize', apply);
    viewport?.removeEventListener?.('scroll', apply);
    windowLike.removeEventListener?.('orientationchange', apply);
  };
}
