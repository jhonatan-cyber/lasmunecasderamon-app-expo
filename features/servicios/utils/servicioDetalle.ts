import { parseDateSafe } from '@/utils/timeUtils';
import { safeNumber } from '@/utils/format';
import {
  calcularComisionServicio,
  contarUsuariosServicio,
} from '@/utils/servicioTotales';

const listaDeTexto = (valor: unknown): string[] =>
  Array.isArray(valor)
    ? valor.map((item) => String(item).trim()).filter(Boolean)
    : typeof valor === 'string'
      ? valor.split(',').map((item) => item.trim()).filter(Boolean)
      : [];

export const formatServiceDetail = (raw: any, useServerTotals: boolean) => {
  const precioServicio = safeNumber(raw?.precio_servicio ?? raw?.precioServicio ?? 0);
  const precioHabitacion = safeNumber(raw?.precio_habitacion ?? raw?.precioHabitacion ?? 0);
  const iva = safeNumber(raw?.iva ?? 0);
  const anfitrionasIds = listaDeTexto(raw?.anfitrionas_ids);
  const anfitrionasNombres = listaDeTexto(raw?.anfitrionas);
  const totalUsuarios = contarUsuariosServicio({
    totalUsuarios: raw?.total_usuarios ?? raw?.totalUsuarios,
    anfitrionasIds,
    anfitrionasNombres,
  });

  const habitacionComision = safeNumber(raw?.habitacion_comision ?? 0);
  const comision = calcularComisionServicio({
    habitacionComision,
    precioServicioUnidad: precioServicio,
    totalUsuarios,
  });

  const comisionIndividual = useServerTotals && raw?.comision_individual != null
    ? safeNumber(raw.comision_individual)
    : comision.comisionIndividual;
  const totalComision = useServerTotals && raw?.total_comision != null
    ? safeNumber(raw.total_comision)
    : comision.totalComision;

  const roomName = raw?.roomName || raw?.habitacion_nombre || raw?.habitacion_numero || raw?.habitacion || 'Servicio de barra';
  const fechaServicio = parseDateSafe(raw?.fecha_crea || raw?.created_at || raw?.startTime);

  return {
    ...raw,
    roomName,
    precio_servicio: precioServicio,
    precio_habitacion: precioHabitacion,
    iva,
    total: safeNumber(raw?.total ?? raw?.monto ?? (precioServicio + precioHabitacion + iva)),
    total_usuarios: useServerTotals && raw?.total_usuarios != null ? safeNumber(raw.total_usuarios) : totalUsuarios,
    habitacion_comision: habitacionComision,
    comision_individual: comisionIndividual,
    total_comision: totalComision,
    created_at: fechaServicio.toISOString(),
    fecha_crea: fechaServicio.toISOString(),
    waiter_name: raw?.waiter_name || raw?.usuario_nick || `${raw?.creator_nombre || ''} ${raw?.creator_apellido || ''}`.trim() || 'Admin',
    waiter_foto: raw?.waiter_foto || raw?.creator_foto,
    solicitante_name: raw?.solicitante_name || raw?.solicitante || 'Servicio de barra',
    solicitante_foto: raw?.solicitante_foto || null,
  };
};