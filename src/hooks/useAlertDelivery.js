import { useCallback, useEffect, useState } from 'react';
import { useFleetAuthStatus } from '../auth/FleetAuthContext';
import {
  ALERT_DELIVERY_EVENT,
  clerkUserEmail,
  patchAlertDeliveryState,
  readAlertDeliveryState,
} from '../services/alertDeliveryStore';
import { getEmailAlertPrefs, saveEmailAlertPrefs } from '../services/alertDeliveryService';

function userScope(user) {
  return user?.id || user?.email || user?.primaryEmailAddress?.emailAddress || 'local';
}

function browserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

export default function useAlertDelivery({ homeCity, rules } = {}) {
  const { user, isSignedIn } = useFleetAuthStatus();
  const userId = userScope(user);
  const signedInEmail = clerkUserEmail(user);
  const [prefs, setPrefs] = useState(() => {
    const stored = readAlertDeliveryState(userId);
    if (!stored.deliveryEmail && signedInEmail) {
      return { ...stored, deliveryEmail: signedInEmail };
    }
    return stored;
  });

  useEffect(() => {
    const refresh = () => {
      const stored = readAlertDeliveryState(userId);
      if (!stored.deliveryEmail && signedInEmail) {
        setPrefs({ ...stored, deliveryEmail: signedInEmail });
        return;
      }
      setPrefs(stored);
    };
    refresh();
    window.addEventListener(ALERT_DELIVERY_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(ALERT_DELIVERY_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [signedInEmail, userId]);

  useEffect(() => {
    if (!isSignedIn) return undefined;
    let cancelled = false;
    getEmailAlertPrefs()
      .then((payload) => {
        if (cancelled || !payload?.stored || !payload.prefs) return;
        setPrefs(patchAlertDeliveryState(userId, {
          ...payload.prefs,
          sentKeys: payload.sentKeys || payload.prefs.sentKeys,
        }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isSignedIn, userId]);

  const updatePrefs = useCallback((partial) => {
    const current = readAlertDeliveryState(userId);
    const withEmail = !current.deliveryEmail && signedInEmail
      ? { deliveryEmail: signedInEmail, ...partial }
      : partial;
    const next = patchAlertDeliveryState(userId, withEmail);
    setPrefs(next);
    if (isSignedIn) {
      saveEmailAlertPrefs({
        prefs: next,
        homeCity,
        timeZone: browserTimeZone(),
        rules,
        sentKeys: next.sentKeys,
      }).catch(() => {});
    }
    return next;
  }, [homeCity, isSignedIn, rules, signedInEmail, userId]);

  return {
    userId,
    prefs,
    signedInEmail,
    timeZone: browserTimeZone(),
    updatePrefs,
  };
}
