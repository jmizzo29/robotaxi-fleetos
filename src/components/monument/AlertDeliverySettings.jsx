import { useEffect, useRef, useState } from 'react';
import { monument, monumentType } from './monumentTokens';
import { isValidDeliveryEmail } from '../../services/alertDeliveryStore';
import { sendTestAlertEmail } from '../../services/alertDeliveryService';

function ToggleRow({ label, hint, checked, onChange, testId }) {
  return (
    <div className="flex items-start justify-between gap-4 border-t py-3" style={{ borderColor: monument.hairline }}>
      <div className="min-w-0">
        <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>{label}</p>
        {hint && (
          <p className="mt-1 text-[13px] leading-snug" style={{ color: monument.inkMuted }}>{hint}</p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        data-testid={testId}
        onClick={() => onChange?.(!checked)}
        className="relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition"
        style={{ backgroundColor: checked ? monument.action : monument.ledgerWash }}
      >
        <span
          className="absolute top-0.5 h-6 w-6 rounded-full bg-white transition"
          style={{ left: checked ? '1.4rem' : '0.15rem' }}
        />
      </button>
    </div>
  );
}

function formatSentAt(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function AlertDeliverySettings({
  prefs,
  onChange,
}) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState('');
  const resultRef = useRef(null);

  useEffect(() => {
    if (!result) return;
    if (typeof resultRef.current?.scrollIntoView === 'function') {
      resultRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [result]);
  const emailEnabled = prefs?.emailEnabled === true;
  const quiet = prefs?.quietHours || {};

  const sendTest = async () => {
    const email = String(prefs?.deliveryEmail || '').trim();
    if (!isValidDeliveryEmail(email)) {
      setResult('Enter a valid email address.');
      return;
    }
    setBusy(true);
    setResult('');
    try {
      const payload = await sendTestAlertEmail(email);
      if (payload?.ok && payload?.sent) {
        const stamp = formatSentAt(payload.sentAt);
        setResult(stamp ? `Test alert sent at ${stamp}.` : 'Test alert sent.');
        return;
      }
      setResult(payload?.reason || 'The test alert was not sent.');
    } catch {
      setResult('Could not reach the alert server. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-6 min-w-0" data-testid="alert-delivery-settings">
      <p className={monumentType.label} style={{ color: monument.inkGhost }}>Alert delivery</p>
      <h3 className={`mt-2 ${monumentType.sheetTitle}`} style={{ color: monument.ink }}>
        Email alerts
      </h3>
      <p className={`mt-2 ${monumentType.sheetBody}`} style={{ color: monument.inkMuted }}>
        Get a note when a car actually needs you, or when Owner Brief posts for your Home City or state. Email alerts are live now. Text messages are not sent.
      </p>

      <ToggleRow
        label="Email alerts enabled"
        hint={emailEnabled ? 'On — OwnerFleet can email this inbox.' : 'Off until you turn this on.'}
        checked={emailEnabled}
        onChange={(emailEnabledNext) => onChange?.({ emailEnabled: emailEnabledNext })}
        testId="alert-delivery-enabled"
      />

      <label className="mt-1 block min-w-0">
        <span className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Delivery email</span>
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          value={prefs?.deliveryEmail || ''}
          onChange={(event) => onChange?.({ deliveryEmail: event.target.value })}
          className="mt-2 w-full min-w-0 rounded-xl border bg-transparent px-3 py-2.5 text-[15px] outline-none"
          style={{ borderColor: monument.hairline, color: monument.ink }}
          data-testid="alert-delivery-email"
        />
      </label>

      <ToggleRow
        label="Car exception alerts"
        hint="Low battery, unplugged overnight, or a car that is offline."
        checked={prefs?.carExceptions !== false}
        onChange={(carExceptions) => onChange?.({ carExceptions })}
        testId="alert-delivery-car"
      />
      <ToggleRow
        label="Home City & State Robotaxi updates"
        hint="New Owner Brief items for your Home City or state, such as Orlando or Florida."
        checked={prefs?.homeCityUpdates !== false}
        onChange={(homeCityUpdates) => onChange?.({ homeCityUpdates })}
        testId="alert-delivery-city"
      />
      <ToggleRow
        label="Quiet hours"
        hint="Hold emails during this local window."
        checked={quiet.enabled === true}
        onChange={(enabled) => onChange?.({ quietHours: { enabled } })}
        testId="alert-delivery-quiet"
      />

      {quiet.enabled === true && (
        <div className="mt-1 grid min-w-0 grid-cols-2 gap-3">
          <label className="min-w-0">
            <span className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Starts</span>
            <input
              type="time"
              value={quiet.start || '22:00'}
              onChange={(event) => onChange?.({ quietHours: { start: event.target.value } })}
              className="mt-2 w-full min-w-0 rounded-xl border bg-transparent px-3 py-2.5 text-[15px] outline-none"
              style={{ borderColor: monument.hairline, color: monument.ink }}
              data-testid="alert-delivery-quiet-start"
            />
          </label>
          <label className="min-w-0">
            <span className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Ends</span>
            <input
              type="time"
              value={quiet.end || '07:00'}
              onChange={(event) => onChange?.({ quietHours: { end: event.target.value } })}
              className="mt-2 w-full min-w-0 rounded-xl border bg-transparent px-3 py-2.5 text-[15px] outline-none"
              style={{ borderColor: monument.hairline, color: monument.ink }}
              data-testid="alert-delivery-quiet-end"
            />
          </label>
        </div>
      )}

      <button
        type="button"
        onClick={sendTest}
        disabled={busy}
        className={`mt-4 w-full rounded-xl border py-3 ${monumentType.buttonPrimary} disabled:opacity-60`}
        style={{ borderColor: monument.hairline, color: monument.action }}
        data-testid="alert-delivery-test"
      >
        {busy ? 'Sending test alert…' : 'Send test alert'}
      </button>
      {result && (
        <p
          ref={resultRef}
          className={`mt-2 ${monumentType.sheetBody}`}
          style={{ color: monument.ink }}
          data-testid="alert-delivery-test-result"
        >
          {result}
        </p>
      )}
    </div>
  );
}
