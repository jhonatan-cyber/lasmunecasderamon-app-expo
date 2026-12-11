import { apiClientSafe } from '@/api/client-safe';
import type { Venta, VentaDetail, VentaResumen } from "@/types/ventas";
import logger from "@/utils/logger";

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
  message?: string;
}

function withSaleDeviceDate(payload: unknown): unknown {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return payload;

  const salePayload = payload as Record<string, unknown>;
  if (salePayload.device_date) return payload;

  return { ...salePayload, device_date: new Date().toISOString() };
}

export interface SalesListResult {
  ventas: Venta[];
  resumen: VentaResumen | null;

failed: boolean;
}

export async function getById(
  id: string | number,
  signal?: AbortSignal,
): Promise<ApiResponse<VentaDetail | null>> {
  try {
    const res = await apiClientSafe<VentaDetail>(`/sales/${id}`, { signal });
    return {
      success: res.success,
      data: res.success ? (res.data ?? null) : null,
      message: res.message,
    };
  } catch (error) {
    logger.captureException(error, { context: "VentasService:getById" });
    return { success: false, data: null };
  }
}

export async function fetchSalesList(
  limit = 50,
  signal?: AbortSignal,
): Promise<SalesListResult> {
  try {
    const timestamp = Date.now();
    const [resSales, resResumen] = await Promise.all([
      apiClientSafe(`/sales?limit=${limit}&_t=${timestamp}`, { signal }).catch(() => ({
        success: false as const,
        data: [],
      })),
      apiClientSafe(`/sales?tipo=resumen&_t=${timestamp}`, { signal }).catch(() => ({
        success: false as const,
        data: null,
      })),
    ]);

    const ventas: Venta[] = Array.isArray(resSales.data)
      ? (resSales.data as Venta[])
      : Array.isArray((resSales.data as any)?.data)
        ? (resSales.data as any).data as Venta[]
        : [];

    const resumen: VentaResumen | null = resResumen.success
      ? (resResumen.data as VentaResumen)
      : null;

    return { ventas, resumen, failed: !resSales.success && ventas.length === 0 };
  } catch (error) {
    logger.captureException(error, { context: "VentasService:fetchSalesList" });
    return { ventas: [], resumen: null, failed: true };
  }
}

export async function fetchVentaDetail(
  id: string | number,
  signal?: AbortSignal,
): Promise<VentaDetail | null> {
  try {
    const res = await apiClientSafe(`/sales/${id}`, { signal });
    if (res?.success && res.data) {
      return res.data as VentaDetail;
    }
    return null;
  } catch (error) {
    logger.captureException(error, { context: "VentasService:fetchVentaDetail" });
    return null;
  }
}

export async function finalizarVenta(
  ventaId: string | number | null,
): Promise<{ success: boolean; message?: string }> {
  if (!ventaId) return { success: false, message: "ID de venta no válido" };

  try {
    const res = await apiClientSafe(`/sales/${ventaId}`, {
      method: "PATCH",
      body: JSON.stringify({ estado: 1 }),
    });

    if (res.success || (res && !res.error)) {
      return { success: true };
    }
    return {
      success: false,
      message: res.message || res.error || "No se pudo finalizar la venta",
    };
  } catch {
    return { success: false, message: "Error al procesar la finalización" };
  }
}

export async function enviarSolicitudAnulacion(
  ventaId: string | number | null,
  motivo: string,
  monto: number,
): Promise<{ success: boolean; message?: string }> {
  if (!ventaId) {
    return { success: false, message: "No se pudo identificar la venta." };
  }

  try {
    const res = await apiClientSafe("/sales/cancellation", {
      method: "POST",
      body: JSON.stringify({ ventaId, motivo, monto }),
    });

    if (res.success || !res.error) {
      return { success: true };
    }
    return {
      success: false,
      message:
        res.message || res.error || "No se pudo solicitar la anulación",
    };
  } catch {
    return {
      success: false,
      message: "Error al procesar la solicitud de anulación",
    };
  }
}

export const ventasService = {

  list: <T = unknown>(query: string, signal?: AbortSignal) =>
    apiClientSafe<T>(`/sales?${query}`, { signal }),

resumen: <T = unknown>(query: string, signal?: AbortSignal) =>
    apiClientSafe<T>(`/sales?tipo=resumen&${query}`, { signal }),

create: (payload: unknown) =>
    apiClientSafe('/sales', {
      method: 'POST',
      body: JSON.stringify(withSaleDeviceDate(payload)),
    }),

actualizarEstado: (id: string | number | null, estado: number) =>
    apiClientSafe(`/sales/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ estado }),
    }),

cancelar: (data: { ventaId: string | number; motivo: string; monto: number }) =>
    apiClientSafe('/sales/cancellation', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getById,
  fetchSalesList,
  fetchVentaDetail,
  finalizarVenta,
  enviarSolicitudAnulacion,
};
