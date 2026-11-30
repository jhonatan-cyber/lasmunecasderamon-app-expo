import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { attachHttpDetails } from '@/api/errors';
import useLogin from '@/hooks/useLogin';

const h = vi.hoisted(() => ({
  login: vi.fn(),
  setTempAuthData: vi.fn(),
  setBiometricEnabled: vi.fn(),
  saveCredentials: vi.fn(),
  getCredentials: vi.fn(),
  hasHardwareAsync: vi.fn().mockResolvedValue(false),
  isEnrolledAsync: vi.fn().mockResolvedValue(false),
  authenticateAsync: vi.fn(),
  push: vi.fn(),
  replace: vi.fn(),
  showToast: vi.fn(),
}));

vi.mock('@/store/authStore', () => ({
  useAuthStore: Object.assign(
    (selector: (state: Record<string, unknown>) => unknown) => selector({
      login: h.login,
      setTempAuthData: h.setTempAuthData,
      isBiometricEnabled: false,
      setBiometricEnabled: h.setBiometricEnabled,
      saveCredentials: h.saveCredentials,
      getCredentials: h.getCredentials,
    }),
    { getState: () => ({ user: null }) },
  ),
}));
vi.mock('expo-local-authentication', () => ({
  hasHardwareAsync: h.hasHardwareAsync,
  isEnrolledAsync: h.isEnrolledAsync,
  authenticateAsync: h.authenticateAsync,
}));
vi.mock('expo-router', () => ({ useRouter: () => ({ push: h.push, replace: h.replace }) }));
vi.mock('@/services', () => ({ authService: { resetPassword: vi.fn() } }));
vi.mock('@/utils/toast-lazy', () => ({ showToast: h.showToast }));
vi.mock('@/utils/userRole', () => ({ getHomeRouteByRole: () => '/home' }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  h.hasHardwareAsync.mockResolvedValue(false);
  h.isEnrolledAsync.mockResolvedValue(false);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useLogin rate limit', () => {
  it('cuenta el tiempo indicado por el servidor y no intenta hasta llegar a cero', async () => {
    h.login.mockRejectedValueOnce(attachHttpDetails(new Error('Demasiadas solicitudes'), {
      status: 429,
      body: { message: 'Demasiadas solicitudes' },
      retryAfter: '3',
    }));
    const { result } = renderHook(() => useLogin());
    await act(async () => {
      await vi.runOnlyPendingTimersAsync();
    });
    act(() => {
      result.current.setUsername('usuario');
      result.current.setPassword('clave');
    });

    await act(async () => {
      await result.current.handleLogin();
    });

    expect(result.current.retryAfterSeconds).toBe(3);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(result.current.retryAfterSeconds).toBe(2);

    await act(async () => {
      await result.current.handleLogin();
    });
    expect(h.login).toHaveBeenCalledOnce();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(result.current.retryAfterSeconds).toBe(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(result.current.retryAfterSeconds).toBe(0);

    h.login.mockResolvedValueOnce({ requiereCodigo: true, user: {} });
    await act(async () => {
      await result.current.handleLogin();
    });
    expect(h.login).toHaveBeenCalledTimes(2);
  });
});