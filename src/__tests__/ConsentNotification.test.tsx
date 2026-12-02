import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { WalletProvider, useWallet } from '@/context/WalletContext';
import { ConsentNotification } from '@/components/ConsentNotification';
import type { Vendor } from '@/types/identity';

const unverifiedVendor: Vendor = {
  id: 'v-securedrv',
  name: 'SecureDrive Insurance',
  category: 'OTHER',
  trustScore: 89,
  verified: false,
};

function Harness() {
  const { addConsentRequest, requests } = useWallet();
  return (
    <div>
      <button
        type="button"
        onClick={() =>
          void addConsentRequest(
            unverifiedVendor,
            {
              reason: 'Policy underwriting check',
              durationMinutes: 10,
              fields: ['fullName', 'sapsCaseHistory', 'monthlySalaryRange'],
            },
            'CIT-890712-4084'
          )
        }
      >
        Trigger Request
      </button>
      <span data-testid="request-count">{requests.filter(r => r.status === 'PENDING').length}</span>
      <ConsentNotification />
    </div>
  );
}

describe('ConsentNotification', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline-test')));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('maintains invariant hook order when activeRequest transitions undefined -> pending -> denied', async () => {
    render(
      <WalletProvider>
        <Harness />
      </WalletProvider>
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Transition from undefined -> pending ConsentRequest
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Trigger Request' }));
    });

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Unverified Organization Warning')).toBeInTheDocument();
    expect(screen.getByText('AI Recommendations')).toBeInTheDocument();

    // Minimization is ON by default so excessive fields are unchecked
    const sapsCheckbox = screen.getByRole('checkbox', { name: /Detailed Case History/i });
    expect(sapsCheckbox).toHaveAttribute('aria-checked', 'false');

    // Toggle Data Minimization OFF -> all requested fields become checked
    const minSwitch = screen.getByRole('switch', { name: 'Apply Data Minimization' });
    fireEvent.click(minSwitch);
    expect(minSwitch).toHaveAttribute('aria-checked', 'false');
    expect(sapsCheckbox).toHaveAttribute('aria-checked', 'true');

    // Escape key dismisses & denies the request cleanly without hook errors
    await act(async () => {
      fireEvent.keyDown(document, { key: 'Escape' });
    });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('request-count')).toHaveTextContent('0');
  });
});
