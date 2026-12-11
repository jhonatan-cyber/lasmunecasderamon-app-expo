import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useColacionesSelection } from '@/features/colaciones/hooks/useColacionesSelection';
import type {
  ColacionProducto,
  ColacionRegistro,
  ReglaColacionResponse,
} from '@/services/colaciones';

const regla: ReglaColacionResponse = {
  endpointCatalogo: '/products/for-sale',
  categoriaBebidasAnalcoholicas: 'Bebidas analcoholicas',
  catalogos: {
    productos: { parametroCatalogo: 'solo_colacion', categoriaSistema: null },
    analcoholicas: { parametroCatalogo: 'solo_analcoholicas', categoriaSistema: 'Bebidas analcoholicas' },
  },
  roles: {
    anfitriona: { catalogo: 'productos', parametroCatalogo: 'solo_colacion', categoriaSistema: null },
    barman: {
      catalogo: 'analcoholicas',
      parametroCatalogo: 'solo_analcoholicas',
      categoriaSistema: 'Bebidas analcoholicas',
    },
  },
};

function makeProduct(
  id: number,
  nombre: string,
  overrides: Partial<ColacionProducto> = {},
): ColacionProducto {
  return {
    producto_id: id,
    producto_nombre: nombre,
    presentacion_id: id,
    presentacion_nombre: 'Botella',
    ml_botella: 750,
    ml_abierta: 400,
    ml_colacion: 0,
    ...overrides,
  };
}

const producto = makeProduct(1, 'Vodka', {
  opciones_venta: [
    {
      id: 1,
      tipo: 'botella',
      ml_colacion: 45,
      acompanamiento_colacion: { unidades: 2, ml: 200 },
    },
  ],
});
const productoAlternativo = makeProduct(11, 'Ron');
const analcoholicas = [
  makeProduct(2, 'Gaseosa disponible', { stock_bar: 2 }),
  makeProduct(3, 'Gaseosa sin stock', { stock_bar: 1 }),
];
const trabajadores = [
  { id: '1', name: 'Ana', lastName: 'Uno', role: 'anfitriona' },
  { id: '2', name: 'Beto', lastName: 'Dos', role: 'barman' },
  { id: '3', name: 'Cami', lastName: 'Tres', role: 'garzon' },
];
const registros: ColacionRegistro[] = [
  { id: 1, usuario_id: '1', registrado_por_nombre: 'Barman', fecha: '2026-01-01', fecha_crea: '2026-01-01T10:00:00Z' },
  { id: 2, usuario_id: '1', registrado_por_nombre: 'Barman', fecha: '2026-01-01', fecha_crea: '2026-01-01T11:00:00Z' },
  { id: 3, usuario_id: '2', registrado_por_nombre: 'Barman', fecha: '2026-01-01', fecha_crea: '2026-01-01T12:00:00Z' },
  { id: 4, registrado_por_nombre: 'Barman', fecha: '2026-01-01', fecha_crea: '2026-01-01T13:00:00Z' },
];

function renderSelection() {
  return renderHook(() =>
    useColacionesSelection({
      rule: regla,
      trabajadores,
      productos: [producto, productoAlternativo],
      analcoholicas,
      registros,
    }),
  );
}

describe('useColacionesSelection', () => {
  it('deriva catálogo, bebida, ml, botella, acompañamientos y conteos', () => {
    const { result } = renderSelection();

    act(() => {
      result.current.setSelectedWorker('1');
      result.current.setSelectedProducto('1');
      result.current.setSelectedAcompanamiento('2');
    });

    expect(result.current.selectedWorker).toMatchObject({ id: '1', role: 'anfitriona' });
    expect(result.current.ruleFromWorker).toEqual(regla.roles.anfitriona);
    expect(result.current.catalogoVisible).toEqual([producto, productoAlternativo]);
    expect(result.current.productoSeleccionado).toBe(producto);
    expect(result.current.opcionBotella).toMatchObject({ tipo: 'botella', ml_colacion: 45 });
    expect(result.current.mlPorRegistrar).toBe(45);
    expect(result.current.acompanamientoConfigurado).toEqual({ unidades: 2, ml: 200 });
    expect(result.current.acompanamientos).toMatchObject([{ id: 2, cantidad: 2, stock: 2 }]);
    expect(result.current.selectedAcompanamiento).toMatchObject({ id: 2, presentacion_id: 2 });
    expect(result.current.recepcionesPorTrabajador).toEqual({ 1: 2, 2: 1 });
  });

  it('limpia acompañamiento al cambiar bebida y limpia ambas selecciones al cambiar trabajador', () => {
    const { result } = renderSelection();

    act(() => {
      result.current.setSelectedWorker('1');
      result.current.setSelectedProducto('1');
      result.current.setSelectedAcompanamiento('2');
    });

    act(() => result.current.setSelectedProducto('11'));

    expect(result.current.productoId).toBe('11');
    expect(result.current.acompanamientoId).toBe('');
    expect(result.current.productoSeleccionado).toBe(productoAlternativo);

    act(() => {
      result.current.setSelectedProducto('1');
      result.current.setSelectedAcompanamiento('2');
    });
    act(() => result.current.setSelectedWorker('2'));

    expect(result.current.workerId).toBe('2');
    expect(result.current.productoId).toBe('');
    expect(result.current.acompanamientoId).toBe('');
    expect(result.current.ruleFromWorker).toEqual(regla.roles.barman);
    expect(result.current.catalogoVisible).toBe(analcoholicas);
    expect(result.current.productoSeleccionado).toBeNull();
  });

  it('no deriva catálogo para un trabajador cuyo rol no tiene regla', () => {
    const { result } = renderSelection();

    act(() => result.current.setSelectedWorker('3'));

    expect(result.current.selectedWorker).toMatchObject({ id: '3', role: 'garzon' });
    expect(result.current.ruleFromWorker).toBeNull();
    expect(result.current.catalogoVisible).toEqual([]);
  });
});