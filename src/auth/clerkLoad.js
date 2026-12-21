const CLERK_FRONTEND_API_PATH = /\/v1\/(client|environment)(?:\?|$)/;

export function isClerkFrontendApiFailure(entry) {
  const name = String(entry?.name || '');
  if (!name.includes('clerk.') || !CLERK_FRONTEND_API_PATH.test(name)) return false;
  return typeof entry.responseStatus === 'number' && entry.responseStatus >= 400;
}

export function watchClerkFrontendFailure(onFailure) {
  if (typeof window === 'undefined' || typeof onFailure !== 'function') {
    return () => {};
  }

  const seen = window.performance?.getEntriesByType?.('resource') || [];
  if (seen.some(isClerkFrontendApiFailure)) {
    onFailure();
    return () => {};
  }

  if (typeof PerformanceObserver === 'undefined') return () => {};

  const observer = new PerformanceObserver((list) => {
    if (list.getEntries().some(isClerkFrontendApiFailure)) onFailure();
  });

  try {
    observer.observe({ type: 'resource', buffered: true });
  } catch {
    return () => {};
  }

  return () => observer.disconnect();
}
