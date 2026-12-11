import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/api/request';

vi.mock('@/api/auth-interceptor', () => ({
  applyAuthHeaders: vi.fn(async () => undefined),
  renewSession: vi.fn(async () => false),
}));

vi.mock('@/api/token', () => ({
  notifyForbidden: vi.fn(),
  notifySessionConfirmed: vi.fn(),
  notifyUnauthorized: vi.fn(),
}));

vi.mock('@/utils/ids', () => ({
  createQueueId: vi.fn(() => 'request-id'),
}));

const fetchMock = vi.fn();

async function sendJson(endpoint: string, body: Record<string, unknown>) {
  await apiClient(endpoint, {
    method: 'POST',
    body: JSON.stringify(body),
    retries: 0,
  });

  const request = fetchMock.mock.calls[0][1] as RequestInit;
  return JSON.parse(request.body as string);
}

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(
    new Response(JSON.stringify({ success: true }), { status: 200 }),
  );
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('apiClient request body', () => {
  it.each([
    ['/auth/login', { email: 'cajero@example.com', password: 'secret' }],
    ['/configurations', { configs: [{ clave: 'mostrar_menu_servicios', valor: true }] }],
  ])('does not add business metadata to %s', async (endpoint, body) => {
    await expect(sendJson(endpoint, body)).resolves.toEqual(body);
  });

  it('preserves a device date explicitly provided by a supported business request', async () => {
    const body = { total: 12000, device_date: '2026-12-11T12:00:00.000Z' };

    await expect(sendJson('/sales', body)).resolves.toEqual(body);
  });
});