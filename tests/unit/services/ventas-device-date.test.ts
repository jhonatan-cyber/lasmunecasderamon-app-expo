import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClientSafe } from '@/api/client';
import { ventasService } from '@/services/ventas';

describe('ventasService.create device date', () => {
  const deviceDate = '2026-12-11T12:00:00.000Z';

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(deviceDate));
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('adds device_date to sales only at the sales service boundary', async () => {
    const payload = { total: 12000 };

    await ventasService.create(payload);

    expect(apiClientSafe).toHaveBeenCalledWith('/sales', {
      method: 'POST',
      body: JSON.stringify({ ...payload, device_date: deviceDate }),
    });
  });

  it('preserves a device_date already captured for the sale', async () => {
    const payload = { total: 12000, device_date: '2026-12-10T12:00:00.000Z' };

    await ventasService.create(payload);

    expect(apiClientSafe).toHaveBeenCalledWith('/sales', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  });
});