import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { WalletProvider, useWallet } from '@/context/WalletContext';
import { computeSha256ChainHash, GENESIS_HASH, verifyAuditChain } from '@/server/crypto';
import type { SecurityLog, Vendor } from '@/types/identity';

const sampleVendor: Vendor = {
  id: 'v-primehire',
  name: 'PrimeHire Recruiters',
  category: 'EMPLOYER',
  trustScore: 92,
  verified: true,
};

function StrictWrapper({ children }: { children: React.ReactNode }) {
  return (
    <React.StrictMode>
      <WalletProvider>{children}</WalletProvider>
    </React.StrictMode>
  );
}

describe('WalletContext state transitions & StrictMode safety', () => {
  beforeEach(() => {
    // Simulate offline unit-test environment so WalletContext executes deterministic fallback paths
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline-test')));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('rejects unknown citizenId values without creating a request', async () => {
    const { result } = renderHook(() => useWallet(), { wrapper: StrictWrapper });

    let response: { ok: boolean; error?: string } = { ok: true };
    await act(async () => {
      response = await result.current.addConsentRequest(
        sampleVendor,
        { reason: 'Verification', durationMinutes: 10, fields: ['fullName'] },
        'CIT-UNKNOWN-0000'
      );
    });

    expect(response.ok).toBe(false);
    expect(response.error).toContain('does not exist');
    expect(result.current.requests).toHaveLength(0);
  });

  it('produces no duplicate logs or active streams under React.StrictMode and revokes streams on registry disconnect', async () => {
    const { result } = renderHook(() => useWallet(), { wrapper: StrictWrapper });

    await act(async () => {
      const created = await result.current.addConsentRequest(
        sampleVendor,
        { reason: 'Employment audit', durationMinutes: 10, fields: ['fullName', 'degreeTitle'] },
        'CIT-890712-4084'
      );
      expect(created.ok).toBe(true);
    });

    expect(result.current.requests).toHaveLength(1);
    const reqId = result.current.requests[0].id;
    const logsAfterRequest = result.current.logs.length;

    await act(async () => {
      const approved = await result.current.approveRequest(reqId, ['fullName', 'degreeTitle']);
      expect(approved.ok).toBe(true);
    });

    expect(result.current.activeStreams).toHaveLength(1);
    expect(result.current.logs.length).toBe(logsAfterRequest + 2); // CONSENT_GRANTED + DATA_STREAMED

    // Disconnecting Home Affairs must immediately revoke the active stream using fullName
    await act(async () => {
      await result.current.toggleRegistry('home-affairs');
    });

    expect(result.current.activeStreams).toHaveLength(0);
    const homeAffairs = result.current.registries.find(r => r.id === 'home-affairs');
    expect(homeAffairs?.status).toBe('DISCONNECTED');

    // New request referencing disconnected Home Affairs field must be blocked
    await act(async () => {
      const blocked = await result.current.addConsentRequest(
        sampleVendor,
        { reason: 'Blocked test', durationMinutes: 5, fields: ['fullName'] },
        'CIT-890712-4084'
      );
      expect(blocked.ok).toBe(false);
      expect(blocked.error).toContain('disconnected');
    });
  });

  it('verifies SHA-256 audit hash chaining and detects tampering', () => {
    const ts1 = '2026-12-01T10:00:00.000Z';
    const h1 = computeSha256ChainHash(GENESIS_HASH, ts1, 'AUTHENTICATED', 'Login', '127.0.0.1');
    const ts2 = '2026-12-01T10:01:00.000Z';
    const h2 = computeSha256ChainHash(h1, ts2, 'REQUEST_RECEIVED', 'Req 1', '127.0.0.1');

    const validLogsNewestFirst: SecurityLog[] = [
      { id: '2', timestamp: ts2, action: 'REQUEST_RECEIVED', details: 'Req 1', prevHash: h1, hash: h2, ipAddress: '127.0.0.1' },
      { id: '1', timestamp: ts1, action: 'AUTHENTICATED', details: 'Login', prevHash: GENESIS_HASH, hash: h1, ipAddress: '127.0.0.1' },
    ];

    expect(verifyAuditChain(validLogsNewestFirst)).toBe(true);

    const tampered = [
      { ...validLogsNewestFirst[0], details: 'Tampered details' },
      validLogsNewestFirst[1],
    ];
    expect(verifyAuditChain(tampered)).toBe(false);
  });
});
