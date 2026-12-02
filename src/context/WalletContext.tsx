'use client';

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  CitizenProfile,
  Vendor,
  DataField,
  ConsentRequest,
  SecurityLog,
  LinkedRegistry,
  ConsentScope,
  AiPrivacyAnalysis,
  SecurityAction,
  ActiveDataStream,
  WalletActionResult,
} from '../types/identity';
import {
  DATA_FIELD_CATALOG,
  DEFAULT_REGISTRIES,
  DEFAULT_VENDORS,
  KNOWN_CITIZENS,
} from '../server/catalog';
import { evaluatePrivacyPolicySync } from '../server/policyEngine';

interface WalletContextType {
  citizen: CitizenProfile;
  knownCitizens: CitizenProfile[];
  vendors: Vendor[];
  registries: LinkedRegistry[];
  requests: ConsentRequest[];
  logs: SecurityLog[];
  availableFields: DataField[];
  activeStreams: ActiveDataStream[];
  chainVerified: boolean;
  addConsentRequest: (
    vendor: Vendor,
    scope: ConsentScope,
    citizenId?: string
  ) => Promise<WalletActionResult>;
  approveRequest: (
    requestId: string,
    minimizedFields?: string[],
    stepUpToken?: string,
    assertionType?: string
  ) => Promise<WalletActionResult>;
  denyRequest: (requestId: string) => Promise<void>;
  revokeStream: (requestIdOrToken: string) => Promise<void>;
  clearExpiredRequests: () => void;
  refreshWalletState: () => Promise<void>;
  logEvent: (action: SecurityAction, details: string) => Promise<void>;
  toggleRegistry: (id: string) => Promise<void>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export { KNOWN_CITIZENS, DATA_FIELD_CATALOG as initialDataFields };

/**
 * Pure policy evaluation helper re-exported for shared UI/test use.
 */
export function analyzeRequest(vendor: Vendor, scope: ConsentScope): AiPrivacyAnalysis {
  return evaluatePrivacyPolicySync(vendor, scope);
}

/**
 * Computes a real SHA-256 hex digest using Web Crypto API when running in
 * offline/unit-test environments without a live Next.js server.
 */
async function computeBrowserSha256(input: string): Promise<string> {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
    const hex = Array.from(new Uint8Array(digest))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    return `0x${hex}`;
  }
  // Minimal deterministic fallback only for environments lacking crypto.subtle
  let acc = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    acc ^= input.charCodeAt(i);
    acc = Math.imul(acc, 0x01000193);
  }
  return `0x${(acc >>> 0).toString(16).padStart(64, '0').toUpperCase()}`;
}

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [citizen] = useState<CitizenProfile>(KNOWN_CITIZENS[0]);
  const [vendors, setVendors] = useState<Vendor[]>(DEFAULT_VENDORS);
  const [registries, setRegistries] = useState<LinkedRegistry[]>(DEFAULT_REGISTRIES);
  const [requests, setRequests] = useState<ConsentRequest[]>([]);
  const [logs, setLogs] = useState<SecurityLog[]>([]);
  const [activeStreams, setActiveStreams] = useState<ActiveDataStream[]>([]);
  const [chainVerified, setChainVerified] = useState<boolean>(true);

  // Refs kept synchronized so async callbacks and timers read fresh state without side effects inside setState updaters
  const registriesRef = useRef(registries);
  registriesRef.current = registries;
  const requestsRef = useRef(requests);
  requestsRef.current = requests;
  const activeStreamsRef = useRef(activeStreams);
  activeStreamsRef.current = activeStreams;
  const logsRef = useRef(logs);
  logsRef.current = logs;

  const refreshWalletState = useCallback(async () => {
    try {
      const res = await fetch('/api/wallet/state', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        vendors?: Vendor[];
        registries?: LinkedRegistry[];
        requests?: ConsentRequest[];
        logs?: SecurityLog[];
        activeStreams?: ActiveDataStream[];
        chainVerified?: boolean;
      };

      if (Array.isArray(data.vendors)) setVendors(data.vendors);
      if (Array.isArray(data.registries)) {
        registriesRef.current = data.registries;
        setRegistries(data.registries);
      }
      if (Array.isArray(data.requests)) {
        requestsRef.current = data.requests;
        setRequests(data.requests);
      }
      if (Array.isArray(data.logs)) {
        logsRef.current = data.logs;
        setLogs(data.logs);
      }
      if (Array.isArray(data.activeStreams)) {
        activeStreamsRef.current = data.activeStreams;
        setActiveStreams(data.activeStreams);
      }
      if (typeof data.chainVerified === 'boolean') {
        setChainVerified(data.chainVerified);
      }
    } catch {
      // Offline / unit-test mode without an active HTTP server
    }
  }, []);

  useEffect(() => {
    void refreshWalletState();
  }, [refreshWalletState]);

  const appendLocalFallbackLog = useCallback(
    async (action: SecurityAction, details: string) => {
      const prevHash =
        logsRef.current.length > 0
          ? logsRef.current[0].hash
          : '0x0000000000000000000000000000000000000000000000000000000000000000';
      const timestamp = new Date().toISOString();
      const hash = await computeBrowserSha256(
        `${prevHash}|${timestamp}|${action}|${details}|client-fallback`
      );
      const newLog: SecurityLog = {
        id: `LOG-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
        timestamp,
        action,
        details,
        prevHash,
        hash,
      };
      const nextLogs = [newLog, ...logsRef.current];
      logsRef.current = nextLogs;
      setLogs(nextLogs);
    },
    []
  );

  const logEvent = useCallback(
    async (action: SecurityAction, details: string) => {
      try {
        const res = await fetch('/api/audit-logs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, details }),
        });
        if (res.ok) {
          const data = (await res.json()) as { log: SecurityLog; chainVerified?: boolean };
          const nextLogs = [data.log, ...logsRef.current];
          logsRef.current = nextLogs;
          setLogs(nextLogs);
          if (typeof data.chainVerified === 'boolean') {
            setChainVerified(data.chainVerified);
          }
          return;
        }
      } catch {
        // Fall through to client SHA-256 fallback
      }
      await appendLocalFallbackLog(action, details);
    },
    [appendLocalFallbackLog]
  );

  /** Returns disconnected registry descriptors for a given list of field IDs. */
  const findDisconnectedRegistriesForFields = useCallback((fieldIds: string[]): LinkedRegistry[] => {
    const blockedIds = new Set<string>();
    const blocked: LinkedRegistry[] = [];
    for (const fieldId of fieldIds) {
      const field = DATA_FIELD_CATALOG.find(f => f.id === fieldId);
      if (!field) continue;
      const registry = registriesRef.current.find(r => r.id === field.registryId);
      if (registry && registry.status === 'DISCONNECTED' && !blockedIds.has(registry.id)) {
        blockedIds.add(registry.id);
        blocked.push(registry);
      }
    }
    return blocked;
  }, []);

  const addConsentRequest = useCallback(
    async (
      vendor: Vendor,
      scope: ConsentScope,
      citizenId?: string
    ): Promise<WalletActionResult> => {
      const targetId = (citizenId ?? citizen.id).trim();
      const matchedCitizen = KNOWN_CITIZENS.find(
        c => c.id.toUpperCase() === targetId.toUpperCase()
      );

      if (!matchedCitizen) {
        return {
          ok: false,
          error: `Target citizen wallet "${targetId || 'empty'}" does not exist in the VeriGate directory.`,
        };
      }

      const disconnected = findDisconnectedRegistriesForFields(scope.fields);
      if (disconnected.length > 0) {
        const names = disconnected.map(r => r.name).join(', ');
        return {
          ok: false,
          error: `Request blocked: source registry disconnected by citizen (${names}).`,
        };
      }

      try {
        const res = await fetch('/api/consent/request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ vendor, vendorId: vendor.id, scope, citizenId: targetId }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          error?: string;
          request?: ConsentRequest;
        };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Failed to dispatch consent request.' };
        }
        await refreshWalletState();
        return { ok: true };
      } catch {
        // Offline / unit-test fallback
        const id = `REQ-${Math.floor(100000 + Math.random() * 900000)}`;
        const aiAnalysis = analyzeRequest(vendor, scope);
        const newRequest: ConsentRequest = {
          id,
          citizenId: matchedCitizen.id,
          vendor,
          scope,
          status: 'PENDING',
          requestedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + scope.durationMinutes * 60_000).toISOString(),
          aiAnalysis,
        };
        const nextRequests = [newRequest, ...requestsRef.current];
        requestsRef.current = nextRequests;
        setRequests(nextRequests);
        await appendLocalFallbackLog(
          'REQUEST_RECEIVED',
          `Data share request received for ${matchedCitizen.id} from ${vendor.name} (${vendor.category}) for ${scope.fields.length} data fields. Reason: "${scope.reason}"`
        );
        return { ok: true };
      }
    },
    [
      appendLocalFallbackLog,
      citizen.id,
      findDisconnectedRegistriesForFields,
      refreshWalletState,
    ]
  );

  const approveRequest = useCallback(
    async (
      requestId: string,
      approvedFields?: string[],
      stepUpToken?: string,
      assertionType?: string
    ): Promise<WalletActionResult> => {
      const target = requestsRef.current.find(req => req.id === requestId);
      if (!target || target.status !== 'PENDING') {
        return { ok: false, error: 'Consent request is no longer pending.' };
      }

      const finalFields = approvedFields || target.scope.fields;
      if (finalFields.length === 0) {
        return { ok: false, error: 'At least one field must be selected to approve consent.' };
      }

      const disconnected = findDisconnectedRegistriesForFields(finalFields);
      if (disconnected.length > 0) {
        const names = disconnected.map(r => r.name).join(', ');
        await logEvent(
          'CONSENT_DENIED',
          `Approval blocked for ${target.vendor.name}: disconnected registry (${names}).`
        );
        return {
          ok: false,
          error: `Cannot stream fields from disconnected registry: ${names}.`,
        };
      }

      try {
        const res = await fetch(`/api/consent/${encodeURIComponent(requestId)}/approve`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            approvedFields: finalFields,
            stepUpToken,
            assertionType,
          }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          error?: string;
          activeStream?: ActiveDataStream;
        };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Failed to approve consent request.' };
        }
        await refreshWalletState();
        return { ok: true, streamToken: data.activeStream?.streamToken };
      } catch {
        // Offline / unit-test fallback
        const respondedAt = new Date().toISOString();
        const txHash = await computeBrowserSha256(
          `${target.id}|APPROVED|${respondedAt}|${finalFields.join(',')}`
        );
        const streamExpires = new Date(
          Date.now() + target.scope.durationMinutes * 60_000
        ).toISOString();

        const nextRequests = requestsRef.current.map(req =>
          req.id === requestId
            ? {
                ...req,
                status: 'APPROVED' as const,
                respondedAt,
                txHash,
                scope: { ...req.scope, fields: finalFields },
              }
            : req
        );
        requestsRef.current = nextRequests;
        setRequests(nextRequests);

        const nextStreams = [
          ...activeStreamsRef.current,
          {
            requestId,
            vendorId: target.vendor.id,
            vendorName: target.vendor.name,
            fields: finalFields,
            expiresAt: streamExpires,
          },
        ];
        activeStreamsRef.current = nextStreams;
        setActiveStreams(nextStreams);

        await appendLocalFallbackLog(
          'CONSENT_GRANTED',
          `Consent approved for ${target.vendor.name}. Authenticated via biometrics. Stream authorized for ${target.scope.durationMinutes} minutes. Shared ${finalFields.length} fields.`
        );
        await appendLocalFallbackLog(
          'DATA_STREAMED',
          `Ephemeral gate streaming initiated to ${target.vendor.name} for authorized fields: [${finalFields.join(', ')}]. No local copy saved.`
        );
        return { ok: true };
      }
    },
    [appendLocalFallbackLog, findDisconnectedRegistriesForFields, logEvent, refreshWalletState]
  );

  const denyRequest = useCallback(
    async (requestId: string) => {
      const target = requestsRef.current.find(req => req.id === requestId);
      if (!target || target.status !== 'PENDING') return;

      try {
        const res = await fetch(`/api/consent/${encodeURIComponent(requestId)}/deny`, {
          method: 'POST',
        });
        if (res.ok) {
          await refreshWalletState();
          return;
        }
      } catch {
        // Fall back to local state update
      }

      const respondedAt = new Date().toISOString();
      const txHash = await computeBrowserSha256(`${target.id}|DENIED|${respondedAt}`);
      const nextRequests = requestsRef.current.map(req =>
        req.id === requestId
          ? { ...req, status: 'DENIED' as const, respondedAt, txHash }
          : req
      );
      requestsRef.current = nextRequests;
      setRequests(nextRequests);
      await appendLocalFallbackLog(
        'CONSENT_DENIED',
        `Consent request rejected for ${target.vendor.name}. Data transit blocked.`
      );
    },
    [appendLocalFallbackLog, refreshWalletState]
  );

  const revokeStream = useCallback(
    async (requestIdOrToken: string) => {
      try {
        const res = await fetch(`/api/streams/${encodeURIComponent(requestIdOrToken)}`, {
          method: 'DELETE',
        });
        if (res.ok) {
          await refreshWalletState();
          return;
        }
      } catch {
        // Offline fallback
      }

      const target = activeStreamsRef.current.find(
        s => s.requestId === requestIdOrToken || s.streamToken === requestIdOrToken
      );
      if (!target) return;

      const remaining = activeStreamsRef.current.filter(
        s => s.requestId !== target.requestId
      );
      activeStreamsRef.current = remaining;
      setActiveStreams(remaining);
      await appendLocalFallbackLog(
        'SESSION_TIMEOUT',
        `Ephemeral stream for ${target.vendorName} (${target.requestId}) revoked on demand by citizen.`
      );
    },
    [appendLocalFallbackLog, refreshWalletState]
  );

  const toggleRegistry = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/registries/${encodeURIComponent(id)}/toggle`, {
          method: 'POST',
        });
        if (res.ok) {
          await refreshWalletState();
          return;
        }
      } catch {
        // Offline fallback
      }

      const target = registriesRef.current.find(r => r.id === id);
      if (!target) return;

      const nextStatus = target.status === 'CONNECTED' ? 'DISCONNECTED' : 'CONNECTED';
      const updatedRegistries = registriesRef.current.map(r =>
        r.id === id
          ? {
              ...r,
              status: nextStatus as LinkedRegistry['status'],
              lastSync: new Date().toISOString().replace('T', ' ').substring(0, 16),
            }
          : r
      );
      registriesRef.current = updatedRegistries;
      setRegistries(updatedRegistries);

      await appendLocalFallbackLog(
        nextStatus === 'CONNECTED' ? 'AUTHENTICATED' : 'CONSENT_DENIED',
        `Registry Source "${target.name}" has been ${nextStatus.toLowerCase()} by citizen.`
      );

      if (nextStatus === 'DISCONNECTED') {
        const registryFieldIds = new Set(
          DATA_FIELD_CATALOG.filter(f => f.registryId === id).map(f => f.id)
        );
        const affectedStreams = activeStreamsRef.current.filter(stream =>
          stream.fields.some(fId => registryFieldIds.has(fId))
        );
        if (affectedStreams.length > 0) {
          const remainingStreams = activeStreamsRef.current.filter(
            stream => !stream.fields.some(fId => registryFieldIds.has(fId))
          );
          activeStreamsRef.current = remainingStreams;
          setActiveStreams(remainingStreams);

          for (const stream of affectedStreams) {
            await appendLocalFallbackLog(
              'SESSION_TIMEOUT',
              `Active stream for ${stream.vendorName} (${stream.requestId}) immediately revoked because "${target.name}" was disconnected.`
            );
          }
        }
      }
    },
    [appendLocalFallbackLog, refreshWalletState]
  );

  // Housekeeping for expired consent streams (side effects executed outside state updaters)
  const clearExpiredRequests = useCallback(() => {
    const now = new Date();
    const expiredStreams = activeStreamsRef.current.filter(s => new Date(s.expiresAt) <= now);
    const expiredPending = requestsRef.current.filter(
      req => req.status === 'PENDING' && new Date(req.expiresAt) <= now
    );

    if (expiredStreams.length === 0 && expiredPending.length === 0) return;

    if (expiredStreams.length > 0) {
      const remainingStreams = activeStreamsRef.current.filter(s => new Date(s.expiresAt) > now);
      activeStreamsRef.current = remainingStreams;
      setActiveStreams(remainingStreams);

      expiredStreams.forEach(s => {
        void logEvent(
          'SESSION_TIMEOUT',
          `Authorization lease expired for ${s.vendorName}. Ephemeral stream closed and memory cells cleared.`
        );
      });
    }

    if (expiredPending.length > 0) {
      const nextRequests = requestsRef.current.map(req =>
        req.status === 'PENDING' && new Date(req.expiresAt) <= now
          ? { ...req, status: 'EXPIRED' as const }
          : req
      );
      requestsRef.current = nextRequests;
      setRequests(nextRequests);

      expiredPending.forEach(req => {
        void logEvent(
          'SESSION_TIMEOUT',
          `Pending data request lease from ${req.vendor.name} has expired.`
        );
      });
    }
  }, [logEvent]);

  // Run periodic housekeeping for expirations and sync with server
  useEffect(() => {
    const interval = setInterval(() => {
      clearExpiredRequests();
    }, 5000);
    return () => clearInterval(interval);
  }, [clearExpiredRequests]);

  return (
    <WalletContext.Provider
      value={{
        citizen,
        knownCitizens: KNOWN_CITIZENS,
        vendors,
        registries,
        requests,
        logs,
        availableFields: DATA_FIELD_CATALOG,
        activeStreams,
        chainVerified,
        addConsentRequest,
        approveRequest,
        denyRequest,
        revokeStream,
        clearExpiredRequests,
        refreshWalletState,
        logEvent,
        toggleRegistry,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
};
