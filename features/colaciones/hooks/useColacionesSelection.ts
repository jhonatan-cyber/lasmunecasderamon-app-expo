import { useCallback, useMemo, useState } from 'react';
import {
  acompanamientoDeColacion,
  acompanamientosDeColacion,
  mlDeColacion,
  reglaPorRol,
  type ColacionProducto,
  type ColacionRegistro,
  type ReglaColacionResponse,
} from '@/services/colaciones';
import type { LimpioTrabajador } from '@/features/colaciones/hooks/useColacionesData';

interface UseColacionesSelectionProps {
  rule: ReglaColacionResponse | null;
  trabajadores: LimpioTrabajador[];
  productos: ColacionProducto[];
  analcoholicas: ColacionProducto[];
  registros: ColacionRegistro[];
}

export function useColacionesSelection({
  rule,
  trabajadores,
  productos,
  analcoholicas,
  registros,
}: UseColacionesSelectionProps) {
  const [workerId, setWorkerId] = useState<string>('');
  const [productoId, setProductoId] = useState<string>('');
  const [acompanamientoId, setAcompanamientoId] = useState<string>('');

  const setSelectedWorker = useCallback(
    (id: string) => {
      setWorkerId(id);
      setProductoId('');
      setAcompanamientoId('');
    },
    [setProductoId, setAcompanamientoId]
  );

  const setSelectedProducto = useCallback(
    (id: string) => {
      setProductoId(id);
      setAcompanamientoId('');
    },
    []
  );

  const setSelectedAcompanamiento = useCallback((id: string) => {
    setAcompanamientoId(id ?? '');
  }, []);

  const selectedWorker = useMemo(
    () => trabajadores.find((t) => t.id === workerId) ?? null,
    [trabajadores, workerId]
  );

  const ruleFromWorker = useMemo(() => {
    if (!rule) return null;
    return reglaPorRol(rule, selectedWorker?.role ?? '');
  }, [rule, selectedWorker]);

  const catalogoVisible = useMemo(() => {
    if (!ruleFromWorker) return [];
    if (ruleFromWorker.catalogo === 'productos') return productos;
    if (ruleFromWorker.catalogo === 'analcoholicas') return analcoholicas;
    return [];
  }, [ruleFromWorker, productos, analcoholicas]);

  const productoSeleccionado = useMemo(() => {
    const lista = ruleFromWorker?.catalogo === 'productos' ? productos : analcoholicas;
    return lista.find((p) => String(p.presentacion_id) === productoId) ?? null;
  }, [productoId, ruleFromWorker, productos, analcoholicas]);

  const opcionBotella = useMemo(() => {
    if (!productoSeleccionado) return null;
    return (productoSeleccionado.opciones_venta ?? [])
      .find((o) => o.tipo === 'botella') ?? null;
  }, [productoSeleccionado]);

  const acompanamientoConfigurado = useMemo(() => {
    if (!productoSeleccionado) return { unidades: 0, ml: null as unknown as number | null };
    return acompanamientoDeColacion(productoSeleccionado);
  }, [productoSeleccionado]);

  const requiereAcompanamiento = acompanamientoConfigurado.unidades > 0;
  const mlPorRegistrar = useMemo(() => {
    if (!productoSeleccionado) return 0;
    return mlDeColacion(productoSeleccionado);
  }, [productoSeleccionado]);

  const acompanamientos = useMemo(
    () =>
      acompanamientosDeColacion(
        analcoholicas,
        productoSeleccionado,
        acompanamientoConfigurado.unidades
      ),
    [analcoholicas, productoSeleccionado, acompanamientoConfigurado.unidades]
  );

  const selectedAcompanamiento = useMemo(
    () => acompanamientos.find((a) => String(a.id) === acompanamientoId) ?? null,
    [acompanamientos, acompanamientoId]
  );

  const recepcionesPorTrabajador = useMemo(() => {
    const conteos: Record<string, number> = {};
    for (const fila of registros) {
      if (!fila.usuario_id) continue;
      conteos[fila.usuario_id] = (conteos[fila.usuario_id] ?? 0) + 1;
    }
    return conteos;
  }, [registros]);

  return {
    workerId,
    productoId,
    acompanamientoId,
    setSelectedWorker,
    setSelectedProducto,
    setSelectedAcompanamiento,
    selectedWorker,
    ruleFromWorker,
    catalogoVisible,
    productoSeleccionado,
    opcionBotella,
    acompanamientoConfigurado,
    requiereAcompanamiento,
    mlPorRegistrar,
    acompanamientos,
    selectedAcompanamiento,
    recepcionesPorTrabajador,
  };
}