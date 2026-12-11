

export const RUTAS_SOLO_ADMIN = new Set([
  'configuracion-asistencia',
  'asistencia-local',
  'compras',
  'nueva-compra',
  'reposicion',
  'pagos',
  'anticipos-admin',
]);

export function rutaExigeAdmin(segmentos: readonly string[]): boolean {
  const ultimo = segmentos[segmentos.length - 1];
  return ultimo !== undefined && RUTAS_SOLO_ADMIN.has(ultimo);
}
