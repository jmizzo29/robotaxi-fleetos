import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AlertRulesSheet from './AlertRulesSheet';
import MonumentSettings from './MonumentSettings';
import { defaultExceptionRulesState } from '../../services/ownerExceptionRulesStore';
import { defaultAlertDeliveryState, patchAlertDeliveryState } from '../../services/alertDeliveryStore';

describe('alert delivery settings UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        ok: false,
        configured: false,
        reason: 'Email delivery is not configured on this server yet.',
      }),
    })));
  });

  it('renders delivery toggles inside the alert rules sheet and persists changes', () => {
    const onChangeDelivery = vi.fn();
    render(
      <AlertRulesSheet
        open
        rules={defaultExceptionRulesState().rules}
        deliveryPrefs={defaultAlertDeliveryState()}
        onClose={vi.fn()}
        onChangeThreshold={vi.fn()}
        onChangeDelivery={onChangeDelivery}
      />,
    );

    expect(screen.getAllByTestId('alert-delivery-settings').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/email alerts are live now/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/text messages are not sent/i).length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByTestId('alert-delivery-enabled')[0]);
    expect(onChangeDelivery).toHaveBeenCalledWith({ emailEnabled: true });
  });

  it('shows the honest server result after Send test alert', async () => {
    patchAlertDeliveryState('local', { deliveryEmail: 'owner@example.com' });
    render(
      <AlertRulesSheet
        open
        rules={defaultExceptionRulesState().rules}
        deliveryPrefs={{ ...defaultAlertDeliveryState(), deliveryEmail: 'owner@example.com' }}
        onClose={vi.fn()}
        onChangeThreshold={vi.fn()}
        onChangeDelivery={vi.fn()}
      />,
    );

    fireEvent.click(screen.getAllByTestId('alert-delivery-test')[0]);
    await waitFor(() => {
      expect(screen.getAllByTestId('alert-delivery-test-result')[0]).toHaveTextContent(
        'Email delivery is not configured on this server yet.',
      );
    });
  });

  it('opens email alert settings from Settings', () => {
    render(<MonumentSettings realFleet={[]} onNavigate={vi.fn()} embedded />);
    fireEvent.click(screen.getByTestId('settings-email-alerts'));
    expect(screen.getAllByTestId('alert-delivery-settings').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: 'Send test alert' }).length).toBeGreaterThan(0);
  });
});
