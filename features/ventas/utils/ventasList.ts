import type {
  VentasPaymentFilter,
  VentasSortBy,
  VentasSortOrder,
  VentasStatusFilter,
  Venta,
} from '@/types/ventas';
import { parseDateSafe } from '@/utils/timeUtils';

export function getVentaId(
  venta: { id?: string | number | null; id_venta?: string | number | null } | null | undefined,
): string | null {
  const id = venta?.id ?? venta?.id_venta ?? null;
  return id !== null && id !== undefined ? String(id) : null;
}

export function extractVentasPayload(data: unknown): Venta[] {
  if (Array.isArray(data)) return data as Venta[];
  const nested = (data as { data?: unknown } | null | undefined)?.data;
  return Array.isArray(nested) ? (nested as Venta[]) : [];
}

export function extractVentasTotal(data: unknown, fallbackLength: number): number {
  if (Array.isArray(data)) return data.length;
  const total = Number((data as { total?: unknown } | null | undefined)?.total);
  return Number.isFinite(total) && total >= 0 ? total : fallbackLength;
}

export interface VentasFilterCriteria {
  searchQuery: string;
  statusFilter: VentasStatusFilter;
  paymentFilter: VentasPaymentFilter;
  sortBy: VentasSortBy;
  sortOrder: VentasSortOrder;
}

export function countActiveVentasFilters({
  statusFilter,
  paymentFilter,
  sortBy,
  sortOrder,
}: Omit<VentasFilterCriteria, 'searchQuery'>): number {
  return (
    (statusFilter !== 'all' ? 1 : 0) +
    (paymentFilter !== 'all' ? 1 : 0) +
    (sortBy !== 'fecha_crea' ? 1 : 0) +
    (sortOrder !== 'desc' ? 1 : 0)
  );
}

export function filterAndSortVentas<T extends Record<string, any>>(
  ventas: T[],
  criteria: VentasFilterCriteria,
  resolveId: (venta: T) => string | number | null = getVentaId,
): T[] {
  const { searchQuery, statusFilter, paymentFilter, sortBy, sortOrder } = criteria;
  const q = searchQuery.trim().toLowerCase();

  const filtered = ventas.filter((item) => {
    if (statusFilter !== 'all' && Number(item.estado) !== Number(statusFilter)) {
      return false;
    }
    if (
      paymentFilter !== 'all' &&
      String(item.metodo_pago || '').toLowerCase() !== paymentFilter
    ) {
      return false;
    }
    if (!q) return true;

    const id = resolveId(item);
    const values = [
      id,
      item.codigo,
      item.servicio,
      item.habitacion,
      item.habitacion_id,
      item.habitacion_nombre,
      item.habitacion_numero,
      item.cliente_nombre,
      item.usuarios_nicks,
      item.anfitrionas_nicks,
    ];
    return values.some((value) =>
      String(value ?? '').toLowerCase().includes(q),
    );
  });

  return [...filtered].sort((a, b) => {
    let aValue: string | number;
    let bValue: string | number;

    if (sortBy === 'total') {
      aValue = Number(a.total || 0);
      bValue = Number(b.total || 0);
    } else if (sortBy === 'fecha_crea') {
      aValue = parseDateSafe(a.fecha_crea).getTime() || 0;
      bValue = parseDateSafe(b.fecha_crea).getTime() || 0;
    } else {
      aValue = String(a[sortBy] ?? '').toLowerCase();
      bValue = String(b[sortBy] ?? '').toLowerCase();
    }

    if (aValue === bValue) return 0;
    const result = aValue > bValue ? 1 : -1;
    return sortOrder === 'asc' ? result : -result;
  });
}
