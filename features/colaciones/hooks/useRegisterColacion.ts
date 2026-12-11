import { useCallback, useState } from 'react';
import {
  colacionesService,
  type ColacionProducto,
  type ReglaColacion,
  type ReglaColacionResponse,
} from '@/services/colaciones';
import type { LimpioTrabajador } from '@/features/colaciones/hooks/useColacionesData';
import { showToast } from '@/utils/toast-lazy';

interface UseRegisterColacionProps {
  workerId: string;
  productoId: string;
  acompanamientoId: string;
  selectedWorker: LimpioTrabajador | null;
  ruleFromWorker: ReglaColacion | null;
  productoSeleccionado: ColacionProducto | null;
  mlPorRegistrar: number;
  requiereAcompanamiento: boolean;
  rule: ReglaColacionResponse | null;
  setSelectedWorker: (id: string) => void;
  cargarRegistros: (signal?: AbortSignal) => Promise<void>;
  cargarCatalogos: (regla: ReglaColacionResponse, signal?: AbortSignal) => Promise<void>;
}

export function useRegisterColacion({
  workerId,
  productoId,
  acompanamientoId,
  selectedWorker,
  ruleFromWorker,
  productoSeleccionado,
  mlPorRegistrar,
  requiereAcompanamiento,
  rule,
  setSelectedWorker,
  cargarRegistros,
  cargarCatalogos,
}: UseRegisterColacionProps) {
  const [saving, setSaving] = useState(false);

  const registrar = useCallback(async () => {
    if (!workerId || !productoId) {
      showToast({ type: 'error', text1: 'Selecciona trabajador y bebida' });
      return;
    }
    if (!selectedWorker) {
      showToast({ type: 'error', text1: 'Selecciona un trabajador válido' });
      return;
    }
    if (!ruleFromWorker) {
      showToast({ type: 'error', text1: 'Este rol no recibe colación' });
      return;
    }
    if (!productoSeleccionado) {
      showToast({ type: 'error', text1: 'Selecciona una bebida habilitada' });
      return;
    }
    if (mlPorRegistrar <= 0) {
      showToast({ type: 'error', text1: 'La bebida no tiene la colación configurada' });
      return;
    }
    if (requiereAcompanamiento && !acompanamientoId) {
      showToast({ type: 'error', text1: 'Selecciona el acompañamiento' });
      return;
    }
    try {
      setSaving(true);
      const payload = {
        usuario_id: workerId,
        presentacion_id: String(productoSeleccionado.presentacion_id),
        ml_bebida: mlPorRegistrar,
        nombre_bebida: `${productoSeleccionado.producto_nombre} ${productoSeleccionado.presentacion_nombre}`.trim(),
        acompanamiento: acompanamientoId ? ('gaseosa' as const) : null,
        ...(acompanamientoId ? { acompanamiento_presentacion_id: acompanamientoId } : {}),
      };
      const res = await colacionesService.registrar(payload);
      if (!res.success) {
        throw new Error(res.message || res.error || 'No se pudo registrar la colación');
      }
      showToast({ type: 'success', text1: 'Colación registrada' });
      setSelectedWorker('');

      await Promise.all([
        cargarRegistros(),
        rule ? cargarCatalogos(rule) : Promise.resolve(),
      ]);
    } catch (err) {
      showToast({
        type: 'error',
        text1: 'No se pudo registrar',
        text2: err instanceof Error ? err.message : 'Intenta de nuevo',
      });
    } finally {
      setSaving(false);
    }
  }, [
    workerId,
    productoId,
    selectedWorker,
    ruleFromWorker,
    productoSeleccionado,
    mlPorRegistrar,
    acompanamientoId,
    requiereAcompanamiento,
    rule,
    setSelectedWorker,
    cargarRegistros,
    cargarCatalogos,
  ]);

  return { saving, registrar };
}