import { apiClientSafe } from "@/api/client-safe";
import { configurationsSchema } from "@lasmunecasderamon/validations";

export const CONFIGURACIONES_QUERY_KEY = ["configurations"] as const;

export const obtenerConfiguracionesRaw = <T = unknown>(signal?: AbortSignal) =>
  apiClientSafe<T>("/configurations", { signal });

export const guardarConfiguraciones = (configs: unknown[]) =>
  apiClientSafe("/configurations", {
    method: "PUT",
    body: JSON.stringify({ configs }),
  });

export type Configuraciones = ReturnType<typeof configurationsSchema.parse>;

export async function obtenerConfiguraciones(): Promise<Configuraciones> {
  const response = await apiClientSafe("/configurations", { retries: 1 });
  if (!response.success) {
    throw new Error(response.error ?? response.message ?? "No se pudieron cargar las configuraciones");
  }

  const parsed = configurationsSchema.safeParse(response.data);
  if (!parsed.success) throw new Error("La respuesta de configuraciones no es válida");

  return parsed.data;
}

export const configuracionesQueryOptions = {
  queryKey: CONFIGURACIONES_QUERY_KEY,
  queryFn: obtenerConfiguraciones,
  staleTime: 1000 * 60 * 5,
  refetchOnWindowFocus: "always" as const,
  retry: false,
};

export function mostrarServiciosEnMenu(
  configuraciones: Configuraciones | undefined,
  pendiente: boolean,
): boolean {
  return configuraciones?.sistema?.mostrar_menu_servicios ?? !pendiente;
}

export function actualizarMostrarServicios(
  configuraciones: Configuraciones | undefined,
  mostrarServicios: boolean,
): Configuraciones | undefined {
  if (!configuraciones) return configuraciones;

  return {
    ...configuraciones,
    sistema: {
      ...configuraciones.sistema,
      mostrar_menu_servicios: mostrarServicios,
    },
  };
}