'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * SECURITY GUARDRAIL (POPIA / GDPR Compliance):
 * This hook manages the secure session state for VeriGate.
 * 
 * CRITICAL DIRECTIVE:
 * Any data retrieved during an active session (such as citizen records, biometric tokens, 
 * or verification results) MUST be held exclusively in short-lived component state (React state).
 * 
 * DO NOT:
 * - Persist raw record values in localStorage or sessionStorage.
 * - Store raw or decrypted PII in cookies.
 * - Log decrypted data to persistent telemetry, analytics, or error-reporting services.
 */

interface UseAuthSessionProps {
  timeoutMs?: number; // Defaults to 120000ms (2 minutes)
  onTimeout?: () => void;
}

export function useAuthSession({ 
  timeoutMs = 120000, // 2 minutes auto-logout
  onTimeout 
}: UseAuthSessionProps = {}) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);
  const [timeLeft, setTimeLeft] = useState<number>(timeoutMs);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastActiveRef = useRef<number>(Date.now());

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (onTimeout) onTimeout();
  }, [onTimeout]);

  const resetSession = useCallback(() => {
    if (!isAuthenticated) return;
    lastActiveRef.current = Date.now();
    setTimeLeft(timeoutMs);
    
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    
    timeoutRef.current = setTimeout(() => {
      logout();
    }, timeoutMs);
  }, [isAuthenticated, timeoutMs, logout]);

  // Track time remaining dynamically for UI countdown display
  useEffect(() => {
    if (!isAuthenticated) return;

    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - lastActiveRef.current;
      const remaining = Math.max(0, timeoutMs - elapsed);
      setTimeLeft(remaining);
      
      if (remaining <= 0) {
        logout();
      }
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isAuthenticated, timeoutMs, logout]);

  // Set up listeners for user activity
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleActivity = () => {
      resetSession();
    };

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
    
    events.forEach(event => {
      window.addEventListener(event, handleActivity);
    });

    // Initialize timer
    resetSession();

    return () => {
      events.forEach(event => {
        window.removeEventListener(event, handleActivity);
      });
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [isAuthenticated, resetSession]);

  const login = () => {
    setIsAuthenticated(true);
    lastActiveRef.current = Date.now();
    setTimeLeft(timeoutMs);
  };

  return {
    isAuthenticated,
    timeLeft,
    logout,
    login,
    resetSession
  };
}
