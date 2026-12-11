

export interface HabitacionConfigurable {
  precio?: unknown;
  price?: unknown;
  comision_anfitriona?: unknown;
  tiempo?: unknown;
  time?: unknown;
}

const numero = (valor: unknown): number => Number(valor ?? 0);

export const esHabitacionSoloVentas = (
  habitacion: HabitacionConfigurable | null | undefined,
): boolean => {
  if (!habitacion) return false;
  return (
    numero(habitacion.precio ?? habitacion.price) <= 0 &&
    numero(habitacion.comision_anfitriona) <= 0 &&
    numero(habitacion.tiempo ?? habitacion.time) <= 0
  );
};

export const habitacionesParaServicio = <T extends HabitacionConfigurable>(
  habitaciones: T[],
): T[] =>
  (Array.isArray(habitaciones) ? habitaciones : []).filter(
    (habitacion) => !esHabitacionSoloVentas(habitacion),
  );