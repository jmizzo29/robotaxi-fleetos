/** How long the UI waits for Clerk before treating auth as signed-out. */
export const AUTH_INIT_TIMEOUT_MS = 8000;

/** How long `/api/auth/session` may stall before the app falls back to guest. */
export const SESSION_CHECK_TIMEOUT_MS = 8000;
