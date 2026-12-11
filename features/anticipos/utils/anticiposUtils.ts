import type {
  Anticipo,
  FiltroAnticipos,
} from "@/features/anticipos/types/anticipo";
import { normalizeEstado } from "@/features/anticipos/utils/anticipos";

export type { FiltroAnticipos } from "@/features/anticipos/types/anticipo";

export type VistaAnticipos = "solicitudes" | "anticipos";

export function filtrarAnticipos({
  filter,
  solicitudes,
  pagos,
}: {
  viewMode?: VistaAnticipos;
  filter: FiltroAnticipos;
  solicitudes: Anticipo[];
  pagos: Anticipo[];
}): Anticipo[] {

  const todos = [
    ...solicitudes,

    ...pagos.filter(
      (p) =>
        !solicitudes.some(
          (s) =>
            String(s.id_anticipo || s.id_solicitud) ===
            String(p.id_anticipo || p.id_solicitud),
        ),
    ),
  ];

  if (filter === "pendiente")
    return todos.filter((a) => normalizeEstado(a.estado) === "pendiente");
  if (filter === "aprobado")
    return todos.filter((a) => normalizeEstado(a.estado) === "confirmada");
  if (filter === "rechazado")
    return todos.filter((a) => normalizeEstado(a.estado) === "rechazada");
  if (filter === "recibido")
    return todos.filter((a) =>
      ["pagada", "liquidada"].includes(normalizeEstado(a.estado)),
    );
  return todos;
}

export function calcularTotales(
  solicitudes: Anticipo[],
  pagos: Anticipo[],
) {
  const totalPendiente = solicitudes
    .filter((a) => normalizeEstado(a.estado) === "pendiente")
    .reduce((sum, a) => sum + Number(a.monto), 0);
  const totalEnCaja = solicitudes
    .filter((a) => normalizeEstado(a.estado) === "confirmada")
    .reduce((sum, a) => sum + Number(a.monto), 0);
  const totalPagado = pagos
    .filter((p) => normalizeEstado(p.estado) === "pagada")
    .reduce((sum, a) => sum + Number(a.monto), 0);
  return { totalPendiente, totalEnCaja, totalPagado };
}
