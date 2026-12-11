import { apiClientSafe } from '@/api/client-safe';

export interface GenerateQRPayload {
  userId: string | number;
}

export interface AttendanceChallenge {
  token: string;
  expiraEn: string;
  ttlSegundos: number;
}

export const usersService = {
  list: <T = unknown>(params?: string, signal?: AbortSignal) =>
    apiClientSafe<T>(`/users${params ? `?${params}` : ''}`, { signal }),

  status: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/users/status', { signal }),

  meStats: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/users/me/stats', { signal }),

  getProfile: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/users/profile', { signal }),

  updateProfile: (id: string | number, data: Record<string, unknown>) =>
    apiClientSafe('/users', {
      method: 'PUT',
      body: JSON.stringify({ id, ...data }),
    }),

update: <T = unknown>(payload: Record<string, unknown> | FormData) =>
    apiClientSafe<T>('/users', {
      method: 'PUT',

      body:
        typeof FormData !== 'undefined' && payload instanceof FormData
          ? payload
          : JSON.stringify(payload),
    }),

  getById: (id: string | number, signal?: AbortSignal) =>
    apiClientSafe(`/users/${id}`, { signal }),

  generateQR: (data: GenerateQRPayload) =>
    apiClientSafe('/attendance/qr', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

markBiometric: (userId: string | number, timeout: number) =>
    apiClientSafe(`/users/${userId}/biometric`, {
      method: 'PUT',
      body: JSON.stringify({ facial: 1 }),
      timeout,
    }),

assignBiometricCode: (userId: string | number, timeout: number) =>
    apiClientSafe(`/users/${userId}/biometric`, {
      method: 'POST',
      body: JSON.stringify({}),
      timeout,
    }),

  saveBiometricCaptures: (
    userId: string | number,
    fotos: unknown[],
    timeout: number,
  ) =>
    apiClientSafe(`/users/${userId}/biometric/captures`, {
      method: 'POST',
      body: JSON.stringify({ fotos }),
      timeout,
    }),

  verifyBiometric: (userId: string | number, foto: string | undefined, timeout: number) =>
    apiClientSafe(`/users/${userId}/biometric/verify`, {
      method: 'POST',
      body: JSON.stringify({ foto }),
      timeout,
    }),
};
