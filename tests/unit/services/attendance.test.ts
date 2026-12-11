import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/api/client-safe', () => ({
  apiClientSafe: vi.fn(() => Promise.resolve({ success: true, data: [] })),
}));

import { apiClientSafe } from '@/api/client-safe';
import { attendanceService } from '@/services/attendance';

describe('attendanceService', () => {
  beforeEach(() => {
    vi.mocked(apiClientSafe).mockClear();
  });

  it('consulta el resumen histórico de asistencias', async () => {
    const signal = new AbortController().signal;

    await attendanceService.historial(signal);

    expect(apiClientSafe).toHaveBeenCalledWith('/attendance', { signal });
  });

  it('consulta las marcas de asistencia de una fecha', async () => {
    const signal = new AbortController().signal;

    await attendanceService.porFecha('2026-11-15', signal);

    expect(apiClientSafe).toHaveBeenCalledWith('/attendance?date=2026-11-15', { signal });
  });
});