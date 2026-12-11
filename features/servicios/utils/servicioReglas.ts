
export const MAX_ANFITRIONAS_CON_COMISION = 3;
export const MAX_PERSONAS_SERVICIO = 4;

export function maxAnfitrionasConComision(cantidadClientes: number): number {
  return Math.min(
    MAX_ANFITRIONAS_CON_COMISION,
    MAX_PERSONAS_SERVICIO - Math.max(0, cantidadClientes),
  );
}

export function maxClientesConComision(cantidadAnfitrionas: number): number {
  return MAX_PERSONAS_SERVICIO - Math.max(1, cantidadAnfitrionas);
}
