import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAuthSession } from '@/hooks/useAuthSession';

describe('useAuthSession', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/auth/session')) {
          return new Response(JSON.stringify({ authenticated: false }), { status: 200 });
        }
        if (url.includes('/api/auth/login')) {
          return new Response(
            JSON.stringify({
              ok: true,
              authenticated: true,
              role: 'CITIZEN',
              subjectId: 'CIT-890712-4084',
              displayName: 'John Doe',
            }),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      })
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('starts unauthenticated until server-backed login succeeds', async () => {
    const { result } = renderHook(() => useAuthSession({ timeoutMs: 10_000 }));

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.isAuthenticated).toBe(false);

    await act(async () => {
      const auth = await result.current.login({
        role: 'CITIZEN',
        citizenId: 'CIT-890712-4084',
        pin: '408489',
      });
      expect(auth.ok).toBe(true);
    });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.subjectId).toBe('CIT-890712-4084');
  });

  it('logs out automatically after inactivity timeout and resets on activity', async () => {
    const onTimeout = vi.fn();
    const { result } = renderHook(() =>
      useAuthSession({ timeoutMs: 5_000, onTimeout })
    );

    await act(async () => {
      await Promise.resolve();
      await result.current.login({
        role: 'CITIZEN',
        citizenId: 'CIT-890712-4084',
        pin: '408489',
      });
    });

    expect(result.current.isAuthenticated).toBe(true);

    // Advance 3s, then simulate user activity
    await act(async () => {
      vi.advanceTimersByTime(3_000);
      window.dispatchEvent(new Event('mousedown'));
    });

    // Advance another 3s (should still be authenticated because timer reset)
    await act(async () => {
      vi.advanceTimersByTime(3_000);
    });
    expect(result.current.isAuthenticated).toBe(true);

    // Advance past full timeout without activity
    await act(async () => {
      vi.advanceTimersByTime(3_000);
      await Promise.resolve();
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.sessionTimedOut).toBe(true);
    expect(onTimeout).toHaveBeenCalledTimes(1);
  });
});
