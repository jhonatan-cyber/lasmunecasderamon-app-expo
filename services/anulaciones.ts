import type { ApiRes } from "@/types/api";

export interface SolicitudAnulacionResultado {
  success: boolean;

  avisoFallido?: boolean;
  message?: string;
}

export function interpretarSolicitudAnulacion(
  res: ApiRes<unknown>,
): SolicitudAnulacionResultado {
  if (res.success) {
    return { success: true, message: res.message };
  }

const extra = res as { token?: unknown; id?: unknown };
  if (extra.token != null || extra.id != null) {
    return {
      success: true,
      avisoFallido: true,
      message: res.message,
    };
  }

  return {
    success: false,
    message: res.message || res.error || "No se pudo solicitar la anulación",
  };
}
