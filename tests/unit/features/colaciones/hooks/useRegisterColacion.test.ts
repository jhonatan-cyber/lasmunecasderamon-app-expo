import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useRegisterColacion } from '@/features/colaciones/hooks/useRegisterColacion';
import { colacionesService } from '@/services/colaciones';
import type { ReglaColacionResponse } from '@/services/colaciones';

const mocks = vi.hoisted(() => ({ showToast: vi.fn() }));

vi.mock('@/services/colaciones', async importOriginal => {
  const original = await importOriginal<typeof import('@/services/colaciones')>();
  return {
    ...original,
    colacionesService: { ...original.colacionesService, registrar: vi.fn() },
  };
});
vi.mock('@/utils/toast-lazy', () => ({ showToast: mocks.showToast }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const rule: ReglaColacionResponse = {
  endpointCatalogo: '/products/for-sale',
  categoriaBebidasAnalcoholicas: 'Bebidas analcoholicas',
  catalogos: {
    productos: { parametroCatalogo: 'solo_colacion', categoriaSistema: null },
    analcoholicas: { parametroCatalogo: 'solo_analcoholicas', categoriaSistema: 'Bebidas analcoholicas' },
  },
  roles: {},
};

type RegisterOptions = Parameters<typeof useRegisterColacion>[0];

function makeOptions(overrides: Partial<RegisterOptions> = {}): RegisterOptions {
  return {
    workerId: '10',
    productoId: '20',
    acompanamientoId: '',
    selectedWorker: { id: '10', name: 'Ana', lastName: 'Uno', role: 'anfitriona' },
    ruleFromWorker: { catalogo: 'productos', parametroCatalogo: 'solo_colacion', categoriaSistema: null },
    productoSeleccionado: {
      producto_id: 20,
      producto_nombre: 'Bebida',
      presentacion_id: 20,
      presentacion_nombre: '750 ml',
      ml_botella: 750,
      ml_abierta: 400,
      ml_colacion: 0,
    },
    mlPorRegistrar: 45,
    requiereAcompanamiento: false,
    rule,
    setSelectedWorker: vi.fn(),
    cargarRegistros: vi.fn(async () => undefined),
    cargarCatalogos: vi.fn(async () => undefined),
    ...overrides,
  };
}

const validationCases: { name: string; overrides: Partial<RegisterOptions>; message: string }[] = [
  {
    name: 'faltan trabajador y bebida',
    overrides: { workerId: '', productoId: '' },
    message: 'Selecciona trabajador y bebida',
  },
  {
    name: 'el trabajador no es válido',
    overrides: { selectedWorker: null },
    message: 'Selecciona un trabajador válido',
  },
  {
    name: 'el rol no tiene regla',
    overrides: { ruleFromWorker: null },
    message: 'Este rol no recibe colación',
  },
  {
    name: 'la bebida no está seleccionada',
    overrides: { productoSeleccionado: null },
    message: 'Selecciona una bebida habilitada',
  },
  {
    name: 'la bebida no tiene ml configurados',
    overrides: { mlPorRegistrar: 0 },
    message: 'La bebida no tiene la colación configurada',
  },
  {
    name: 'falta el acompañamiento obligatorio',
    overrides: { requiereAcompanamiento: true },
    message: 'Selecciona el acompañamiento',
  },
];

describe('useRegisterColacion', () => {
  it.each(validationCases)('bloquea el registro cuando $name', async ({ overrides, message }) => {
    const options = makeOptions(overrides);
    const { result } = renderHook(() => useRegisterColacion(options));

    await act(async () => {
      await result.current.registrar();
    });

    expect(mocks.showToast).toHaveBeenCalledWith({ type: 'error', text1: message });
    expect(colacionesService.registrar).not.toHaveBeenCalled();
    expect(result.current.saving).toBe(false);
  });

  it('envía el payload esperado y limpia/actualiza los datos tras el éxito', async () => {
    vi.mocked(colacionesService.registrar).mockResolvedValue({ success: true, data: {} } as any);
    const options = makeOptions({ acompanamientoId: '30', requiereAcompanamiento: true });
    const { result } = renderHook(() => useRegisterColacion(options));

    await act(async () => {
      await result.current.registrar();
    });

    expect(colacionesService.registrar).toHaveBeenCalledWith({
      usuario_id: '10',
      presentacion_id: '20',
      ml_bebida: 45,
      nombre_bebida: 'Bebida 750 ml',
      acompanamiento: 'gaseosa',
      acompanamiento_presentacion_id: '30',
    });
    expect(mocks.showToast).toHaveBeenCalledWith({ type: 'success', text1: 'Colación registrada' });
    expect(options.setSelectedWorker).toHaveBeenCalledWith('');
    expect(options.cargarRegistros).toHaveBeenCalledOnce();
    expect(options.cargarCatalogos).toHaveBeenCalledWith(rule);
    expect(result.current.saving).toBe(false);
  });

  it('informa el error del servicio sin limpiar ni recargar', async () => {
    vi.mocked(colacionesService.registrar).mockResolvedValue({
      success: false,
      data: null,
      message: 'Servicio no disponible',
    } as any);
    const options = makeOptions();
    const { result } = renderHook(() => useRegisterColacion(options));

    await act(async () => {
      await result.current.registrar();
    });

    expect(mocks.showToast).toHaveBeenCalledWith({
      type: 'error',
      text1: 'No se pudo registrar',
      text2: 'Servicio no disponible',
    });
    expect(options.setSelectedWorker).not.toHaveBeenCalled();
    expect(options.cargarRegistros).not.toHaveBeenCalled();
    expect(options.cargarCatalogos).not.toHaveBeenCalled();
    expect(result.current.saving).toBe(false);
  });
});