import type { Timer } from "@/context/types";

const normalizarBusqueda = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export const getActiveServices = (timers: Timer[]) => {
  const servicios = timers.filter((timer) => timer.tipoTransaccion === "servicio");

  const temporalOriginalIds = new Set(
    servicios
      .filter((timer) => timer.es_temporal && timer.servicio_original_id)
      .map((timer) => String(timer.servicio_original_id)),
  );

  return servicios.filter((timer) => {
    if (timer.es_temporal) return true;
    if (temporalOriginalIds.has(String(timer.servicioId))) return false;
    return true;
  });
};

export const filterCompletedServices = (timers: Timer[], search: string) => {
  const query = normalizarBusqueda(search);
  if (!query) return timers;

  return timers.filter((timer) =>
    [timer.roomName, timer.servicioCode, timer.anfitrionas, timer.clienteNombre]
      .some((value) => normalizarBusqueda(String(value ?? "")).includes(query)),
  );
};