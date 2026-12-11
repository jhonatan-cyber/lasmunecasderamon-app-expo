import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  HISTORIAL_VENTAS_PAGE_SIZE,
  useHistorialVentas,
} from '@/features/ventas/hooks/useHistorialVentas';
import { apiClientSafe } from '@/api/client';

const fetchVentaDetailWithMirrorMock = vi.hoisted(() => vi.fn());
const apiSpy = vi.hoisted(() => vi.fn());

vi.mock('expo-router', async () => {
  const React = await import('react');
  return {
    useFocusEffect: (callback: () => void | (() => void)) =>
      React.useEffect(callback, [callback]),
  };
});

vi.mock('@/api/client', () => ({ apiClientSafe: apiSpy }));
vi.mock('@/api/client-safe', () => ({ apiClientSafe: apiSpy }));
vi.mock('@/features/ventas/utils/ventaDetailMirror', () => ({
  fetchVentaDetailWithMirror: fetchVentaDetailWithMirrorMock,
}));
vi.mock('@/services/mirror', () => ({
  OfflineCacheMissError: class OfflineCacheMissError extends Error {},
}));
vi.mock('@/utils/eventBus', () => ({
  eventBus: { addListener: () => ({ remove: vi.fn() }) },
}));
vi.mock('@/utils/realtime', () => ({
  REALTIME_EVENT_NAMES: { refreshSales: 'refresh_sales' },
}));
vi.mock('@/utils/toast-lazy', () => ({ showToast: vi.fn() }));
vi.mock('@/utils/logger', () => ({
  default: { debug: vi.fn(), fetchError: vi.fn() },
}));

const mockApi = () => vi.mocked(apiClientSafe);

describe('useHistorialVentas', () => {
  beforeEach(() => {
    mockApi().mockReset();
    fetchVentaDetailWithMirrorMock.mockReset();
  });

  it('carga las cajas cerradas y pagina todas las ventas sin filtrar por caja_id', async () => {
    const cajas = [
      { id_caja: 'caja-abierta', estado: 1, fecha_apertura: '2026-12-09T10:00:00Z' },
      { id_caja: 'caja-1', estado: 0, fecha_apertura: '2026-12-08T10:00:00Z', cajero_nombre: 'Ana' },
      { id_caja: 'caja-2', estado: 0, fecha_apertura: '2026-12-07T10:00:00Z', cajero_nombre: 'Luis' },
    ];
    const page1 = Array.from({ length: HISTORIAL_VENTAS_PAGE_SIZE }, (_, i) => ({
      id: i + 1,
      codigo: `V-${i + 1}`,
      caja_id: i % 2 === 0 ? 'caja-1' : 'caja-2',
    }));
    const page2 = [
      { id: HISTORIAL_VENTAS_PAGE_SIZE, codigo: `V-${HISTORIAL_VENTAS_PAGE_SIZE}`, caja_id: 'caja-2' },
      { id: HISTORIAL_VENTAS_PAGE_SIZE + 1, codigo: `V-${HISTORIAL_VENTAS_PAGE_SIZE + 1}`, caja_id: 'caja-3' },
    ];

    let salesCallCount = 0;
    mockApi().mockImplementation(async (url: any) => {
      const path = String(url);
      if (path === '/cashregister') {
        return { success: true, data: cajas } as any;
      }
      salesCallCount += 1;
      if (salesCallCount === 1) {
        return {
          success: true,
          data: { data: page1, total: HISTORIAL_VENTAS_PAGE_SIZE + 1 },
        } as any;
      }
      return {
        success: true,
        data: { data: page2, total: HISTORIAL_VENTAS_PAGE_SIZE + 1 },
      } as any;
    });

    const { result } = renderHook(() => useHistorialVentas());

    await waitFor(() =>
      expect(result.current.ventas).toHaveLength(HISTORIAL_VENTAS_PAGE_SIZE),
    );
    expect(result.current.closedCajas.map((c) => c.id_caja)).toEqual(['caja-1', 'caja-2']);

    const salesCalls = mockApi()
      .mock.calls.map(([url]) => String(url))
      .filter((u) => u.startsWith('/sales'));
    expect(salesCalls[0]).toMatch(
      new RegExp(`^/sales\\?page=1&limit=${HISTORIAL_VENTAS_PAGE_SIZE}&_t=`),
    );
    expect(salesCalls[0]).not.toContain('caja_id=');
    expect(result.current.hasMore).toBe(true);
    expect(result.current.total).toBe(HISTORIAL_VENTAS_PAGE_SIZE + 1);

    await act(async () => {
      result.current.loadMore();
    });

    await waitFor(() =>
      expect(result.current.ventas).toHaveLength(HISTORIAL_VENTAS_PAGE_SIZE + 1),
    );
    expect(result.current.hasMore).toBe(false);
  });

  it('cuando active es false carga cajas cerradas pero difiere /sales hasta activarse', async () => {
    mockApi().mockImplementation(async (url: any) => {
      if (String(url) === '/cashregister') {
        return {
          success: true,
          data: [{ id_caja: 'caja-cerrada', estado: 0 }],
        } as any;
      }
      return {
        success: true,
        data: { data: [{ id: 1, codigo: 'V-1' }], total: 1 },
      } as any;
    });

    const { result, rerender } = renderHook(
      ({ active }) => useHistorialVentas({ enabled: true, active }),
      { initialProps: { active: false } },
    );

    await waitFor(() => expect(result.current.closedCajas).toHaveLength(1));
    expect(
      mockApi().mock.calls.some(([url]) => String(url).startsWith('/sales')),
    ).toBe(false);

    rerender({ active: true });

    await waitFor(() => expect(result.current.ventas).toHaveLength(1));
  });

  it('envía estado y caja_id cuando se filtran', async () => {
    mockApi().mockResolvedValue({
      success: true,
      data: { data: [{ id: 9, codigo: 'V-9', estado: 0 }], total: 1 },
    } as any);

    const { result } = renderHook(() =>
      useHistorialVentas({ statusFilter: '0', selectedCajaId: 'caja-7' }),
    );

    await waitFor(() => expect(result.current.ventas).toHaveLength(1));
    const salesUrl = mockApi()
      .mock.calls.map(([u]) => String(u))
      .find((u) => u.startsWith('/sales'));
    expect(salesUrl).toContain('estado=0');
    expect(salesUrl).toContain('caja_id=caja-7');
  });

  it('no consulta si enabled es false', async () => {
    const { result } = renderHook(() =>
      useHistorialVentas({ enabled: false }),
    );

    await act(async () => {});

    expect(mockApi()).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
    expect(result.current.ventas).toEqual([]);
  });

  it('abre el detalle de la venta usando el espejo', async () => {
    mockApi().mockResolvedValue({
      success: true,
      data: { data: [], total: 0 },
    } as any);
    fetchVentaDetailWithMirrorMock.mockResolvedValueOnce({
      id: 44,
      codigo: 'V-44',
    });

    const { result } = renderHook(() => useHistorialVentas());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.handleVerDetalles(44);
    });

    expect(fetchVentaDetailWithMirrorMock).toHaveBeenCalledWith(44);
    expect(result.current.modalVisible).toBe(true);
    expect(result.current.selectedVenta).toEqual({ id: 44, codigo: 'V-44' });
  });
});
