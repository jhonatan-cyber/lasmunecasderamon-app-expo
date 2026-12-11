import { apiClientSafe } from '@/api/client-safe';

export interface ResetPasswordPayload {
  run: string;
}

export interface ChangePasswordPayload {
  password: string;
  confirmPassword: string;
}

export const authService = {
  login: (payload: unknown) =>
    apiClientSafe('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      retries: 0,
    }),

  logout: (refreshToken?: string | null) =>
    apiClientSafe(
      '/auth/logout',
      refreshToken
        ? { method: 'POST', headers: { 'x-refresh-token': refreshToken } }
        : { method: 'POST' },
    ),

  resetPassword: (data: ResetPasswordPayload) =>
    apiClientSafe('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  changePassword: (data: ChangePasswordPayload) =>
    apiClientSafe('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  me: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/auth/me', { signal }),
};
