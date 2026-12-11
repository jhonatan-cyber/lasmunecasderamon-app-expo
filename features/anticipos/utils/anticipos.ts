export const normalizeEstado = (
  estado: number | string | null | undefined,
): string => {
  if (estado === 2 || estado === "2" || estado === "pendiente")
    return "pendiente";
  if (
    estado === 1 ||
    estado === "1" ||
    estado === "confirmada" ||
    estado === "aprobado" ||
    estado === "aprobada"
  )
    return "confirmada";
  if (
    estado === 0 ||
    estado === "0" ||
    estado === "pagada" ||
    estado === "pagado" ||
    estado === "entregada" ||
    estado === "entregado"
  )
    return "pagada";
  if (
    estado === 3 ||
    estado === "3" ||
    estado === "rechazada" ||
    estado === "rechazado"
  )
    return "rechazada";

  if (
    estado === 4 ||
    estado === "4" ||
    estado === "liquidada" ||
    estado === "liquidado"
  )
    return "liquidada";
  return String(estado ?? "");
};