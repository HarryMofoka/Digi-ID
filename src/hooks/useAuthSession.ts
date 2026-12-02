'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * SECURITY GUARDRAIL (POPIA / GDPR Compliance):
 * This hook manages the server-backed session state for VeriGate.
 *
 * CRITICAL DIRECTIVE:
 * - Unauthenticated visitors start with `isAuthenticated = false` and must
 *   authenticate against `/api/auth/login` to obtain an HTTP-only session cookie.
 * - Any data retrieved during an active session MUST be held exclusively in
 *   short-lived React component state (never localStorage, sessionStorage, or raw PII cookies).
 */

export type SessionRole = 'CITIZEN' | 'VENDOR';

export interface LoginCredentials {
  role?: SessionRole;
  citizenId?: string;
  pin?: string;
  vendorId?: string;
  apiKey?: string;
}

export interface AuthResult {
  ok: boolean;
  error?: string;
}

interface UseAuthSessionProps {
  timeoutMs?: number; // Defaults to 120000ms (2 minutes)
  requiredRole?: SessionRole;
  onTimeout?: () => void;
}

export function useAuthSession({
  timeoutMs = 120000,
  requiredRole = 'CITIZEN',
  onTimeout,
}: UseAuthSessionProps = {}) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(true);
  const [sessionTimedOut, setSessionTimedOut] = useState<boolean>(false);
  const [role, setRole] = useState<SessionRole | null>(null);
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(timeoutMs);

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastActiveRef = useRef<number>(Date.now());
  const lastServerRefreshRef = useRef<number>(0);

  const clearTimers = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const logout = useCallback(
    async (reason: 'user-logout' | 'inactivity-timeout' = 'user-logout') => {
      clearTimers();
      setIsAuthenticated(false);
      setRole(null);
      setSubjectId(null);
      setDisplayName(null);
      setSessionTimedOut(reason === 'inactivity-timeout');

      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason }),
        });
      } catch {
        // Ignore network errors in offline/test environments
      }

      if (reason === 'inactivity-timeout' && onTimeout) {
        onTimeout();
      }
    },
    [clearTimers, onTimeout]
  );

  // Verify existing HTTP-only session cookie with the server on mount
  useEffect(() => {
    let cancelled = false;

    async function checkServerSession() {
      try {
        const res = await fetch('/api/auth/session', { cache: 'no-store' });
        if (res.ok) {
          const data = (await res.json()) as {
            authenticated?: boolean;
            role?: SessionRole;
            subjectId?: string;
            displayName?: string;
            expiresAt?: number;
          };
          if (!cancelled && data.authenticated && data.role === requiredRole) {
            setIsAuthenticated(true);
            setRole(data.role);
            setSubjectId(data.subjectId ?? null);
            setDisplayName(data.displayName ?? null);
            lastActiveRef.current = Date.now();
            setTimeLeft(
              data.expiresAt ? Math.max(1000, data.expiresAt - Date.now()) : timeoutMs
            );
          }
        }
      } catch {
        // Offline / test environment remains unauthenticated until login()
      } finally {
        if (!cancelled) {
          setIsLoadingSession(false);
        }
      }
    }

    void checkServerSession();
    return () => {
      cancelled = true;
    };
  }, [requiredRole, timeoutMs]);

  const resetSession = useCallback(() => {
    if (!isAuthenticated) return;
    const now = Date.now();
    lastActiveRef.current = now;
    setTimeLeft(timeoutMs);

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      void logout('inactivity-timeout');
    }, timeoutMs);

    // Throttle server sliding-session refresh to at most once every 20 seconds
    if (now - lastServerRefreshRef.current >= 20_000) {
      lastServerRefreshRef.current = now;
      void fetch('/api/auth/session?refresh=1', { cache: 'no-store' }).catch(() => {});
    }
  }, [isAuthenticated, timeoutMs, logout]);

  // Track countdown UI display
  useEffect(() => {
    if (!isAuthenticated) return;

    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - lastActiveRef.current;
      const remaining = Math.max(0, timeoutMs - elapsed);
      setTimeLeft(remaining);

      if (remaining <= 0) {
        void logout('inactivity-timeout');
      }
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isAuthenticated, timeoutMs, logout]);

  // Listen for user activity while authenticated
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleActivity = () => {
      resetSession();
    };

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
    events.forEach(event => window.addEventListener(event, handleActivity));

    resetSession();

    return () => {
      events.forEach(event => window.removeEventListener(event, handleActivity));
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [isAuthenticated, resetSession]);

  const login = useCallback(
    async (credentials: LoginCredentials): Promise<AuthResult> => {
      const targetRole = credentials.role || requiredRole;
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...credentials, role: targetRole }),
        });

        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          role?: SessionRole;
          subjectId?: string;
          displayName?: string;
        };

        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Authentication failed.' };
        }

        lastActiveRef.current = Date.now();
        lastServerRefreshRef.current = Date.now();
        setSessionTimedOut(false);
        setRole(data.role ?? targetRole);
        setSubjectId(data.subjectId ?? null);
        setDisplayName(data.displayName ?? null);
        setTimeLeft(timeoutMs);
        setIsAuthenticated(true);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to reach authentication server.' };
      }
    },
    [requiredRole, timeoutMs]
  );

  return {
    isAuthenticated,
    isLoadingSession,
    sessionTimedOut,
    role,
    subjectId,
    displayName,
    timeLeft,
    logout,
    login,
    resetSession,
  };
}
