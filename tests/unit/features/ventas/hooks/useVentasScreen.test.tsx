import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useVentasScreen } from '@/features/ventas/hooks/useVentasScreen';
import { useCajaAbiertaStore } from '@/store/cajaAbiertaStore';

const refreshTimers = vi.hoisted(() => vi.fn());
const apiSpy = vi.hoisted(() => vi.fn());
const mirrorReadThrough = vi.hoisted(() =>
  vi.fn(async (_key: string, fetcher: () => Promise<unknown>, _options?: unknown) => ({
    data: await fetcher(),
    fromCache: false
  }))
);

vi.mock('expo-router', async () => {
  const React = await import('react');
  return {
    useFocusEffect: (callback: () => void | (() => void)) => React.useEffect(callback, [callback]),
    useLocalSearchParams: () => ({})
  };
});

vi.mock('@/api/client', () => ({ apiClientSafe: apiSpy }));
vi.mock('@/api/client-safe', () => ({ apiClientSafe: apiSpy }));
vi.mock('@/context/TimerContext', () => ({
  useTimerActions: () => ({ refreshTimers })
}));
vi.mock('@/hooks/useConnectivity', () => ({ useConnectivity: () => ({ isOffline: false }) }));

vi.mock('@/services/mirror', () => ({
  getMirror: () => ({
    readThroughDetailed: mirrorReadThrough
  }),
  MIRROR_KEYS: {
    salesList: 'ventas.listado',
    salesSummary: 'ventas.resumen'
  },
  MIRROR_MAX_AGE_MS: { dinero: 1000 },
  OfflineCacheMissError: class OfflineCacheMissError extends Error {}
}));

vi.mock('@/utils/eventBus', () => ({
  eventBus: { addListener: () => ({ remove: vi.fn() }) }
}));
vi.mock('@/utils/realtime', () => ({ REALTIME_EVENT_NAMES: { refreshSales: 'refresh_sales' } }));
vi.mock('@/utils/toast-lazy', () => ({ showToast: vi.fn() }));
vi.mock('@/utils/offlineGuard', () => ({ blockOffline: () => true }));
vi.mock('@/utils/logger', () => ({ default: { debug: vi.fn(), fetchError: vi.fn() } }));
vi.mock('@/hooks/useStableCallback', () => ({ useStableCallback: (callback: unknown) => callback }));
vi.mock('@/utils/saleForm', () => ({
  formatAmountInput: vi.fn(),
  parseNumericAmount: vi.fn()
}));

const mockApi = () => apiSpy;

describe('useVentasScreen', () => {
  beforeEach(() => {
    mockApi().mockReset();
    mirrorReadThrough.mockClear();
    useCajaAbiertaStore.setState({ cajaAbierta: true, cajaInfo: { id_caja: 'caja-actual' } as any });
  });

  afterEach(() => {
    useCajaAbiertaStore.setState({ cajaAbierta: null, cajaInfo: null });
  });

  it('consulta las ventas y el resumen de la caja abierta', async () => {
    const sales = [
      { id: 'venta-actual', caja_id: 'caja-actual' },
      { id: 'venta-anterior', caja_id: 'caja-anterior' }
    ];
    mockApi().mockImplementation(async (url: any) =>
      String(url).includes('tipo=resumen')
        ? ({ success: true, data: { total_ventas: 200 } } as any)
        : ({ success: true, data: sales } as any)
    );

    const { result } = renderHook(() => useVentasScreen());

    await waitFor(() => expect(result.current.ventasList).toEqual([sales[0]]));
    expect(mockApi().mock.calls.map(([url]) => String(url))).toEqual([
      expect.stringMatching(/^\/sales\?limit=50&caja_id=caja-actual&_t=/),
      expect.stringMatching(/^\/sales\?tipo=resumen&caja_id=caja-actual&_t=/)
    ]);
    expect(mirrorReadThrough.mock.calls.map(([key]) => key)).toEqual([
      'ventas.listado.caja-actual',
      'ventas.resumen.caja-actual'
    ]);

    act(() => useCajaAbiertaStore.setState({ cajaAbierta: false, cajaInfo: null }));
    await waitFor(() => {
      expect(result.current.ventasList).toEqual([]);
      expect(result.current.resumen).toBeNull();
    });
    expect(mockApi()).toHaveBeenCalledTimes(2);
  });

  it('no consulta ni muestra ventas si no hay caja abierta', async () => {
    useCajaAbiertaStore.setState({ cajaAbierta: false, cajaInfo: null });
    const { result } = renderHook(() => useVentasScreen());

    await act(async () => {});

    expect(mockApi()).not.toHaveBeenCalled();
    expect(result.current.ventasList).toEqual([]);
    expect(result.current.resumen).toBeNull();
  });
});