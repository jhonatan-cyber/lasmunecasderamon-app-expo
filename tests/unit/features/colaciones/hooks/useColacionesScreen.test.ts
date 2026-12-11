import { useEffect } from 'react';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useColacionesScreen } from '@/features/colaciones/hooks/useColacionesScreen';
import { usersService } from '@/services';
import { colacionesService, type ReglaColacionResponse } from '@/services/colaciones';

const focus = vi.hoisted(() => ({
  callback: undefined as (() => void | (() => void)) | undefined,
}));
const caja = vi.hoisted(() => ({ cajaAbierta: null as boolean | null, cajaInfo: undefined as any }));

vi.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void | (() => void)) =>
    useEffect(() => {
      focus.callback = callback;
      const cleanup = callback();
      return () => {
        cleanup?.();
        focus.callback = undefined;
      };
    }, [callback]),
}));
vi.mock('@/hooks/useCajaAbierta', () => ({ useCajaAbierta: () => caja }));
vi.mock('@/services/colaciones', async importOriginal => ({
  ...await importOriginal<typeof import('@/services/colaciones')>(),
  colacionesService: { regla: vi.fn(), catalogo: vi.fn(), listar: vi.fn(), registrar: vi.fn() },
}));
vi.mock('@/services', () => ({ usersService: { list: vi.fn(async () => ({ success: true, data: [] })) } }));
vi.mock('@/utils/toast-lazy', () => ({ showToast: vi.fn() }));
afterEach(() => {
  cleanup();
  focus.callback = undefined;
  caja.cajaAbierta = null;
  caja.cajaInfo = undefined;
  vi.clearAllMocks();
});

const regla: ReglaColacionResponse = {
  endpointCatalogo: '/products/for-sale',
  categoriaBebidasAnalcoholicas: 'Bebidas analcoholicas',
  catalogos: {
    productos: { parametroCatalogo: 'solo_colacion', categoriaSistema: null },
    analcoholicas: { parametroCatalogo: 'solo_analcoholicas', categoriaSistema: 'Bebidas analcoholicas' },
  },
  roles: {},
};

describe('useColacionesScreen', () => {
  it('carga cada catálogo una vez sin volver a consultar las reglas en bucle', async () => {
    vi.mocked(colacionesService.regla).mockResolvedValue({ success: true, data: regla });
    vi.mocked(colacionesService.catalogo).mockResolvedValue({ success: true, data: [] });
    vi.mocked(colacionesService.listar).mockResolvedValue({ success: true, data: [] });
    const { result, rerender } = renderHook(() => useColacionesScreen());
    await waitFor(() => expect(result.current.ruleLoading).toBe(false));
    await waitFor(() => expect(colacionesService.catalogo).toHaveBeenCalledTimes(2));
    rerender();
    expect(colacionesService.regla).toHaveBeenCalledTimes(1);
    expect(colacionesService.catalogo).toHaveBeenCalledTimes(2);
  });

  it('pide el turno por caja y deja la fecha al servidor', async () => {
    caja.cajaAbierta = true;
    caja.cajaInfo = { id_caja: 42 };
    vi.mocked(colacionesService.regla).mockResolvedValue({ success: true, data: regla });
    vi.mocked(colacionesService.catalogo).mockResolvedValue({ success: true, data: [] });
    vi.mocked(colacionesService.listar).mockClear().mockResolvedValue({ success: true, data: [] });

    const { result } = renderHook(() => useColacionesScreen());
    await waitFor(() => expect(result.current.registrosLoading).toBe(false));

    expect(colacionesService.listar).toHaveBeenCalledWith({ caja_id: '42' }, undefined);
    expect(result.current.recepcionesPorTrabajador).toEqual({});
  });

  it('refresca los datos al recuperar foco y conserva el filtro de caja', async () => {
    caja.cajaAbierta = true;
    caja.cajaInfo = { id_caja: 42 };
    vi.mocked(colacionesService.regla).mockResolvedValue({ success: true, data: regla });
    vi.mocked(colacionesService.catalogo).mockResolvedValue({ success: true, data: [] });
    vi.mocked(colacionesService.listar).mockResolvedValue({ success: true, data: [] });

    const { result } = renderHook(() => useColacionesScreen());
    await waitFor(() => expect(colacionesService.catalogo).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.productosLoading).toBe(false));
    await waitFor(() => expect(result.current.trabajadoresLoading).toBe(false));
    await waitFor(() => expect(result.current.registrosLoading).toBe(false));

    vi.mocked(colacionesService.regla).mockClear();
    vi.mocked(colacionesService.catalogo).mockClear();
    vi.mocked(colacionesService.listar).mockClear();
    vi.mocked(usersService.list).mockClear();

    expect(focus.callback).toBeTypeOf('function');
    act(() => {
      focus.callback?.();
    });

    await waitFor(() => expect(colacionesService.regla).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(colacionesService.catalogo).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(colacionesService.listar).toHaveBeenCalledTimes(1));
    expect(colacionesService.listar).toHaveBeenCalledWith({ caja_id: '42' }, undefined);
    expect(usersService.list).toHaveBeenCalledTimes(1);
  });

  it('expone errores independientes de catálogos, trabajadores e historial', async () => {
    vi.mocked(colacionesService.regla).mockResolvedValue({ success: true, data: regla });
    vi.mocked(colacionesService.catalogo).mockResolvedValue({ success: false, data: [], message: 'Catálogo no disponible' });
    vi.mocked(colacionesService.listar).mockResolvedValue({ success: false, data: [], message: 'Historial no disponible' });
    vi.mocked(usersService.list).mockResolvedValue({ success: false, message: 'Personal no disponible' } as any);

    const { result } = renderHook(() => useColacionesScreen());

    await waitFor(() => expect(result.current.productosLoading).toBe(false));
    await waitFor(() => expect(result.current.trabajadoresLoading).toBe(false));
    await waitFor(() => expect(result.current.registrosLoading).toBe(false));

    expect(result.current.productosError).toBe('Catálogo no disponible');
    expect(result.current.analcoholicasError).toBe('Catálogo no disponible');
    expect(result.current.trabajadoresError).toBe('Personal no disponible');
    expect(result.current.registrosError).toBe('Historial no disponible');
  });

  it('expone el error de reglas sin intentar cargar los catálogos', async () => {
    vi.mocked(colacionesService.regla).mockResolvedValue({
      success: false,
      data: null as unknown as ReglaColacionResponse,
      message: 'Regla no disponible',
    });
    vi.mocked(colacionesService.listar).mockResolvedValue({ success: true, data: [] });

    const { result } = renderHook(() => useColacionesScreen());

    await waitFor(() => expect(result.current.ruleLoading).toBe(false));

    expect(result.current.ruleError).toBe('Regla no disponible');
    expect(colacionesService.catalogo).not.toHaveBeenCalled();
  });

  it('cuenta las colaciones recibidas por trabajador en el turno', async () => {
    const registro = (id: number, usuario_id: string) => ({
      id,
      usuario_id,
      registrado_por_nombre: 'Barman',
      fecha: '2026-11-01',
      fecha_crea: '2026-11-01T12:00:00Z',
    });
    vi.mocked(colacionesService.regla).mockResolvedValue({ success: true, data: regla });
    vi.mocked(colacionesService.catalogo).mockResolvedValue({ success: true, data: [] });
    vi.mocked(colacionesService.listar).mockResolvedValue({
      success: true,
      data: [registro(1, 'u1'), registro(2, 'u1'), registro(3, 'u2')],
    });

    const { result } = renderHook(() => useColacionesScreen());
    await waitFor(() => expect(result.current.registrosLoading).toBe(false));

    expect(result.current.recepcionesPorTrabajador).toEqual({ u1: 2, u2: 1 });
  });

  it('conserva el rol_id de cada trabajador para consultar el tope asignado', async () => {
    vi.mocked(usersService.list).mockResolvedValueOnce({
      success: true,
      data: [{ id: 12, name: 'Ana', lastName: 'Pérez', role: 'anfitriona', rol_id: 10, status: 1 }],
    } as any);
    vi.mocked(colacionesService.regla).mockResolvedValue({ success: true, data: regla });
    vi.mocked(colacionesService.catalogo).mockResolvedValue({ success: true, data: [] });
    vi.mocked(colacionesService.listar).mockResolvedValue({ success: true, data: [] });

    const { result } = renderHook(() => useColacionesScreen());

    await waitFor(() => expect(result.current.trabajadores).toHaveLength(1));

    expect(result.current.trabajadores[0]).toMatchObject({ id: '12', roleId: '10' });
  });
});
