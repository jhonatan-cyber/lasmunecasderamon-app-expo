

export interface TotalesVentaInput {
  subtotal: number;
  propina: number;
}

export function calcularPropina(
  subtotal: number,
  propinaPct: number,
  habilitada: boolean
): number {
  return habilitada ? Math.round((subtotal * propinaPct) / 100) : 0;
}

export function calcularTotalVenta({ subtotal, propina }: TotalesVentaInput): number {
  return subtotal + propina;
}
