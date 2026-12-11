import { colacionesService } from '@/services/colaciones';
import { useColacionesData } from '@/features/colaciones/hooks/useColacionesData';
import { useColacionesSelection } from '@/features/colaciones/hooks/useColacionesSelection';
import { useRegisterColacion } from '@/features/colaciones/hooks/useRegisterColacion';
import { useAccentColor } from '@/hooks/useAccentColor';

export function useColacionesScreen() {
  const { accentColor, bg, cardBg, surfaceMuted, textPrimary, textSecondary, borderColor } = useAccentColor();
  const {
    cajaAbierta,
    cajaInfo,
    rule,
    ruleLoading,
    ruleError,
    productos,
    productosLoading,
    productosError,
    analcoholicas,
    analcoholicasLoading,
    analcoholicasError,
    trabajadores,
    trabajadoresLoading,
    trabajadoresError,
    registros,
    registrosLoading,
    registrosError,
    cargarCatalogos,
    cargarRegistros,
    recargar,
  } = useColacionesData();

  const selection = useColacionesSelection({ rule, trabajadores, productos, analcoholicas, registros });
  const {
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
  } = selection;

  const acompanamientosLoading = analcoholicasLoading;
  const acompanamientosError = analcoholicasError;
  const isCajaAbierta = cajaAbierta === true;

  const { saving, registrar } = useRegisterColacion({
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
  });

return {
    accentColor,
    surfaceMuted,
    bg,
    cardBg,
    textPrimary,
    textSecondary,
    borderColor,
    rule,
    ruleLoading,
    ruleError,
    productos,
    productosLoading,
    productosError,
    analcoholicas,
    analcoholicasLoading,
    analcoholicasError,
    trabajadores,
    trabajadoresLoading,
    trabajadoresError,
    acompanamientos,
    acompanamientosLoading,
    acompanamientosError,
    registros,
    registrosLoading,
    registrosError,
    saving,
    workerId,
    productoId,
    acompanamientoId,
    setSelectedWorker,
    setSelectedProducto,
    setSelectedAcompanamiento,
    registrar,
    cajaAbierta,
    cajaInfo,
    selectedWorker,
    ruleFromWorker,
    catalogoVisible,
    productoSeleccionado,
    opcionBotella,
    acompanamientoConfigurado,
    requiereAcompanamiento,
    mlPorRegistrar,
    selectedAcompanamiento,
    recargar,
    recepcionesPorTrabajador,
    isCajaAbierta,
  };
}

export type ColacionesScreenResult = ReturnType<typeof useColacionesScreen>;
